const SESSION_HINT_KEY = 'ntgw_session_active'
const LEGACY_TOKEN_KEY = 'ntgw_access_token'

type UnauthorizedListener = () => void
type SessionSyncListener = (active: boolean) => void

const unauthorizedListeners = new Set<UnauthorizedListener>()

function purgeLegacyTokenStorage(): void {
  try {
    window.localStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // Ignore storage access failures cleanly.
  }
}

export function hasStoredSessionHint(): boolean {
  purgeLegacyTokenStorage()
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1'
  } catch {
    return false
  }
}

export function setStoredSessionHint(): void {
  purgeLegacyTokenStorage()
  try {
    window.localStorage.setItem(SESSION_HINT_KEY, '1')
  } catch {
    // Ignore storage failures when cookies/storage are restricted.
  }
}

export function clearStoredSessionHint(): void {
  purgeLegacyTokenStorage()
  try {
    window.localStorage.removeItem(SESSION_HINT_KEY)
  } catch {
    // Ignore storage cleanup failures cleanly.
  }
}

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

export function notifyUnauthorized(): void {
  for (const listener of unauthorizedListeners) {
    listener()
  }
}

export function subscribeSessionSync(listener: SessionSyncListener): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SESSION_HINT_KEY) {
      listener(event.newValue === '1')
    }
  }
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener('storage', handleStorage)
  }
}
