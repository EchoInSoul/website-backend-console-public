import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locale-config'
import { markI18nInitialized, registerI18nModule } from './i18n-runtime'
import zhCN from './locales/zh-CN.json'
import type { Resource } from 'i18next'
import type { Locale } from './locale-config'

export { DEFAULT_LOCALE, SUPPORTED_LOCALES }
export type { Locale }

const resources: Resource = {
  'zh-CN': { translation: zhCN },
}

const loadedLocales = new Set<Locale>(['zh-CN'])
let enResourcePromise: Promise<Resource['en']> | null = null
let initialized = false

async function loadEnglishResource(): Promise<Resource['en']> {
  enResourcePromise ??= import('./locales/en.json').then((loaded) => ({
    translation: loaded.default,
  }))

  return enResourcePromise
}

async function ensureLocaleResource(locale: Locale) {
  if (loadedLocales.has(locale)) {
    return
  }

  const enResource = await loadEnglishResource()
  resources[locale] = enResource
  loadedLocales.add(locale)

  if (initialized) {
    i18n.addResourceBundle(
      locale,
      'translation',
      enResource.translation,
      true,
      true,
    )
  }
}

export async function initI18n(locale: Locale): Promise<typeof i18n> {
  const nextLocale = (SUPPORTED_LOCALES as readonly string[]).includes(locale)
    ? locale
    : DEFAULT_LOCALE

  await ensureLocaleResource(nextLocale)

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

  markI18nInitialized()

  return i18n
}

registerI18nModule({ initI18n, i18n })

export { i18n }
