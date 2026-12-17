import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { authKeys } from '#/integrations/auth/auth-keys'
import { PRIVATE_QUERY_META } from '#/integrations/auth/user-private-queries'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  fetchCurrentUser,
  loginAdmin,
  logout,
  register,
  syncCsrfToken,
} from './auth-api'
import {
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
} from './auth-mutations'
import { useAuthSession } from './auth-queries'
import type { AuthUser } from './auth-api'
import type { ReactNode } from 'react'

vi.mock('./auth-api', () => ({
  fetchCurrentUser: vi.fn(),
  loginAdmin: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
  syncCsrfToken: vi.fn(),
}))

const user: AuthUser = {
  id: 'user-1',
  username: 'user_name',
  email: 'user@example.com',
  nickname: 'User',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return { queryClient, Wrapper }
}

describe('auth queries and mutations', () => {
  beforeEach(() => {
    clearCsrfToken()
    vi.clearAllMocks()
  })

  it('loads the current user and marks the session ready with CSRF sync', async () => {
    vi.mocked(fetchCurrentUser).mockResolvedValue(user)
    vi.mocked(syncCsrfToken).mockImplementation(async () => {
      setCsrfToken('csrf-token')
      return 'csrf-token'
    })
    const { queryClient, Wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.isSessionReady).toBe(true))

    expect(result.current.user).toEqual(user)
    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.isPending).toBe(false)
    expect(result.current.csrfError).toBeNull()
    expect(getCsrfToken()).toBe('csrf-token')
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
  })

  it('keeps the user authenticated while CSRF sync is pending', async () => {
    vi.mocked(fetchCurrentUser).mockResolvedValue(user)
    let resolveCsrf!: (token: string) => void
    vi.mocked(syncCsrfToken).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCsrf = (token) => {
            setCsrfToken(token)
            resolve(token)
          }
        }),
    )
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))
    expect(result.current.isPending).toBe(true)
    expect(result.current.isSessionReady).toBe(false)
    expect(result.current.csrfError).toBeNull()

    await act(() => {
      resolveCsrf('csrf-token')
    })

    await waitFor(() => expect(result.current.isSessionReady).toBe(true))
  })

  it('exposes CSRF errors without treating the user as unauthenticated', async () => {
    const csrfError = new Error('CSRF sync failed')
    vi.mocked(fetchCurrentUser).mockResolvedValue(user)
    vi.mocked(syncCsrfToken).mockRejectedValue(csrfError)
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.csrfError).toBe(csrfError))

    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.isPending).toBe(false)
    expect(result.current.isSessionReady).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('marks an unauthenticated session as ready', async () => {
    vi.mocked(fetchCurrentUser).mockResolvedValue(null)
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.isSessionReady).toBe(true))

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.isPending).toBe(false)
    expect(result.current.user).toBeNull()
    expect(result.current.csrfError).toBeNull()
  })

  it('does not mark the session ready when the current user query fails', async () => {
    const error = new Error('Current user failed')
    vi.mocked(fetchCurrentUser).mockRejectedValue(error)
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.error).toBe(error))

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.isPending).toBe(false)
    expect(result.current.isSessionReady).toBe(false)
  })

  it('stores the user and only a sync marker after login', async () => {
    vi.mocked(loginAdmin).mockImplementation(async () => {
      setCsrfToken('csrf-token')
      return { user, csrfToken: 'csrf-token' }
    })
    const { queryClient, Wrapper } = createWrapper()
    const previousUserPrivateKey =
      accountKeys.currentUserSessionsSummary('previous-user')
    queryClient.setQueryDefaults(accountKeys.all, {
      meta: PRIVATE_QUERY_META,
    })
    queryClient.setQueryData(previousUserPrivateKey, { total: 3 })
    const { result } = renderHook(() => useLoginMutation(), {
      wrapper: Wrapper,
    })

    await act(() =>
      result.current.mutateAsync({
        email: user.email,
        password: 'password',
      }),
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(user)
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
    expect(queryClient.getQueryData(previousUserPrivateKey)).toBeUndefined()
    expect(getCsrfToken()).toBe('csrf-token')
  })

  it('replaces old auth state when a different user logs in', async () => {
    const nextUser: AuthUser = {
      ...user,
      id: 'user-2',
      email: 'other@example.com',
    }
    vi.mocked(loginAdmin).mockImplementation(async () => {
      setCsrfToken('next-token')
      return { user: nextUser, csrfToken: 'next-token' }
    })
    const { queryClient, Wrapper } = createWrapper()
    queryClient.setQueryData(authKeys.currentUser, user)
    queryClient.setQueryData(authKeys.csrf, true)
    setCsrfToken('old-token')
    const { result } = renderHook(() => useLoginMutation(), {
      wrapper: Wrapper,
    })

    await act(() =>
      result.current.mutateAsync({
        email: nextUser.email,
        password: 'password',
      }),
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(nextUser)
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
    expect(getCsrfToken()).toBe('next-token')
  })

  it('preserves the existing auth state when login fails', async () => {
    vi.mocked(loginAdmin).mockRejectedValue({
      isAxiosError: true,
      response: {
        data: { error: { code: 'INVALID_CREDENTIALS' } },
        status: 401,
      },
    })
    const { queryClient, Wrapper } = createWrapper()
    queryClient.setQueryData(authKeys.currentUser, user)
    queryClient.setQueryData(authKeys.csrf, true)
    setCsrfToken('csrf-token')
    const { result } = renderHook(() => useLoginMutation(), {
      wrapper: Wrapper,
    })

    await expect(
      act(() =>
        result.current.mutateAsync({
          email: user.email,
          password: 'wrong-password',
        }),
      ),
    ).rejects.toBeDefined()

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(user)
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
    expect(getCsrfToken()).toBe('csrf-token')
  })

  it('clears auth queries, account queries and CSRF token after logout', async () => {
    vi.mocked(logout).mockImplementation(async () => {
      clearCsrfToken()
    })
    const { queryClient, Wrapper } = createWrapper()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')

    queryClient.setQueryDefaults(accountKeys.all, {
      meta: PRIVATE_QUERY_META,
    })
    queryClient.setQueryData(authKeys.currentUser, user)
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 2 })
    setCsrfToken('csrf-token')
    const { result } = renderHook(() => useLogoutMutation(), {
      wrapper: Wrapper,
    })

    await act(() => result.current.mutateAsync())

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
  })

  it('preserves auth and account state when logout fails', async () => {
    vi.mocked(logout).mockRejectedValue(new Error('Network unavailable'))
    const { queryClient, Wrapper } = createWrapper()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')

    queryClient.setQueryDefaults(accountKeys.all, {
      meta: PRIVATE_QUERY_META,
    })
    queryClient.setQueryData(authKeys.currentUser, user)
    queryClient.setQueryData(authKeys.csrf, true)
    queryClient.setQueryData(accountKey, { total: 2 })
    setCsrfToken('csrf-token')
    const { result } = renderHook(() => useLogoutMutation(), {
      wrapper: Wrapper,
    })

    await expect(act(() => result.current.mutateAsync())).rejects.toThrow(
      'Network unavailable',
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(user)
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
    expect(queryClient.getQueryData(accountKey)).toEqual({ total: 2 })
    expect(getCsrfToken()).toBe('csrf-token')
  })

  it('does not create an auth session after registration', async () => {
    vi.mocked(register).mockResolvedValue(user)
    const { queryClient, Wrapper } = createWrapper()
    const { result } = renderHook(() => useRegisterMutation(), {
      wrapper: Wrapper,
    })

    await act(() =>
      result.current.mutateAsync({
        nickname: user.nickname,
        email: user.email,
        password: 'password',
      }),
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
  })
})
