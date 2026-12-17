import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from './theme-provider'
import { DEFAULT_THEME, THEME_STORAGE_KEY, useThemeStore } from './theme-store'
import { useTheme } from './use-theme'

type ChangeListener = (event: MediaQueryListEvent) => void

function createMatchMedia(initialDark: boolean) {
  const listeners = new Set<ChangeListener>()
  let isDark = initialDark

  const matchMedia = vi.fn((query: string) => ({
    matches: query.includes('prefers-color-scheme') && isDark,
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: ChangeListener) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: string, listener: ChangeListener) => {
      listeners.delete(listener)
    },
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

  return {
    matchMedia,
    setDark(next: boolean) {
      isDark = next

      for (const listener of listeners) {
        listener({ matches: next } as MediaQueryListEvent)
      }
    },
  }
}

function resetThemeStore() {
  useThemeStore.setState({
    theme: DEFAULT_THEME,
    systemTheme: 'light',
    defaultTheme: DEFAULT_THEME,
    storageKey: THEME_STORAGE_KEY,
  })
}

function ResolvedThemeProbe() {
  const { resolvedTheme, theme } = useTheme()

  return <span data-testid="resolved-theme">{`${theme}:${resolvedTheme}`}</span>
}

function renderProvider() {
  return render(
    <ThemeProvider>
      <ResolvedThemeProbe />
    </ThemeProvider>,
  )
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ''
    resetThemeStore()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    window.localStorage.clear()
    document.documentElement.className = ''
    resetThemeStore()
  })

  it('resolves the initial system preference', () => {
    const media = createMatchMedia(true)
    vi.stubGlobal('matchMedia', media.matchMedia)

    renderProvider()

    expect(screen.getByTestId('resolved-theme')).toHaveTextContent(
      'system:dark',
    )
    expect(document.documentElement).toHaveClass('dark')
  })

  it('updates resolvedTheme when the system preference changes in system mode', () => {
    const media = createMatchMedia(false)
    vi.stubGlobal('matchMedia', media.matchMedia)

    renderProvider()

    expect(screen.getByTestId('resolved-theme')).toHaveTextContent(
      'system:light',
    )

    act(() => {
      media.setDark(true)
    })

    expect(screen.getByTestId('resolved-theme')).toHaveTextContent(
      'system:dark',
    )
    expect(document.documentElement).toHaveClass('dark')
  })

  it.each(['light', 'dark'] as const)(
    'ignores system changes when the selected theme is %s',
    (storedTheme) => {
      const media = createMatchMedia(false)
      vi.stubGlobal('matchMedia', media.matchMedia)
      window.localStorage.setItem(THEME_STORAGE_KEY, storedTheme)

      renderProvider()

      expect(screen.getByTestId('resolved-theme')).toHaveTextContent(
        `${storedTheme}:${storedTheme}`,
      )

      act(() => {
        media.setDark(true)
      })

      expect(screen.getByTestId('resolved-theme')).toHaveTextContent(
        `${storedTheme}:${storedTheme}`,
      )
      expect(document.documentElement).toHaveClass(storedTheme)
    },
  )
})
