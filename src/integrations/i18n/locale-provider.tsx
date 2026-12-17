import { useEffect, useState } from 'react'
import { getI18nModule, isI18nInitialized } from './i18n-runtime'
import { loadI18n } from './i18n-loader'
import { useLocaleStore } from './locale-store'
import type { ReactNode } from 'react'

type LocaleProviderProps = { children: ReactNode }

export function LocaleProvider({ children }: LocaleProviderProps) {
  const [isReady, setIsReady] = useState(() => {
    const locale = useLocaleStore.getState().hydrate()
    const i18nModule = getI18nModule()

    if (i18nModule && isI18nInitialized()) {
      void i18nModule.initI18n(locale)
    }

    return getI18nModule() !== null && isI18nInitialized()
  })
  const locale = useLocaleStore((state) => state.locale)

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

  if (!isReady) {
    return null
  }

  return <>{children}</>
}
