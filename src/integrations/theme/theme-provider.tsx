import { useEffect, useState } from 'react'
import { DEFAULT_THEME, ThemeContext } from './theme-context'
import type { ResolvedTheme, Theme, ThemeProviderState } from './theme-context'

const THEME_STORAGE_KEY = 'console-theme'
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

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

function readSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') {
    return 'light'
  }

  return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light'
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(
    () => readStoredTheme(storageKey) ?? defaultTheme,
  )
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(readSystemTheme)

  const resolvedTheme = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const root = window.document.documentElement

    root.classList.remove('light', 'dark')
    root.classList.add(resolvedTheme)
    document
      .querySelector("meta[name='theme-color']")
      ?.setAttribute('content', resolvedTheme === 'dark' ? '#18171d' : '#fff')
  }, [resolvedTheme])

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
