import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import zhCN from './locales/zh-CN.json'

export const SUPPORTED_LOCALES = ['zh-CN', 'en'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'zh-CN'

const resources = {
  'zh-CN': { translation: zhCN },
  en: { translation: en },
}

let initialized = false

export async function initI18n(locale: Locale): Promise<typeof i18n> {
  const nextLocale = (SUPPORTED_LOCALES as readonly string[]).includes(locale)
    ? locale
    : DEFAULT_LOCALE

  if (!initialized) {
    await i18n.use(initReactI18next).init({
      resources,
      lng: nextLocale,
      fallbackLng: DEFAULT_LOCALE,
      interpolation: { escapeValue: false },
      initAsync: false,
    })
    initialized = true
    i18n.on('languageChanged', (language) => {
      if (typeof document !== 'undefined') {
        document.documentElement.lang = language
      }
    })
  } else if (i18n.language !== nextLocale) {
    await i18n.changeLanguage(nextLocale)
  }

  if (typeof document !== 'undefined') {
    document.documentElement.lang = i18n.language
  }

  return i18n
}

export { i18n }
