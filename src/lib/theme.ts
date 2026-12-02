export type ThemeMode = 'dark' | 'light'

const THEME_STORAGE_KEY = 'ntgw_theme'

export function getStoredTheme(): ThemeMode | null {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'dark' || saved === 'light' ? saved : null
  } catch {
    return null
  }
}

export function getInitialTheme(): ThemeMode {
  const stored = getStoredTheme()
  if (stored) return stored
  return 'light'
}

export function applyTheme(mode: ThemeMode): void {
  const root = document.documentElement
  root.dataset.theme = mode

  const metaTheme = document.querySelector('meta[name="theme-color"]')
  if (metaTheme) {
    metaTheme.setAttribute('content', mode === 'dark' ? '#101318' : '#FFFFFF')
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Ignore storage restrictions in private browsing windows.
  }
}

export function initTheme(): ThemeMode {
  const initial = getInitialTheme()
  applyTheme(initial)
  return initial
}
