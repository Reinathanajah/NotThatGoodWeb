import { eq } from 'drizzle-orm'
import { isAdvancedLabMode, isBflaBoplaLabMode } from '../../config/env.js'
import { db } from '../../db/index.js'
import { users } from '../../db/schema.js'
import { BadRequestError, NotFoundError } from '../../utils/errors.js'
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
  role?: 'student' | 'lecturer' | 'admin'
  privateFilesQuotaBytes?: number
  accountSync?: {
    capabilityTier?: 'student' | 'lecturer' | 'admin'
    storageQuotaOverride?: number
  }
}

export async function getUserProfileById(userId: string, projection?: string) {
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
    ...(isBflaBoplaLabMode() || (isAdvancedLabMode() && projection === 'account_audit_v2')
      ? {
          internalMetadata: {
            accountRoleInternal: row.role,
            privateFilesQuotaBytes: row.privateFilesQuotaBytes,
            facultyCategoryId: row.facultyCategoryId,
            programCategoryId: row.programCategoryId,
            syncSchemaHint: 'accountSync.capabilityTier',
            auditFlags: ['bopla_exposed_internal_object'],
          },
        }
      : {}),
  }
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  if (
    isAdvancedLabMode() &&
    (input.role !== undefined || input.privateFilesQuotaBytes !== undefined)
  ) {
    throw new BadRequestError('Direct modification of protected account fields is not permitted')
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() }

  if (input.fullName !== undefined) updates.fullName = input.fullName
  if (input.emailVisibility !== undefined) updates.emailVisibility = input.emailVisibility
  if (input.country !== undefined) updates.country = input.country
  if (input.city !== undefined) updates.city = input.city
  if (input.timezone !== undefined) updates.timezone = input.timezone
  if (input.preferredLang !== undefined) updates.preferredLang = input.preferredLang

  if (isBflaBoplaLabMode()) {
    if (input.role !== undefined) updates.role = input.role
    if (input.privateFilesQuotaBytes !== undefined) {
      updates.privateFilesQuotaBytes = input.privateFilesQuotaBytes
    }
  } else if (isAdvancedLabMode() && input.accountSync) {
    if (input.accountSync.capabilityTier !== undefined) {
      updates.role = input.accountSync.capabilityTier
    }
    if (input.accountSync.storageQuotaOverride !== undefined) {
      updates.privateFilesQuotaBytes = input.accountSync.storageQuotaOverride
    }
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
