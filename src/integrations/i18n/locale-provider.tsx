import { useEffect, useState } from 'react'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locale-config'
import { getI18nModule, isI18nInitialized } from './i18n-runtime'
import { loadI18n } from './i18n-loader'
import { LocaleContext } from './locale-context'
import type { Locale } from './locale-config'

const LOCALE_STORAGE_KEY = 'console-locale'

type LocaleProviderProps = { children: React.ReactNode }

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') {
    return DEFAULT_LOCALE
  }

  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)

  return (SUPPORTED_LOCALES as readonly string[]).includes(stored ?? '')
    ? (stored as Locale)
    : DEFAULT_LOCALE
}

export function LocaleProvider({ children }: LocaleProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const initial = readStoredLocale()
    const i18nModule = getI18nModule()

    if (i18nModule && isI18nInitialized()) {
      void i18nModule.initI18n(initial)
    }

    return initial
  })
  const [isReady, setIsReady] = useState(
    () => getI18nModule() !== null && isI18nInitialized(),
  )

  useEffect(() => {
    if (isReady) {
      return
    }

    let cancelled = false

    void loadI18n(locale).then(() => {
      if (!cancelled) {
        setIsReady(true)
      }
    })

    return () => {
      cancelled = true
    }
  }, [isReady, locale])

  const setLocale = async (next: Locale) => {
    await loadI18n(next)

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
    }

    setLocaleState(next)
  }

  if (!isReady) {
    return null
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  )
}
