import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_THEME, ThemeContext } from '#/hooks/use-theme'
import type {
  ResolvedTheme,
  Theme,
  ThemeProviderState,
} from '#/hooks/use-theme'

const THEME_STORAGE_KEY = 'console-theme'

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

function readStoredTheme(storageKey: string): Theme | null {
  if (typeof window === 'undefined') {
    return null
  }

  const value = window.localStorage.getItem(storageKey)

  return value === 'light' || value === 'dark' || value === 'system'
    ? value
    : null
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme)

  const resolvedTheme = useMemo((): ResolvedTheme => {
    if (theme !== 'system') {
      return theme
    }

    if (typeof window === 'undefined') {
      return 'light'
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }, [theme])

  useEffect(() => {
    const stored = readStoredTheme(storageKey)

    if (stored && stored !== theme) {
      setThemeState(stored)
    }
  }, [storageKey, theme])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const root = window.document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = (current: ResolvedTheme) => {
      root.classList.remove('light', 'dark')
      root.classList.add(current)
      document
        .querySelector("meta[name='theme-color']")
        ?.setAttribute('content', current === 'dark' ? '#18171d' : '#fff')
    }

    const handleChange = () => {
      if (theme === 'system') {
        applyTheme(mediaQuery.matches ? 'dark' : 'light')
      }
    }

    applyTheme(resolvedTheme)
    mediaQuery.addEventListener('change', handleChange)

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme, resolvedTheme])

  const setTheme = (next: Theme) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, next)
    }

    setThemeState(next)
  }

  const resetTheme = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(storageKey)
    }

    setThemeState(defaultTheme)
  }

  const contextValue: ThemeProviderState = {
    defaultTheme,
    resolvedTheme,
    resetTheme,
    theme,
    setTheme,
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}
