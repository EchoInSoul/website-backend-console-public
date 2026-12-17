import { create } from 'zustand'

export type Theme = 'dark' | 'light' | 'system'
export type ResolvedTheme = Exclude<Theme, 'system'>

export type ThemeProviderState = {
  defaultTheme: Theme
  resolvedTheme: ResolvedTheme
  theme: Theme
  setTheme: (theme: Theme) => void
  resetTheme: () => void
}

export const DEFAULT_THEME: Theme = 'system'
export const THEME_STORAGE_KEY = 'console-theme'
export const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

type HydrateThemeOptions = {
  defaultTheme: Theme
  storageKey: string
}

type ThemeStoreState = {
  theme: Theme
  systemTheme: ResolvedTheme
  defaultTheme: Theme
  storageKey: string
  setTheme: (theme: Theme) => void
  resetTheme: () => void
  setSystemTheme: (theme: ResolvedTheme) => void
  hydrate: (options: HydrateThemeOptions) => void
}

function readStoredTheme(storageKey: string): Theme | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const value = window.localStorage.getItem(storageKey)

    return value === 'light' || value === 'dark' || value === 'system'
      ? value
      : null
  } catch {
    return null
  }
}

function writeStoredTheme(storageKey: string, theme: Theme): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(storageKey, theme)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

function removeStoredTheme(storageKey: string): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.removeItem(storageKey)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

function readSystemTheme(): ResolvedTheme {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return 'light'
  }

  try {
    return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export const useThemeStore = create<ThemeStoreState>()((set, get) => ({
  theme: DEFAULT_THEME,
  systemTheme: 'light',
  defaultTheme: DEFAULT_THEME,
  storageKey: THEME_STORAGE_KEY,
  setTheme: (theme) => {
    writeStoredTheme(get().storageKey, theme)
    set({ theme })
  },
  resetTheme: () => {
    removeStoredTheme(get().storageKey)
    set({ theme: get().defaultTheme })
  },
  setSystemTheme: (systemTheme) => {
    if (get().systemTheme === systemTheme) {
      return
    }

    set({ systemTheme })
  },
  hydrate: ({ defaultTheme, storageKey }) => {
    const theme = readStoredTheme(storageKey) ?? defaultTheme
    const systemTheme = readSystemTheme()
    const current = get()

    if (
      current.theme === theme &&
      current.systemTheme === systemTheme &&
      current.defaultTheme === defaultTheme &&
      current.storageKey === storageKey
    ) {
      return
    }

    set({ theme, systemTheme, defaultTheme, storageKey })
  },
}))
