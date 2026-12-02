import { notifyUnauthorized } from '../lib/authStorage.ts'
import { clientEnv } from '../lib/env.ts'
import type { ApiEnvelope, ApiErrorDetail, ApiResult } from '../types/api.ts'

export class ApiClientError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details: ApiErrorDetail[]

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }

  getFieldError(fieldName: string): string | null {
    const match = this.details.find(
      (item) => item.field === fieldName || item.field === `body.${fieldName}`,
    )
    return match?.message ?? null
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  skipAuth?: boolean
  skipUnauthorizedEvent?: boolean
  headers?: Record<string, string>
}

export function buildApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${clientEnv.apiBaseUrl}${normalized}`
}

export function parseJsonSafe(rawText: string): unknown {
  if (!rawText.trim()) return null
  try {
    return JSON.parse(rawText)
  } catch {
    return null
  }
}

function summarizeGatewayText(status: number, rawText?: string): string {
  if (status === 413) {
    return 'Request payload exceeds the server size limit.'
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'Server gateway is temporarily unreachable. Please try again.'
  }
  const trimmed = rawText?.trim() ?? ''
  if (trimmed && !trimmed.startsWith('<')) {
    return trimmed.replace(/\s+/g, ' ').slice(0, 180)
  }
  return `Request failed with HTTP ${status}`
}

export function decodeErrorEnvelope(
  status: number,
  parsed: unknown,
  rawText?: string,
): ApiClientError {
  if (parsed && typeof parsed === 'object' && 'error' in parsed) {
    const body = (parsed as ApiEnvelope<unknown>).error
    if (body) {
      return new ApiClientError(
        status,
        body.code || `HTTP_${status}`,
        body.message || summarizeGatewayText(status, rawText),
        body.details ?? [],
      )
    }
  }
  return new ApiClientError(status, `HTTP_${status}`, summarizeGatewayText(status, rawText))
}

export async function apiFetchWithMeta<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const response = await fetch(buildApiUrl(path), {
    method: options.method ?? 'GET',
    credentials: 'include',
    signal: options.signal,
    headers: {
      Accept: 'application/json',
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  })

  const rawText = await response.text()
  const parsed = parseJsonSafe(rawText)

  if (response.status === 401 && !options.skipUnauthorizedEvent) {
    notifyUnauthorized()
  }

  if (response.status === 204 && !rawText.trim()) {
    return { data: undefined as T, meta: undefined }
  }

  const envelope = parsed as ApiEnvelope<T> | null
  if (!response.ok || !envelope?.ok || envelope.data === undefined) {
    throw decodeErrorEnvelope(response.status, parsed, rawText)
  }

  return { data: envelope.data, meta: envelope.meta }
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const result = await apiFetchWithMeta<T>(path, options)
  return result.data
}
