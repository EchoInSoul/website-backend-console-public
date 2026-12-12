import { act, cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { authKeys } from '#/integrations/auth/auth-keys'
import {
  notifyAuthInvalidated,
  notifyCsrfTokenCleared,
} from '#/integrations/auth/auth-events'
import {
  cancelLogout,
  clearSessionEstablished,
  clearSessionExpiredNotice,
  beginLogout,
  hasSessionExpiredNotice,
  markSessionEstablished,
} from '#/integrations/auth/session-notice'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import { requireAuthenticatedRoute } from '#/features/auth'
import { AuthSessionBridge } from './auth-session-bridge'
import type * as TanStackRouter from '@tanstack/react-router'
import type { AxiosAdapter, AxiosResponse } from 'axios'

const routerMock = vi.hoisted(() => ({
  navigate: vi.fn(),
  pathname: '/',
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof TanStackRouter>()

  return {
    ...actual,
    useRouter: () => ({
      state: { location: { pathname: routerMock.pathname } },
      navigate: routerMock.navigate,
    }),
  }
})

const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

function authRequiredError(config: Parameters<AxiosAdapter>[0]) {
  return new AxiosError(
    'Authentication required',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    {
      config,
      data: {
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Authentication required',
        },
      },
      headers: {},
      status: 401,
      statusText: 'Unauthorized',
    } satisfies AxiosResponse,
  )
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

describe('AuthSessionBridge with the real Axios interceptor', () => {
  beforeEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    cancelLogout()
    routerMock.navigate.mockReset()
    routerMock.navigate.mockResolvedValue(undefined)
    routerMock.pathname = '/'
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    cleanup()
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    cancelLogout()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('does not overwrite the current-user cache on current-user invalidation', async () => {
    const queryClient = createQueryClient()
    const cachedUser = { id: 'user-1' }
    queryClient.setQueryData(authKeys.currentUser, cachedUser)
    queryClient.setQueryData(authKeys.csrf, true)
    setCsrfToken('existing-token')

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    axiosInstance.defaults.adapter = async (config) => {
      throw authRequiredError(config)
    }

    await expect(axiosInstance.get('/api/v1/user/me')).rejects.toBeInstanceOf(
      AxiosError,
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(cachedUser)
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('lets the guard resolve /user/me as unauthenticated without canceling its query', async () => {
    markSessionEstablished()
    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    axiosInstance.defaults.adapter = async (config) => {
      throw authRequiredError(config)
    }

    await expect(requireAuthenticatedRoute(queryClient)).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(hasSessionExpiredNotice()).toBe(true)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('removes the CSRF sync marker when the token is cleared', () => {
    const queryClient = createQueryClient()
    const cachedUser = { id: 'user-1' }
    queryClient.setQueryData(authKeys.currentUser, cachedUser)
    queryClient.setQueryData(authKeys.csrf, true)

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => notifyCsrfTokenCleared())

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(cachedUser)
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
  })

  it('clears current-user cache but not notice state on runtime API invalidation', () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    queryClient.setQueryData(authKeys.currentUser, { id: 'user-1' })
    queryClient.setQueryData(authKeys.csrf, true)

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
    })

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeNull()
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(hasSessionExpiredNotice()).toBe(true)
    expect(routerMock.navigate).toHaveBeenCalledWith({
      to: '/login',
      replace: true,
    })
  })

  it('does not report an expired notice for a logout request', () => {
    markSessionEstablished()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({
        kind: 'logout',
        url: '/api/v1/user/auth/logout',
        method: 'POST',
      })
    })

    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('suppresses API notices while logging out', () => {
    markSessionEstablished()
    beginLogout()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
    })

    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('does not navigate or add a notice for current-user invalidation', () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    queryClient.setQueryData(authKeys.csrf, true)

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({
        kind: 'current-user',
        url: '/api/v1/user/me',
        method: 'GET',
      })
    })

    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('deduplicates navigation for concurrent API invalidations', () => {
    markSessionEstablished()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/projects' })
    })

    expect(routerMock.navigate).toHaveBeenCalledOnce()
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('does not navigate again from a public route', () => {
    markSessionEstablished()
    routerMock.pathname = '/login'

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
    })

    expect(routerMock.navigate).not.toHaveBeenCalled()
  })
})
