import type { AuthUserProfile, UpdateProfileInput, UserPreferencesDto } from '../types/auth.ts'
import { apiFetch } from './apiClient.ts'

export interface UpdatePreferencesInput {
  editMode?: boolean
  courseOverviewFilter?: UserPreferencesDto['courseOverviewFilter']
  courseOverviewSort?: UserPreferencesDto['courseOverviewSort']
  courseOverviewView?: UserPreferencesDto['courseOverviewView']
  courseOverviewPageSize?: UserPreferencesDto['courseOverviewPageSize']
  calendarHiddenScopes?: string[]
  resetToDefault?: boolean
}

export function fetchMyProfile(signal?: AbortSignal): Promise<AuthUserProfile> {
  return apiFetch<AuthUserProfile>('/users/me/profile', { signal })
}

export function updateMyProfile(input: UpdateProfileInput): Promise<AuthUserProfile> {
  return apiFetch<AuthUserProfile>('/users/me/profile', {
    method: 'PATCH',
    body: input,
  })
}

export function updateMyPreferences(input: UpdatePreferencesInput): Promise<UserPreferencesDto> {
  return apiFetch<UserPreferencesDto>('/users/me/preferences', {
    method: 'PATCH',
    body: input,
  })
}
