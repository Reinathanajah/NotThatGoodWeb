import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { DEFAULT_EN_STRINGS, DEFAULT_LANGUAGE_OPTIONS } from '../lib/i18nDefaults.ts'
import { fetchI18nStrings } from '../services/systemApi.ts'
import { updateMyProfile } from '../services/usersApi.ts'
import type { SupportedLang } from '../types/auth.ts'
import type { I18nStringsMap, LanguageOptionDto } from '../types/i18n.ts'
import { useAuth } from './authContextValue.ts'
import { I18nContext } from './i18nContextValue.ts'

interface I18nProviderProps {
  children: ReactNode
}

function syncHtmlLang(lang: SupportedLang): void {
  document.documentElement.lang = lang === 'zh_cn' ? 'zh-CN' : lang
}

export function I18nProvider({ children }: I18nProviderProps) {
  const { user, status, refreshProfile } = useAuth()
  const [selectedLang, setSelectedLang] = useState<SupportedLang>('en')
  const [strings, setStrings] = useState<I18nStringsMap>(DEFAULT_EN_STRINGS)
  const [availableLanguages, setAvailableLanguages] =
    useState<LanguageOptionDto[]>(DEFAULT_LANGUAGE_OPTIONS)
  const [switching, setSwitching] = useState(false)
  const [langError, setLangError] = useState<string | null>(null)

  const activeLang = status === 'authenticated' && user ? user.preferredLang : selectedLang

  useEffect(() => {
    const controller = new AbortController()
    syncHtmlLang(activeLang)
    fetchI18nStrings(activeLang, controller.signal).then(
      (payload) => {
        if (controller.signal.aborted) return
        setStrings(payload.strings)
        setAvailableLanguages(payload.availableLanguages)
        setLangError(null)
        syncHtmlLang(payload.lang)
      },
      () => {},
    )
    return () => controller.abort()
  }, [activeLang])

  const changeLanguage = useCallback(
    async (nextLang: SupportedLang) => {
      if (switching || nextLang === activeLang) return
      setSwitching(true)
      setLangError(null)
      try {
        if (status === 'authenticated') {
          await updateMyProfile({ preferredLang: nextLang })
          await refreshProfile()
        } else {
          setSelectedLang(nextLang)
        }
      } catch (err: unknown) {
        setLangError(err instanceof Error ? err.message : 'Unable to switch language')
      } finally {
        setSwitching(false)
      }
    },
    [activeLang, refreshProfile, status, switching],
  )

  return (
    <I18nContext.Provider
      value={{
        lang: activeLang,
        strings,
        availableLanguages,
        switching,
        langError,
        changeLanguage,
      }}
    >
      {children}
    </I18nContext.Provider>
  )
}
