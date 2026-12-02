import { and, desc, eq, gt, inArray, isNull, lt, or } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { browserSessions, presenceHeartbeats, users } from '../../db/schema.js'
import {
  computeJwtExpiration,
  generateOpaqueToken,
  signAccessToken,
} from '../../utils/crypto.js'
import { NotFoundError } from '../../utils/errors.js'
import { getUserProfileById } from '../users/users.service.js'

const MAX_ACTIVE_SESSIONS_PER_USER = 10
const REVOKED_SESSION_RETENTION_MS = 7 * 86_400_000
const SESSION_LIST_LIMIT = 25

export interface ClientMetadata {
  userAgent: string | null
  ipAddress: string | null
}

function stripControlCharacters(value: string, replaceWithSpace: boolean): string {
  let out = ''
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code < 32 || code === 127) {
      if (replaceWithSpace && out.length > 0 && !out.endsWith(' ')) {
        out += ' '
      }
    } else {
      out += value[i]
    }
  }
  return out.trim()
}

export function sanitizeClientMetadata(client: ClientMetadata): ClientMetadata {
  const cleanAgent = client.userAgent
    ? stripControlCharacters(client.userAgent, true).slice(0, 255) || null
    : null
  const cleanIpRaw = client.ipAddress
    ? stripControlCharacters(client.ipAddress, false).slice(0, 64)
    : ''
  const cleanIp =
    cleanIpRaw && /^[0-9a-fA-F:., %[\]]+$/.test(cleanIpRaw) ? cleanIpRaw : null
  return { userAgent: cleanAgent, ipAddress: cleanIp }
}

/** Issue a revocable JWT session, prune stale history, and cap concurrent sessions per user. */
export async function createSessionForUser(
  user: { id: string; role: string; firstAccessAt: Date | null },
  client: ClientMetadata,
) {
  const safeClient = sanitizeClientMetadata(client)
  const now = new Date()
  const staleRevokedCutoff = new Date(now.getTime() - REVOKED_SESSION_RETENTION_MS)
  const jti = generateOpaqueToken(24)
  const expiresAt = computeJwtExpiration()

  const session = await db.transaction(async (tx) => {
    await tx
      .delete(browserSessions)
      .where(
        and(
          eq(browserSessions.userId, user.id),
          or(
            lt(browserSessions.expiresAt, now),
            lt(browserSessions.revokedAt, staleRevokedCutoff),
          ),
        ),
      )

    const activeRows = await tx
      .select({ id: browserSessions.id })
      .from(browserSessions)
      .where(
        and(
          eq(browserSessions.userId, user.id),
          isNull(browserSessions.revokedAt),
          gt(browserSessions.expiresAt, now),
        ),
      )
      .orderBy(desc(browserSessions.lastActiveAt))

    if (activeRows.length >= MAX_ACTIVE_SESSIONS_PER_USER) {
      const overflowIds = activeRows
        .slice(MAX_ACTIVE_SESSIONS_PER_USER - 1)
        .map((row) => row.id)
      if (overflowIds.length > 0) {
        await tx
          .update(browserSessions)
          .set({ revokedAt: now })
          .where(inArray(browserSessions.id, overflowIds))
      }
    }

    const [created] = await tx
      .insert(browserSessions)
      .values({
        userId: user.id,
        tokenJti: jti,
        userAgent: safeClient.userAgent,
        ipAddress: safeClient.ipAddress,
        lastActiveAt: now,
        expiresAt,
      })
      .returning()

    return created
  })

  await Promise.all([
    db
      .update(users)
      .set({
        firstAccessAt: user.firstAccessAt ?? now,
        lastAccessAt: now,
        updatedAt: now,
      })
      .where(eq(users.id, user.id)),
    db
      .insert(presenceHeartbeats)
      .values({ userId: user.id, lastSeenAt: now })
      .onConflictDoUpdate({
        target: presenceHeartbeats.userId,
        set: { lastSeenAt: now },
      }),
  ])

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    jti,
  })

  return { accessToken, session }
}

export async function logoutSession(userId: string, sessionId: string): Promise<void> {
  await db
    .update(browserSessions)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(browserSessions.id, sessionId),
        eq(browserSessions.userId, userId),
        isNull(browserSessions.revokedAt),
      ),
    )
}

export async function getAuthenticatedProfile(userId: string) {
  return getUserProfileById(userId)
}

export async function listUserSessions(userId: string, currentSessionId: string) {
  const rows = await db
    .select({
      id: browserSessions.id,
      userAgent: browserSessions.userAgent,
      ipAddress: browserSessions.ipAddress,
      lastActiveAt: browserSessions.lastActiveAt,
      expiresAt: browserSessions.expiresAt,
      revokedAt: browserSessions.revokedAt,
      createdAt: browserSessions.createdAt,
    })
    .from(browserSessions)
    .where(eq(browserSessions.userId, userId))
    .orderBy(desc(browserSessions.lastActiveAt))
    .limit(SESSION_LIST_LIMIT)

  const nowMs = Date.now()
  return rows.map((row) => ({
    ...row,
    isCurrent: row.id === currentSessionId,
    isActive: row.revokedAt === null && row.expiresAt.getTime() > nowMs,
  }))
}

export async function revokeUserSession(userId: string, targetSessionId: string) {
  const [updated] = await db
    .update(browserSessions)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(browserSessions.id, targetSessionId),
        eq(browserSessions.userId, userId),
        isNull(browserSessions.revokedAt),
      ),
    )
    .returning({ id: browserSessions.id, revokedAt: browserSessions.revokedAt })

  if (!updated) {
    throw new NotFoundError('Active browser session not found')
  }

  return updated
}
