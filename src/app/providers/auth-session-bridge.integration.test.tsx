import { act, cleanup, render, waitFor } from '@testing-library/react'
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
import { AuthSessionBridge } from './auth-session-bridge'
import type { AxiosAdapter, AxiosResponse } from 'axios'

const routerMock = vi.hoisted(() => ({
  navigate: vi.fn(),
  pathname: '/',
}))

vi.mock('@tanstack/react-router', () => ({
  useRouter: () => ({
    state: { location: { pathname: routerMock.pathname } },
    navigate: routerMock.navigate,
  }),
}))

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

  it('clears current user and CSRF state on AUTH_REQUIRED', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(authKeys.currentUser, { id: 'user-1' })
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

    await waitFor(() =>
      expect(queryClient.getQueryData(authKeys.currentUser)).toBeNull(),
    )
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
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

  it('marks an expired notice and navigates for runtime API invalidation', () => {
    markSessionEstablished()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ url: '/api/v1/orders' })
    })

    expect(hasSessionExpiredNotice()).toBe(true)
    expect(routerMock.navigate).toHaveBeenCalledWith({
      to: '/login',
      replace: true,
    })
  })

  it('does not report an expired notice while logging out', () => {
    markSessionEstablished()
    beginLogout()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ url: '/api/v1/auth/logout' })
    })

    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('does not navigate when the current-user request triggers invalidation', () => {
    markSessionEstablished()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ url: '/api/v1/user/me' })
    })

    expect(hasSessionExpiredNotice()).toBe(true)
    expect(routerMock.navigate).not.toHaveBeenCalled()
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
      notifyAuthInvalidated({ url: '/api/v1/orders' })
    })

    expect(routerMock.navigate).not.toHaveBeenCalled()
  })
})
