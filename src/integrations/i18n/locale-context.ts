import { createContext } from 'react'
import type { Locale } from './locale-config'

export type LocaleContextType = {
  locale: Locale
  setLocale: (locale: Locale) => Promise<void>
}

export const LocaleContext = createContext<LocaleContextType | null>(null)
