import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  clearStoredSessionHint,
  hasStoredSessionHint,
  setStoredSessionHint,
  subscribeSessionSync,
  subscribeUnauthorized,
} from '../lib/authStorage.ts'
import { ApiClientError } from '../services/apiClient.ts'
import {
  fetchCurrentUser,
  loginWithCredentials,
  logoutCurrentSession,
} from '../services/authApi.ts'
import { fetchApiHealth, type HealthPayloadDto } from '../services/systemApi.ts'
import type { AuthUserProfile } from '../types/auth.ts'
import { AuthContext, type AuthStatus } from './authContextValue.ts'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [sessionActive, setSessionActive] = useState<boolean>(() => hasStoredSessionHint())
  const [status, setStatus] = useState<AuthStatus>(() =>
    hasStoredSessionHint() ? 'checking' : 'guest',
  )
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [sessionNonce, setSessionNonce] = useState(0)
  const [user, setUser] = useState<AuthUserProfile | null>(null)
  const [health, setHealth] = useState<HealthPayloadDto | null>(null)
  const [healthStatus, setHealthStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [healthError, setHealthError] = useState<string | null>(null)

  useEffect(() => {
    const unsubUnauthorized = subscribeUnauthorized(() => {
      clearStoredSessionHint()
      setSessionActive(false)
      setUser(null)
      setSessionError(null)
      setStatus('guest')
    })
    const unsubSync = subscribeSessionSync((active) => {
      if (!active) {
        setSessionActive(false)
        setUser(null)
        setSessionError(null)
        setStatus('guest')
        return
      }
      setSessionActive(true)
      setSessionError(null)
      setStatus((prev) => (prev === 'guest' ? 'checking' : prev))
      setSessionNonce((n) => n + 1)
    })
    return () => {
      unsubUnauthorized()
      unsubSync()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchApiHealth(controller.signal).then(
      (payload) => {
        setHealth(payload)
        setHealthStatus('ready')
        setHealthError(null)
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setHealthStatus('error')
        setHealthError(error instanceof Error ? error.message : 'API connectivity error')
      },
    )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!sessionActive) return
    const controller = new AbortController()
    fetchCurrentUser(controller.signal).then(
      (profile) => {
        if (controller.signal.aborted) return
        setUser(profile)
        setSessionError(null)
        setStatus('authenticated')
      },
      (err: unknown) => {
        if (controller.signal.aborted) return
        // Only wipe local session hint on explicit auth rejection; keep transient 5xx/offline state intact.
        if (err instanceof ApiClientError && (err.statusCode === 401 || err.statusCode === 403)) {
          clearStoredSessionHint()
          setSessionActive(false)
          setUser(null)
          setSessionError(null)
          setStatus('guest')
          return
        }
        setSessionError(err instanceof Error ? err.message : 'Unable to reach NotThatGoodWeb API')
        setStatus('unavailable')
      },
    )
    return () => controller.abort()
  }, [sessionActive, sessionNonce])

  const retrySession = useCallback(() => {
    setSessionError(null)
    setStatus('checking')
    setSessionNonce((n) => n + 1)
  }, [])

  const refreshHealth = useCallback(async () => {
    setHealthStatus('loading')
    setHealthError(null)
    try {
      const payload = await fetchApiHealth()
      setHealth(payload)
      setHealthStatus('ready')
    } catch (error: unknown) {
      setHealthStatus('error')
      setHealthError(error instanceof Error ? error.message : 'API connectivity error')
    }
  }, [])

  const setAuthenticatedSession = useCallback(
    (_accessToken: string, profile: AuthUserProfile) => {
      setStoredSessionHint()
      setSessionActive(true)
      setUser(profile)
      setSessionError(null)
      setStatus('authenticated')
    },
    [],
  )

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthUserProfile> => {
      const result = await loginWithCredentials(identifier, password)
      setAuthenticatedSession(result.accessToken, result.user)
      return result.user
    },
    [setAuthenticatedSession],
  )

  const logout = useCallback(async () => {
    try {
      if (hasStoredSessionHint()) {
        await logoutCurrentSession()
      }
    } finally {
      clearStoredSessionHint()
      setSessionActive(false)
      setUser(null)
      setSessionError(null)
      setStatus('guest')
    }
  }, [])

  const refreshProfile = useCallback(async (): Promise<AuthUserProfile | null> => {
    if (!hasStoredSessionHint()) return null
    const profile = await fetchCurrentUser()
    setUser(profile)
    setSessionError(null)
    setStatus('authenticated')
    return profile
  }, [])

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        token: null,
        sessionError,
        health,
        healthStatus,
        healthError,
        refreshHealth,
        retrySession,
        login,
        logout,
        refreshProfile,
        setAuthenticatedSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
