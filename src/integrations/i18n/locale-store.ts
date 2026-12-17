import { create } from 'zustand'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locale-config'
import { loadI18n } from './i18n-loader'
import type { Locale } from './locale-config'

const LOCALE_STORAGE_KEY = 'console-locale'

export type LocaleState = {
  locale: Locale
  setLocale: (locale: Locale) => Promise<void>
}

type LocaleStoreState = LocaleState & {
  hydrate: () => Locale
}

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') {
    return DEFAULT_LOCALE
  }

  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)

    return (SUPPORTED_LOCALES as readonly string[]).includes(stored ?? '')
      ? (stored as Locale)
      : DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

function writeStoredLocale(locale: Locale): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

export const useLocaleStore = create<LocaleStoreState>()((set, get) => ({
  locale: DEFAULT_LOCALE,
  hydrate: () => {
    const locale = readStoredLocale()

    if (get().locale !== locale) {
      set({ locale })
    }

    return locale
  },
  setLocale: async (nextLocale) => {
    await loadI18n(nextLocale)

    writeStoredLocale(nextLocale)
    set({ locale: nextLocale })
  },
}))
