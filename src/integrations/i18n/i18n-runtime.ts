import type { i18n as I18nInstance } from 'i18next'
import type { Locale } from './locale-config'

export type I18nModule = {
  readonly initI18n: (locale: Locale) => Promise<I18nInstance>
  readonly i18n: I18nInstance
}

let i18nModule: I18nModule | null = null
let initialized = false

export function getI18nModule(): I18nModule | null {
  return i18nModule
}

export function isI18nInitialized(): boolean {
  return initialized
}

export function registerI18nModule(module: I18nModule) {
  i18nModule = module
}

export function markI18nInitialized() {
  initialized = true
}
