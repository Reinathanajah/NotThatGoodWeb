import type { NextFunction, Request, Response } from 'express'
import { and, eq, gt, isNull } from 'drizzle-orm'
import { resolveAllowedOrigins } from '../config/cors.js'
import { db } from '../db/index.js'
import { browserSessions, presenceHeartbeats, users } from '../db/schema.js'
import { verifyAccessToken } from '../utils/crypto.js'
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js'
import { parseCookieValue, SESSION_COOKIE_NAME } from '../utils/sessionCookie.js'

const ACTIVITY_UPDATE_INTERVAL_MS = 60_000
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export interface AuthContext {
  userId: string
  role: string
  sessionId: string
  tokenJti: string
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext
    }
  }
}

function assertCookieMutationOriginAllowed(req: Request): void {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) return
  const originHeader = req.headers.origin
  if (!originHeader) return

  const host = req.headers.host?.trim()
  const allowed = resolveAllowedOrigins()
  if (host) {
    allowed.add(`https://${host}`)
    allowed.add(`http://${host}`)
  }
  if (!allowed.has(originHeader)) {
    throw new ForbiddenError('Cross-origin cookie mutation is not permitted')
  }
}

function extractRequestToken(req: Request): { token: string; source: 'bearer' | 'cookie' } | null {
  const header = req.headers.authorization
  if (header) {
    if (!header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header')
    }
    return { token: header.slice('Bearer '.length).trim(), source: 'bearer' }
  }

  const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME)
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' }
  }

  return null
}

async function resolveSessionFromRequest(req: Request): Promise<AuthContext | null> {
  const extracted = extractRequestToken(req)
  if (!extracted) {
    throw new UnauthorizedError('Missing or invalid Authorization header')
  }

  if (extracted.source === 'cookie') {
    assertCookieMutationOriginAllowed(req)
  }

  let payload: { sub: string; role: string; jti: string }
  try {
    payload = verifyAccessToken(extracted.token)
  } catch {
    throw new UnauthorizedError('Invalid or expired access token')
  }

  const now = new Date()
  const [session] = await db
    .select({
      id: browserSessions.id,
      userId: browserSessions.userId,
      lastActiveAt: browserSessions.lastActiveAt,
      role: users.role,
      isActive: users.isActive,
    })
    .from(browserSessions)
    .innerJoin(users, eq(browserSessions.userId, users.id))
    .where(
      and(
        eq(browserSessions.tokenJti, payload.jti),
        eq(browserSessions.userId, payload.sub),
        isNull(browserSessions.revokedAt),
        gt(browserSessions.expiresAt, now),
      ),
    )
    .limit(1)

  if (!session || !session.isActive) {
    throw new UnauthorizedError('Session has expired or been revoked')
  }

  // Throttle session & presence writes to at most once per minute per session to curb DB write amplification.
  if (now.getTime() - session.lastActiveAt.getTime() >= ACTIVITY_UPDATE_INTERVAL_MS) {
    await Promise.all([
      db
        .update(browserSessions)
        .set({ lastActiveAt: now })
        .where(eq(browserSessions.id, session.id)),
      db
        .insert(presenceHeartbeats)
        .values({ userId: session.userId, lastSeenAt: now })
        .onConflictDoUpdate({
          target: presenceHeartbeats.userId,
          set: { lastSeenAt: now },
        }),
    ])
  }

  return {
    userId: session.userId,
    role: session.role,
    sessionId: session.id,
    tokenJti: payload.jti,
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    req.auth = (await resolveSessionFromRequest(req)) ?? undefined
    next()
  } catch (err) {
    next(err)
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const hasBearer = Boolean(req.headers.authorization)
  const hasCookie = Boolean(parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME))
  if (!hasBearer && !hasCookie) {
    next()
    return
  }

  try {
    req.auth = (await resolveSessionFromRequest(req)) ?? undefined
    next()
  } catch (err) {
    next(err)
  }
}
