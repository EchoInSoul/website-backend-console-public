import { createContext } from 'react'
import type { Locale } from './i18n'

export type LocaleContextType = {
  locale: Locale
  setLocale: (locale: Locale) => Promise<void>
}

export const LocaleContext = createContext<LocaleContextType | null>(null)
