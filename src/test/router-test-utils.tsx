import { cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { vi } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { clearCsrfToken } from '#/integrations/auth/csrf-token'
import {
  clearConsoleAccessDeniedNotice,
  clearSessionEstablished,
  clearSessionExpiredNotice,
} from '#/integrations/auth/session-notice'
import { i18n, initI18n } from '#/integrations/i18n/i18n'
import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { ThemeProvider } from '#/integrations/theme/theme-provider'
import type { AxiosAdapter, AxiosResponse } from 'axios'
import type { ReactNode } from 'react'

vi.mock('#/app/shell/root-document', () => ({
  RootDocument: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

export type RouterAuthScenario =
  'authenticated' | 'unauthenticated' | 'user-error' | 'csrf-error'

export type RouterAuthCounters = {
  currentUser: number
  csrf: number
}

type RouterTestOptions = {
  auth?: RouterAuthScenario
  role?: 'admin' | 'user'
  mobile?: boolean
  reducedMotion?: boolean
  wrapAdapter?: (base: AxiosAdapter) => AxiosAdapter
}

type EnvironmentSnapshot = {
  theme: string | null
  locale: string | null
  htmlClassName: string
  htmlLang: string
  hadThemeColor: boolean
  themeColor: string | null
  i18nLanguage: string | null
}

const TEST_USER = {
  id: 'user-1',
  username: 'test_user',
  email: 'test@example.com',
  nickname: 'Test User',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
} as const

function response(config: Parameters<AxiosAdapter>[0], data: unknown) {
  return {
    config,
    data,
    headers: {},
    status: 200,
    statusText: 'OK',
  } satisfies AxiosResponse
}

function httpError(
  config: Parameters<AxiosAdapter>[0],
  status: number,
  code: string,
) {
  return new AxiosError(code, 'ERR_BAD_REQUEST', config, undefined, {
    config,
    data: { error: { code, message: code } },
    headers: {},
    status,
    statusText: String(status),
  } satisfies AxiosResponse)
}

function createAuthAdapter(
  scenario: RouterAuthScenario,
  role: 'admin' | 'user',
  counters: RouterAuthCounters,
): AxiosAdapter {
  return async (config) => {
    const url = config.url ?? ''
    const user = { ...TEST_USER, role }

    if (url.endsWith('/api/v1/user/me')) {
      counters.currentUser += 1

      if (scenario === 'unauthenticated') {
        throw httpError(config, 401, 'AUTH_REQUIRED')
      }

      if (scenario === 'user-error') {
        throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
      }

      return response(config, { data: { user } })
    }

    if (url.endsWith('/api/v1/user/me/sessions')) {
      return response(config, {
        data: {
          items: [
            {
              id: 'session-1',
              isCurrent: true,
              createdAt: TEST_USER.createdAt,
              lastActivityAt: TEST_USER.updatedAt,
              expiresAt: TEST_USER.updatedAt + 86_400,
              ipAddress: null,
              userAgent: null,
              device: 'Test Desktop',
              deviceType: 'desktop',
              browser: 'Test Browser',
              os: 'Test OS',
              location: null,
            },
          ],
          total: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        },
      })
    }

    if (
      (config.method ?? 'get').toLowerCase() === 'get' &&
      url.endsWith('/api/v1/admin/users')
    ) {
      return response(config, {
        data: {
          items: [],
          total: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0,
        },
      })
    }

    if (url.endsWith('/api/v1/user/auth/csrf')) {
      counters.csrf += 1

      if (scenario === 'csrf-error') {
        throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
      }

      return response(config, { data: { csrfToken: 'test-csrf-token' } })
    }

    if (url.endsWith('/api/v1/health')) {
      return response(config, {
        data: { status: 'ok', database: { status: 'up' } },
      })
    }

    throw new Error(`Unexpected request in router test: ${url}`)
  }
}

function installAuthAdapter(
  scenario: RouterAuthScenario,
  role: 'admin' | 'user',
  counters: RouterAuthCounters,
  wrapAdapter?: (base: AxiosAdapter) => AxiosAdapter,
) {
  const originalAdapter = axiosInstance.defaults.adapter
  const originalBaseURL = axiosInstance.defaults.baseURL
  const baseAdapter = createAuthAdapter(scenario, role, counters)

  axiosInstance.defaults.adapter = wrapAdapter
    ? wrapAdapter(baseAdapter)
    : baseAdapter

  return () => {
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseURL
  }
}

function captureEnvironment(): EnvironmentSnapshot {
  const themeColor = document.querySelector<HTMLMetaElement>(
    "meta[name='theme-color']",
  )

  return {
    theme: window.localStorage.getItem('console-theme'),
    locale: window.localStorage.getItem('console-locale'),
    htmlClassName: document.documentElement.className,
    htmlLang: document.documentElement.lang,
    hadThemeColor: themeColor !== null,
    themeColor: themeColor?.getAttribute('content') ?? null,
    i18nLanguage: i18n.isInitialized ? i18n.language : null,
  }
}

async function restoreEnvironment(snapshot: EnvironmentSnapshot) {
  if (snapshot.i18nLanguage && i18n.isInitialized) {
    await i18n.changeLanguage(snapshot.i18nLanguage)
  }

  restoreStorageValue('console-theme', snapshot.theme)
  restoreStorageValue('console-locale', snapshot.locale)
  document.documentElement.className = snapshot.htmlClassName
  document.documentElement.lang = snapshot.htmlLang

  const themeColor = document.querySelector<HTMLMetaElement>(
    "meta[name='theme-color']",
  )

  if (snapshot.hadThemeColor && themeColor) {
    if (snapshot.themeColor === null) {
      themeColor.removeAttribute('content')
    } else {
      themeColor.setAttribute('content', snapshot.themeColor)
    }
  }
}

function restoreStorageValue(key: string, value: string | null) {
  if (value === null) {
    window.localStorage.removeItem(key)
  } else {
    window.localStorage.setItem(key, value)
  }
}

function installBrowserStubs(options: RouterTestOptions) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches:
        (query.includes('max-width') && options.mobile === true) ||
        (query.includes('prefers-reduced-motion: reduce') &&
          options.reducedMotion === true),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )

  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserver {
      disconnect = vi.fn()
      observe = vi.fn()
      unobserve = vi.fn()
    },
  )
}

export async function renderRouterTestApp(
  initialPath = '/account/profile',
  options: RouterTestOptions = {},
) {
  await initI18n('zh-CN')
  const { routeTree } = await import('#/routeTree.gen')
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
  const counters: RouterAuthCounters = { currentUser: 0, csrf: 0 }
  const restoreAuth = installAuthAdapter(
    options.auth ?? 'authenticated',
    options.role ?? 'user',
    counters,
    options.wrapAdapter,
  )
  const environmentSnapshot = captureEnvironment()

  installBrowserStubs(options)

  const history = createMemoryHistory({ initialEntries: [initialPath] })
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
  })

  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LocaleProvider>
          <RouterProvider router={router} />
        </LocaleProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )

  const cleanupHarness = async () => {
    cleanup()
    queryClient.clear()
    restoreAuth()
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    clearConsoleAccessDeniedNotice()
    await restoreEnvironment(environmentSnapshot)
    vi.unstubAllGlobals()
  }

  return {
    ...rendered,
    cleanup: cleanupHarness,
    counters,
    history,
    queryClient,
    router,
  }
}
