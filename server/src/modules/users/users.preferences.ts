import { db } from '../../db/index.js'
import { userPreferences } from '../../db/schema.js'

export interface UserPreferencesDto {
  editMode: boolean
  courseOverviewFilter: string
  courseOverviewSort: string
  courseOverviewView: string
  courseOverviewPageSize: number
  calendarHiddenScopes: string[]
}

export const DEFAULT_USER_PREFERENCES: UserPreferencesDto = {
  editMode: false,
  courseOverviewFilter: 'all',
  courseOverviewSort: 'name',
  courseOverviewView: 'list',
  courseOverviewPageSize: 12,
  calendarHiddenScopes: [],
}

export interface UpdatePreferencesInput {
  editMode?: boolean
  courseOverviewFilter?: string
  courseOverviewSort?: string
  courseOverviewView?: string
  courseOverviewPageSize?: number
  calendarHiddenScopes?: string[]
  resetToDefault?: boolean
}

export function mapPreferencesRow(row?: typeof userPreferences.$inferSelect | null): UserPreferencesDto {
  if (!row) return DEFAULT_USER_PREFERENCES
  return {
    editMode: row.editMode,
    courseOverviewFilter: row.courseOverviewFilter,
    courseOverviewSort: row.courseOverviewSort,
    courseOverviewView: row.courseOverviewView,
    courseOverviewPageSize: row.courseOverviewPageSize,
    calendarHiddenScopes: row.calendarHiddenScopes,
  }
}

export async function updateUserPreferences(
  userId: string,
  input: UpdatePreferencesInput,
): Promise<UserPreferencesDto> {
  const now = new Date()

  if (input.resetToDefault) {
    const [saved] = await db
      .insert(userPreferences)
      .values({ userId, ...DEFAULT_USER_PREFERENCES, updatedAt: now })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { ...DEFAULT_USER_PREFERENCES, updatedAt: now },
      })
      .returning()
    return mapPreferencesRow(saved)
  }

  const normalizedScopes =
    input.calendarHiddenScopes !== undefined ? [...new Set(input.calendarHiddenScopes)] : undefined

  const insertValues: typeof userPreferences.$inferInsert = {
    userId,
    editMode: input.editMode ?? DEFAULT_USER_PREFERENCES.editMode,
    courseOverviewFilter:
      input.courseOverviewFilter ?? DEFAULT_USER_PREFERENCES.courseOverviewFilter,
    courseOverviewSort: input.courseOverviewSort ?? DEFAULT_USER_PREFERENCES.courseOverviewSort,
    courseOverviewView: input.courseOverviewView ?? DEFAULT_USER_PREFERENCES.courseOverviewView,
    courseOverviewPageSize:
      input.courseOverviewPageSize ?? DEFAULT_USER_PREFERENCES.courseOverviewPageSize,
    calendarHiddenScopes: normalizedScopes ?? DEFAULT_USER_PREFERENCES.calendarHiddenScopes,
    updatedAt: now,
  }

  // Only update explicitly supplied columns on conflict so concurrent PATCHes do not clobber each other.
  const conflictPatch: Partial<typeof userPreferences.$inferInsert> = { updatedAt: now }
  if (input.editMode !== undefined) conflictPatch.editMode = input.editMode
  if (input.courseOverviewFilter !== undefined) {
    conflictPatch.courseOverviewFilter = input.courseOverviewFilter
  }
  if (input.courseOverviewSort !== undefined) {
    conflictPatch.courseOverviewSort = input.courseOverviewSort
  }
  if (input.courseOverviewView !== undefined) {
    conflictPatch.courseOverviewView = input.courseOverviewView
  }
  if (input.courseOverviewPageSize !== undefined) {
    conflictPatch.courseOverviewPageSize = input.courseOverviewPageSize
  }
  if (normalizedScopes !== undefined) {
    conflictPatch.calendarHiddenScopes = normalizedScopes
  }

  const [saved] = await db
    .insert(userPreferences)
    .values(insertValues)
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: conflictPatch,
    })
    .returning()

  return mapPreferencesRow(saved)
}
