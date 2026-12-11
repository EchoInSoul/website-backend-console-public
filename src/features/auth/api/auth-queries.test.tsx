import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  fetchCurrentUser,
  login,
  logout,
  register,
  syncCsrfToken,
} from './auth-api'
import {
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
} from './auth-mutations'
import { authKeys, useAuthSession } from './auth-queries'
import type { AuthUser } from './auth-api'
import type { ReactNode } from 'react'

vi.mock('./auth-api', () => ({
  fetchCurrentUser: vi.fn(),
  login: vi.fn(),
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

  it('loads the current user and CSRF token together', async () => {
    vi.mocked(fetchCurrentUser).mockResolvedValue(user)
    vi.mocked(syncCsrfToken).mockImplementation(async () => {
      setCsrfToken('csrf-token')
      return 'csrf-token'
    })
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))
    await waitFor(() => expect(getCsrfToken()).toBe('csrf-token'))

    expect(result.current.user).toEqual(user)
  })

  it('stores the user and CSRF token after login', async () => {
    vi.mocked(login).mockResolvedValue({ user, csrfToken: 'csrf-token' })
    const { queryClient, Wrapper } = createWrapper()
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
    expect(queryClient.getQueryData(authKeys.csrf)).toBe('csrf-token')
  })

  it('clears auth queries and CSRF token after logout', async () => {
    vi.mocked(logout).mockImplementation(async () => {
      clearCsrfToken()
    })
    const { queryClient, Wrapper } = createWrapper()
    queryClient.setQueryData(authKeys.currentUser, user)
    queryClient.setQueryData(authKeys.csrf, 'csrf-token')
    setCsrfToken('csrf-token')
    const { result } = renderHook(() => useLogoutMutation(), {
      wrapper: Wrapper,
    })

    await act(() => result.current.mutateAsync())

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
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
