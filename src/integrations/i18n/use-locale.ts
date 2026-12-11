import { useContext } from 'react'
import { LocaleContext } from './locale-context'
import type { LocaleContextType } from './locale-context'

export type { LocaleContextType } from './locale-context'

export function useLocale(): LocaleContextType {
  const context = useContext(LocaleContext)

  if (!context) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }

  return context
}
