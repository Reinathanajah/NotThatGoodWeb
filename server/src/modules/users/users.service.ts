import { eq, getTableColumns } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { users } from '../../db/schema.js'
import { NotFoundError } from '../../utils/errors.js'
import { mapPreferencesRow } from './users.preferences.js'
import {
  findCategorySummary,
  findPrivateStorageUsageBytes,
  findUserBaseProfile,
  findUserPreferencesRow,
} from './users.repository.js'

export {
  DEFAULT_USER_PREFERENCES,
  updateUserPreferences,
  type UpdatePreferencesInput,
  type UserPreferencesDto,
} from './users.preferences.js'

export interface UpdateProfileInput {
  fullName?: string
  emailVisibility?: 'hidden' | 'course_participants' | 'everyone'
  country?: string
  city?: string
  timezone?: string
  preferredLang?: 'en' | 'id' | 'zh_cn'
  [extraProperty: string]: unknown
}

// VULN [BOPLA-2] Excessive data exposure: "public profile" returns the whole
// users row (select *) instead of a safe subset. Leaks passwordHash, email even
// when emailVisibility = 'hidden', studentIdNumber, role, isActive, quota...
export async function getPublicProfileById(targetUserId: string) {
  const [row] = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1)
  if (!row) {
    throw new NotFoundError('User not found')
  }
  return row
}

export async function getUserProfileById(userId: string) {
  const row = await findUserBaseProfile(userId)
  if (!row) {
    throw new NotFoundError('User profile not found')
  }

  const [prefs, faculty, program, usedBytes] = await Promise.all([
    findUserPreferencesRow(userId),
    findCategorySummary(row.facultyCategoryId),
    findCategorySummary(row.programCategoryId),
    findPrivateStorageUsageBytes(userId),
  ])

  const nowMs = Date.now()

  return {
    ...row,
    faculty,
    program,
    loginActivity: {
      firstAccessAt: row.firstAccessAt,
      lastAccessAt: row.lastAccessAt,
      accountAgeSeconds: row.firstAccessAt
        ? Math.max(0, Math.floor((nowMs - row.firstAccessAt.getTime()) / 1000))
        : null,
      secondsSinceLastAccess: row.lastAccessAt
        ? Math.max(0, Math.floor((nowMs - row.lastAccessAt.getTime()) / 1000))
        : null,
    },
    storage: {
      quotaBytes: row.privateFilesQuotaBytes,
      usedBytes,
      remainingBytes: Math.max(0, row.privateFilesQuotaBytes - usedBytes),
    },
    preferences: mapPreferencesRow(prefs),
  }
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  // VULN [BOPLA-1] Mass assignment: every key in the request body that matches a
  // column on the `users` table is copied into the UPDATE. The secure version
  // copied only the six editable profile fields one by one. Now a user can also
  // write `role`, `isActive`, `privateFilesQuotaBytes`, `email`, `studentIdNumber`...
  const columns = getTableColumns(users)
  const updates: Record<string, unknown> = { updatedAt: new Date() }
  for (const [key, value] of Object.entries(input)) {
    if (key !== 'id' && key in columns && value !== undefined) updates[key] = value
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning({ id: users.id })

  if (!updated) {
    throw new NotFoundError('User profile not found')
  }

  return getUserProfileById(userId)
}
