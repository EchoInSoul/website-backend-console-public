import { useLocaleStore } from './locale-store'
import type { LocaleState } from './locale-store'

export type { LocaleState } from './locale-store'

export function useLocale(): LocaleState {
  const locale = useLocaleStore((state) => state.locale)
  const setLocale = useLocaleStore((state) => state.setLocale)

  return { locale, setLocale }
}
