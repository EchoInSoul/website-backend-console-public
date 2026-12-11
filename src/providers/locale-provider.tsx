import { useEffect, useState } from 'react'
import { LocaleContext } from '#/hooks/use-locale'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, initI18n } from '#/lib/i18n'
import type { Locale } from '#/lib/i18n'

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
    void initI18n(DEFAULT_LOCALE)
    return DEFAULT_LOCALE
  })

  useEffect(() => {
    const stored = readStoredLocale()

    if (stored !== locale) {
      void initI18n(stored).then(() => setLocaleState(stored))
    }
  }, [locale])

  const setLocale = async (next: Locale) => {
    await initI18n(next)

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
    }

    setLocaleState(next)
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  )
}
