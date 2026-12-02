import type { SupportedLang } from '../types/auth.ts'
import type { I18nPayloadDto } from '../types/i18n.ts'
import { apiFetch } from './apiClient.ts'

export interface HealthPayloadDto {
  service: string
  mode?: string
  environment: string
  database: { connected: boolean; latencyMs: number }
  utcTime: string
}

export function fetchApiHealth(signal?: AbortSignal): Promise<HealthPayloadDto> {
  return apiFetch<HealthPayloadDto>('/health', {
    signal,
    skipAuth: true,
    skipUnauthorizedEvent: true,
  })
}

export function fetchI18nStrings(
  lang?: SupportedLang,
  signal?: AbortSignal,
): Promise<I18nPayloadDto> {
  const query = lang ? `?lang=${encodeURIComponent(lang)}` : ''
  return apiFetch<I18nPayloadDto>(`/i18n/strings${query}`, {
    signal,
    skipUnauthorizedEvent: true,
  })
}
