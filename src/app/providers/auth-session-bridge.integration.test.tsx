import { act, cleanup, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { listCurrentUserSessions } from '#/integrations/api/generated/user/user'
import { authKeys } from '#/integrations/auth/auth-keys'
import { PRIVATE_QUERY_META } from '#/integrations/auth/user-private-queries'
import {
  notifyAuthInvalidated,
  notifyCsrfTokenCleared,
  notifyRoleForbidden,
} from '#/integrations/auth/auth-events'
import {
  cancelLogout,
  clearConsoleAccessDeniedNotice,
  clearSessionEstablished,
  clearSessionExpiredNotice,
  beginLogout,
  hasConsoleAccessDeniedNotice,
  hasSessionExpiredNotice,
  markSessionEstablished,
} from '#/integrations/auth/session-notice'
import {
  clearCsrfToken,
  getCsrfToken,
  getSessionGeneration,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  currentUserQueryOptions,
  requireAuthenticatedRoute,
} from '#/features/auth'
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

function apiError(
  config: Parameters<AxiosAdapter>[0],
  status: number,
  code: string,
) {
  return new AxiosError(code, 'ERR_BAD_REQUEST', config, undefined, {
    config,
    data: {
      error: {
        code,
        message: code,
      },
    },
    headers: {},
    status,
    statusText: String(status),
  } satisfies AxiosResponse)
}

function authRequiredError(config: Parameters<AxiosAdapter>[0]) {
  return apiError(config, 401, 'AUTH_REQUIRED')
}

function createQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryDefaults(accountKeys.all, {
    meta: PRIVATE_QUERY_META,
  })

  return queryClient
}

describe('AuthSessionBridge with the real Axios interceptor', () => {
  beforeEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    clearConsoleAccessDeniedNotice()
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
    clearConsoleAccessDeniedNotice()
    cancelLogout()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('does not overwrite the current-user cache on current-user invalidation', async () => {
    const queryClient = createQueryClient()
    const cachedUser = { id: 'user-1' }
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(authKeys.currentUser, cachedUser)
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 2 })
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
    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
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
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(authKeys.currentUser, { id: 'user-1' })
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 2 })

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
    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(hasSessionExpiredNotice()).toBe(true)
    expect(routerMock.navigate).toHaveBeenCalledWith({
      to: '/login',
      replace: true,
    })
  })

  it('clears account cache idempotently without an expired notice on logout request', () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(accountKey, { total: 2 })

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({
        kind: 'logout',
        url: '/api/v1/user/auth/logout',
        method: 'POST',
      })
      notifyAuthInvalidated({
        kind: 'logout',
        url: '/api/v1/user/auth/logout',
        method: 'POST',
      })
    })

    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('suppresses API notices while logging out but still clears account cache', () => {
    markSessionEstablished()
    beginLogout()
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(accountKey, { total: 2 })

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
    })

    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('does not navigate or add a notice for current-user invalidation', () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 2 })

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
    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('deduplicates navigation for concurrent API invalidations', () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(accountKey, { total: 2 })

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/projects' })
    })

    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(routerMock.navigate).toHaveBeenCalledOnce()
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('does not navigate again from a public route but still clears account cache', () => {
    markSessionEstablished()
    routerMock.pathname = '/login'
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(accountKey, { total: 2 })

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => {
      notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders' })
    })

    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('invalidates auth and clears account cache when sessions return 401 AUTH_REQUIRED', async () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(authKeys.currentUser, { id: 'user-1' })
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 3 })
    setCsrfToken('existing-token')

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    axiosInstance.defaults.adapter = async (config) => {
      throw authRequiredError(config)
    }

    await expect(listCurrentUserSessions()).rejects.toBeInstanceOf(AxiosError)

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeNull()
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
    expect(hasSessionExpiredNotice()).toBe(true)
    expect(routerMock.navigate).toHaveBeenCalledWith({
      to: '/login',
      replace: true,
    })
  })

  it('keeps auth state and account cache when sessions return a non-AUTH_REQUIRED 401', async () => {
    markSessionEstablished()
    const queryClient = createQueryClient()
    const cachedUser = { id: 'user-1' }
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(authKeys.currentUser, cachedUser)
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 3 })
    setCsrfToken('existing-token')

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    axiosInstance.defaults.adapter = async (config) => {
      throw apiError(config, 401, 'INVALID_CREDENTIALS')
    }

    await expect(listCurrentUserSessions()).rejects.toBeInstanceOf(AxiosError)

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(cachedUser)
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
    expect(queryClient.getQueryData(accountKey)).toEqual({ total: 3 })
    expect(getCsrfToken()).toBe('existing-token')
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(routerMock.navigate).not.toHaveBeenCalled()
  })

  it('handles a runtime role-forbidden response by invalidating cached auth checks', async () => {
    markSessionEstablished()
    setCsrfToken('existing-token')
    const generation = getSessionGeneration()
    const queryClient = createQueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')
    queryClient.setQueryData(authKeys.currentUser, {
      id: 'user-1',
      role: 'admin',
    })
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 2 })

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    await act(async () => {
      notifyRoleForbidden()
    })

    await waitFor(() => {
      expect(routerMock.navigate).toHaveBeenCalledWith({
        to: '/login',
        replace: true,
      })
    })
    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
    expect(getSessionGeneration()).toBeGreaterThan(generation)
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(hasConsoleAccessDeniedNotice()).toBe(true)
  })

  it('deduplicates concurrent role-forbidden events', async () => {
    markSessionEstablished()
    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    await act(async () => {
      notifyRoleForbidden()
      notifyRoleForbidden()
    })

    await waitFor(() => {
      expect(routerMock.navigate).toHaveBeenCalledOnce()
    })
    expect(hasConsoleAccessDeniedNotice()).toBe(true)
  })

  it('resets the role-forbidden lock only after a new fetch confirms admin', async () => {
    markSessionEstablished()
    setCsrfToken('existing-token')
    const queryClient = createQueryClient()
    let currentRole: 'admin' | 'user' = 'user'

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return {
          config,
          data: {
            data: {
              user: {
                id: 'user-1',
                username: 'test_user',
                email: 'test@example.com',
                nickname: 'Test User',
                avatar: null,
                role: currentRole,
                status: 'active',
                createdAt: 1_700_000_000,
                updatedAt: 1_700_000_000,
              },
            },
          },
          headers: {},
          status: 200,
          statusText: 'OK',
        } satisfies AxiosResponse
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    await act(async () => {
      notifyRoleForbidden()
    })
    await waitFor(() => {
      expect(routerMock.navigate).toHaveBeenCalledOnce()
    })

    await act(async () => {
      await queryClient.fetchQuery({
        ...currentUserQueryOptions,
        staleTime: 0,
      })
    })
    await act(async () => {
      notifyRoleForbidden()
    })
    expect(routerMock.navigate).toHaveBeenCalledOnce()

    queryClient.setQueryData(authKeys.currentUser, {
      id: 'user-1',
      role: 'admin',
    })
    await act(async () => {
      notifyRoleForbidden()
    })
    expect(routerMock.navigate).toHaveBeenCalledOnce()

    currentRole = 'admin'
    await act(async () => {
      await queryClient.fetchQuery({
        ...currentUserQueryOptions,
        staleTime: 0,
      })
    })
    await act(async () => {
      notifyRoleForbidden()
    })
    await waitFor(() => {
      expect(routerMock.navigate).toHaveBeenCalledTimes(2)
    })
  })

  it('does not clear the waiting flag on a manual cache write during a real verification', async () => {
    markSessionEstablished()
    setCsrfToken('existing-token')
    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    await act(async () => {
      notifyRoleForbidden()
    })
    await waitFor(() => {
      expect(routerMock.navigate).toHaveBeenCalledOnce()
    })

    let pendingConfig: Parameters<AxiosAdapter>[0] | null = null
    let resolveUser: ((response: AxiosResponse) => void) | null = null

    axiosInstance.defaults.adapter = (config) => {
      pendingConfig = config

      return new Promise<AxiosResponse>((resolve) => {
        resolveUser = resolve
      })
    }

    let pending!: Promise<unknown>
    await act(async () => {
      pending = queryClient.fetchQuery({
        ...currentUserQueryOptions,
        staleTime: 0,
      })
      await Promise.resolve()
    })
    await waitFor(() => {
      expect(resolveUser).not.toBeNull()
    })

    act(() => {
      queryClient.setQueryData(authKeys.currentUser, {
        id: 'user-1',
        role: 'admin',
      })
    })

    await act(async () => {
      resolveUser?.({
        config: pendingConfig as Parameters<AxiosAdapter>[0],
        data: {
          data: {
            user: {
              id: 'user-1',
              username: 'test_user',
              email: 'test@example.com',
              nickname: 'Test User',
              avatar: null,
              role: 'admin',
              status: 'active',
              createdAt: 1_700_000_000,
              updatedAt: 1_700_000_000,
            },
          },
        },
        headers: {},
        status: 200,
        statusText: 'OK',
      })
      await pending
    })

    await act(async () => {
      notifyRoleForbidden()
    })
    await waitFor(() => {
      expect(routerMock.navigate).toHaveBeenCalledTimes(2)
    })
  })
})
