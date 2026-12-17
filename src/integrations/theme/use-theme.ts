import { useThemeStore } from './theme-store'
import type { ThemeProviderState } from './theme-store'

export type { ResolvedTheme, Theme, ThemeProviderState } from './theme-store'

export function useTheme(): ThemeProviderState {
  const theme = useThemeStore((state) => state.theme)
  const systemTheme = useThemeStore((state) => state.systemTheme)
  const defaultTheme = useThemeStore((state) => state.defaultTheme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const resetTheme = useThemeStore((state) => state.resetTheme)

  return {
    defaultTheme,
    resolvedTheme: theme === 'system' ? systemTheme : theme,
    resetTheme,
    setTheme,
    theme,
  }
}
