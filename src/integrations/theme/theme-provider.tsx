import { useEffect, useState } from 'react'
import {
  DARK_MEDIA_QUERY,
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  useThemeStore,
} from './theme-store'
import type { Theme } from './theme-store'
import type { ReactNode } from 'react'

type ThemeProviderProps = {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

function useHydrateTheme(defaultTheme: Theme, storageKey: string) {
  useState(() => {
    useThemeStore.getState().hydrate({ defaultTheme, storageKey })
    return null
  })
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  useHydrateTheme(defaultTheme, storageKey)
  const theme = useThemeStore((state) => state.theme)
  const systemTheme = useThemeStore((state) => state.systemTheme)
  const resolvedTheme = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return
    }

    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      useThemeStore.getState().setSystemTheme(event.matches ? 'dark' : 'light')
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

  return <>{children}</>
}
