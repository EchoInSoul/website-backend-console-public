import { useContext } from 'react'
import { ThemeContext } from './theme-context'
import type { ThemeProviderState } from './theme-context'

export type { ResolvedTheme, Theme, ThemeProviderState } from './theme-context'

export function useTheme(): ThemeProviderState {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }

  return context
}
