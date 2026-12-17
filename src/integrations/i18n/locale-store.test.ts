import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_LOCALE } from './locale-config'
import { useLocaleStore } from './locale-store'

const mocks = vi.hoisted(() => ({
  loadI18n: vi.fn(),
}))

vi.mock('./i18n-loader', () => ({
  loadI18n: mocks.loadI18n,
}))

describe('locale store', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.loadI18n.mockResolvedValue(undefined)
    window.localStorage.removeItem('console-locale')
    useLocaleStore.setState({ locale: DEFAULT_LOCALE })
  })

  afterEach(() => {
    window.localStorage.removeItem('console-locale')
    useLocaleStore.setState({ locale: DEFAULT_LOCALE })
  })

  it('loads and persists the raw locale value after loading succeeds', async () => {
    await useLocaleStore.getState().setLocale('en')

    expect(mocks.loadI18n).toHaveBeenCalledWith('en')
    expect(window.localStorage.getItem('console-locale')).toBe('en')
    expect(useLocaleStore.getState().locale).toBe('en')
  })

  it('keeps the current locale and storage unchanged when loading fails', async () => {
    mocks.loadI18n.mockRejectedValueOnce(new Error('locale load failed'))

    await expect(useLocaleStore.getState().setLocale('en')).rejects.toThrow(
      'locale load failed',
    )

    expect(useLocaleStore.getState().locale).toBe(DEFAULT_LOCALE)
    expect(window.localStorage.getItem('console-locale')).toBeNull()
  })

  it('hydrates a valid stored locale and falls back for an invalid value', () => {
    window.localStorage.setItem('console-locale', 'en')

    expect(useLocaleStore.getState().hydrate()).toBe('en')
    expect(useLocaleStore.getState().locale).toBe('en')

    window.localStorage.setItem('console-locale', 'fr')

    expect(useLocaleStore.getState().hydrate()).toBe(DEFAULT_LOCALE)
    expect(useLocaleStore.getState().locale).toBe(DEFAULT_LOCALE)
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
        useLocaleStore.getState().hydrate()
      }).not.toThrow()
    } finally {
      if (descriptor) {
        Object.defineProperty(window, 'localStorage', descriptor)
      }
    }
  })
})
