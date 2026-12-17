import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_THEME, THEME_STORAGE_KEY, useThemeStore } from './theme-store'

function resetThemeStore() {
  useThemeStore.setState({
    theme: DEFAULT_THEME,
    systemTheme: 'light',
    defaultTheme: DEFAULT_THEME,
    storageKey: THEME_STORAGE_KEY,
  })
}

function stubMatchMedia(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-color-scheme') && dark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

describe('theme store', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetThemeStore()
    stubMatchMedia(false)
  })

  afterEach(() => {
    window.localStorage.clear()
    resetThemeStore()
    vi.unstubAllGlobals()
  })

  it('hydrates a stored theme and the current system preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    stubMatchMedia(true)

    useThemeStore.getState().hydrate({
      defaultTheme: DEFAULT_THEME,
      storageKey: THEME_STORAGE_KEY,
    })

    expect(useThemeStore.getState().theme).toBe('dark')
    expect(useThemeStore.getState().systemTheme).toBe('dark')
  })

  it('falls back to the default theme for an invalid stored value', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia')

    useThemeStore.getState().hydrate({
      defaultTheme: DEFAULT_THEME,
      storageKey: THEME_STORAGE_KEY,
    })

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
  })

  it('persists raw theme values through setTheme and removes them on reset', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    useThemeStore.getState().hydrate({
      defaultTheme: DEFAULT_THEME,
      storageKey: THEME_STORAGE_KEY,
    })

    useThemeStore.getState().setTheme('light')

    expect(useThemeStore.getState().theme).toBe('light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')

    useThemeStore.getState().resetTheme()

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('does not throw when localStorage is unavailable', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage unavailable')
      },
    })

    try {
      expect(() => {
        useThemeStore.getState().setTheme('dark')
        useThemeStore.getState().resetTheme()
        useThemeStore.getState().hydrate({
          defaultTheme: DEFAULT_THEME,
          storageKey: THEME_STORAGE_KEY,
        })
      }).not.toThrow()
    } finally {
      if (descriptor) {
        Object.defineProperty(window, 'localStorage', descriptor)
      }
    }
  })
})
