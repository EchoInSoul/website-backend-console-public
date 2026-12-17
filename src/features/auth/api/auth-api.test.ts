import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loginAdmin as loginAdminRequest } from '#/integrations/api/generated/admin/admin'
import {
  getCsrfToken as fetchCsrfToken,
  getCurrentUser,
  logoutUser,
  registerUser,
} from '#/integrations/api/generated/user/user'
import {
  CsrfSessionChangedError,
  clearCsrfToken,
  getCsrfToken,
  getSessionGeneration,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  clearSessionEstablished,
  clearSessionExpiredNotice,
  hasEstablishedSession,
  hasSessionExpiredNotice,
  markSessionEstablished,
  markSessionExpiredNotice,
} from '#/integrations/auth/session-notice'
import {
  InvalidAuthUserResponseError,
  fetchCurrentUser,
  loginAdmin,
  logout,
  register,
  syncCsrfToken,
} from './auth-api'
import type * as GeneratedUserApi from '#/integrations/api/generated/user/user'
import type * as GeneratedAdminApi from '#/integrations/api/generated/admin/admin'
import type { AuthUser } from './auth-api'

vi.mock('#/integrations/api/generated/admin/admin', async (importOriginal) => {
  const actual = await importOriginal<typeof GeneratedAdminApi>()

  return { ...actual, loginAdmin: vi.fn() }
})

vi.mock('#/integrations/api/generated/user/user', async (importOriginal) => {
  const actual = await importOriginal<typeof GeneratedUserApi>()

  return {
    ...actual,
    getCsrfToken: vi.fn(),
    getCurrentUser: vi.fn(),
    logoutUser: vi.fn(),
    registerUser: vi.fn(),
  }
})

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

describe('auth API', () => {
  beforeEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    vi.clearAllMocks()
  })

  it('logs in and stores the returned CSRF token', async () => {
    vi.mocked(loginAdminRequest).mockResolvedValue({
      data: { user, csrfToken: 'csrf-token' },
    })

    await expect(
      loginAdmin({ email: user.email, password: 'password' }),
    ).resolves.toEqual({ user, csrfToken: 'csrf-token' })
    expect(getCsrfToken()).toBe('csrf-token')
    expect(hasEstablishedSession()).toBe(true)
  })

  it('clears an expired notice when login succeeds', async () => {
    markSessionEstablished()
    markSessionExpiredNotice()
    vi.mocked(loginAdminRequest).mockResolvedValue({
      data: { user, csrfToken: 'csrf-token' },
    })

    await loginAdmin({ email: user.email, password: 'password' })

    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('keeps an existing token when login fails with invalid credentials', async () => {
    setCsrfToken('existing-token')
    const generation = getSessionGeneration()
    vi.mocked(loginAdminRequest).mockRejectedValue({
      isAxiosError: true,
      message: 'Invalid credentials',
      response: {
        data: {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid credentials',
          },
        },
        status: 401,
      },
    })

    await expect(
      loginAdmin({ email: user.email, password: 'wrong-password' }),
    ).rejects.toBeDefined()
    expect(getCsrfToken()).toBe('existing-token')
    expect(getSessionGeneration()).toBe(generation)
  })

  it('returns the current user and records an established session', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ data: { user } })

    await expect(fetchCurrentUser()).resolves.toEqual(user)
    expect(hasEstablishedSession()).toBe(true)
  })

  it('treats a 401 AUTH_REQUIRED response as unauthenticated', async () => {
    setCsrfToken('stale-token')
    vi.mocked(getCurrentUser).mockRejectedValue({
      isAxiosError: true,
      message: 'Authentication required',
      response: {
        data: {
          error: { code: 'AUTH_REQUIRED', message: 'Authentication required' },
        },
        status: 401,
      },
    })

    await expect(fetchCurrentUser()).resolves.toBeNull()
  })

  it('does not treat another 401 error as unauthenticated', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue({
      isAxiosError: true,
      message: 'Session revoked',
      response: {
        data: {
          error: { code: 'SESSION_REVOKED', message: 'Session revoked' },
        },
        status: 401,
      },
    })

    await expect(fetchCurrentUser()).rejects.toBeDefined()
  })

  it('rejects a malformed current-user response', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      data: {
        user: { id: 'user-1' } as AuthUser,
      },
    })

    await expect(fetchCurrentUser()).rejects.toBeInstanceOf(
      InvalidAuthUserResponseError,
    )
  })

  it('rejects a current-user response with the removed deleted status', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      data: {
        user: { ...user, status: 'deleted' } as unknown as AuthUser,
      },
    })

    await expect(fetchCurrentUser()).rejects.toBeInstanceOf(
      InvalidAuthUserResponseError,
    )
  })

  it('registers a user without creating a session', async () => {
    vi.mocked(registerUser).mockResolvedValue({
      data: { user },
    })

    await expect(
      register({
        nickname: user.nickname,
        email: user.email,
        password: 'password',
      }),
    ).resolves.toEqual(user)
    expect(getCsrfToken()).toBeNull()
  })

  it('refreshes and stores the CSRF token', async () => {
    vi.mocked(fetchCsrfToken).mockResolvedValue({
      data: { csrfToken: 'fresh-token' },
    })

    await expect(syncCsrfToken()).resolves.toBe('fresh-token')
    expect(getCsrfToken()).toBe('fresh-token')
  })

  it('does not write a stale CSRF token after the session changes', async () => {
    setCsrfToken('old-token')
    vi.mocked(fetchCsrfToken).mockImplementation(async () => {
      clearCsrfToken()
      return { data: { csrfToken: 'late-token' } }
    })

    await expect(syncCsrfToken()).rejects.toThrow(CsrfSessionChangedError)
    expect(getCsrfToken()).toBeNull()
  })

  it('shares one in-flight logout request', async () => {
    vi.mocked(logoutUser).mockResolvedValue(undefined)

    const first = logout()
    const second = logout()

    expect(second).toBe(first)
    await expect(first).resolves.toBeUndefined()
    expect(logoutUser).toHaveBeenCalledOnce()
  })

  it('logs out and clears the CSRF token and session markers', async () => {
    setCsrfToken('csrf-token')
    markSessionEstablished()
    markSessionExpiredNotice()
    vi.mocked(logoutUser).mockResolvedValue(undefined)

    await logout()

    expect(logoutUser).toHaveBeenCalledOnce()
    expect(getCsrfToken()).toBeNull()
    expect(hasEstablishedSession()).toBe(false)
    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('treats logout AUTH_REQUIRED as a completed logout', async () => {
    setCsrfToken('csrf-token')
    markSessionEstablished()
    markSessionExpiredNotice()
    vi.mocked(logoutUser).mockRejectedValue({
      isAxiosError: true,
      message: 'Authentication required',
      response: {
        data: {
          error: {
            code: 'AUTH_REQUIRED',
            message: 'Authentication required',
          },
        },
        status: 401,
      },
    })

    await expect(logout()).resolves.toBeUndefined()
    expect(getCsrfToken()).toBeNull()
    expect(hasEstablishedSession()).toBe(false)
    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('preserves the token and markers when logout fails with a network error', async () => {
    setCsrfToken('csrf-token')
    markSessionEstablished()
    markSessionExpiredNotice()
    vi.mocked(logoutUser).mockRejectedValue(new Error('Network unavailable'))

    await expect(logout()).rejects.toThrow('Network unavailable')
    expect(getCsrfToken()).toBe('csrf-token')
    expect(hasEstablishedSession()).toBe(true)
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('preserves the token and markers when logout returns a server error', async () => {
    setCsrfToken('csrf-token')
    markSessionEstablished()
    markSessionExpiredNotice()
    vi.mocked(logoutUser).mockRejectedValue({
      isAxiosError: true,
      message: 'Server error',
      response: {
        data: {
          error: { code: 'INTERNAL_ERROR', message: 'Server error' },
        },
        status: 500,
      },
    })

    await expect(logout()).rejects.toBeDefined()
    expect(getCsrfToken()).toBe('csrf-token')
    expect(hasEstablishedSession()).toBe(true)
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('preserves the token when logout returns INVALID_CREDENTIALS', async () => {
    setCsrfToken('csrf-token')
    vi.mocked(logoutUser).mockRejectedValue({
      isAxiosError: true,
      message: 'Invalid credentials',
      response: {
        data: {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid credentials',
          },
        },
        status: 401,
      },
    })

    await expect(logout()).rejects.toBeDefined()
    expect(getCsrfToken()).toBe('csrf-token')
  })
})
