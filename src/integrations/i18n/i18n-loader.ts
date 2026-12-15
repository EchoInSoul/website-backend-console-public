import { getI18nModule } from './i18n-runtime'
import type { I18nModule } from './i18n-runtime'
import type { Locale } from './locale-config'

let modulePromise: Promise<I18nModule> | null = null

async function importI18nModule(): Promise<I18nModule> {
  const registeredModule = getI18nModule()

  if (registeredModule) {
    return registeredModule
  }

  modulePromise ??= import('./i18n').finally(() => {
    modulePromise = null
  })

  return modulePromise
}

export async function loadI18n(locale: Locale): Promise<void> {
  const module = await importI18nModule()
  await module.initI18n(locale)
}
