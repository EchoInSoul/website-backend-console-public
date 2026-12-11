import { createContext, useContext } from 'react'
import type { Locale } from '#/lib/i18n'

export type LocaleContextType = {
  locale: Locale
  setLocale: (locale: Locale) => Promise<void>
}

export const LocaleContext = createContext<LocaleContextType | null>(null)

export function useLocale() {
  const context = useContext(LocaleContext)

  if (!context) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }

  return context
}
