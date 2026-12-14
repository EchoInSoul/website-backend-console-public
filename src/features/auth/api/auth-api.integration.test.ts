import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { subscribeToAuthInvalidation } from '#/integrations/auth/auth-events'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { fetchCurrentUser, loginAdmin, logout } from './auth-api'
import type { AxiosAdapter, AxiosResponse } from 'axios'
import type { AuthUser } from './auth-api'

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

const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

function okResponse(
  config: Parameters<AxiosAdapter>[0],
  body: unknown = null,
): AxiosResponse {
  return {
    config,
    data: body,
    headers: {},
    status: 200,
    statusText: 'OK',
  }
}

function apiError(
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

describe('auth API with the real Axios interceptor', () => {
  beforeEach(() => {
    clearCsrfToken()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    clearCsrfToken()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('stores the login token and sends it on the next unsafe request', async () => {
    let seenToken: string | null = null

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/admin/auth/login') {
        return okResponse(config, { data: { user, csrfToken: 'login-token' } })
      }

      if (config.url === '/api/v1/user/me/password') {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    await loginAdmin({ email: user.email, password: 'password' })
    expect(getCsrfToken()).toBe('login-token')

    await axiosInstance.post('/api/v1/user/me/password', {
      currentPassword: 'old',
    })

    expect(seenToken).toBe('login-token')
  })

  it('clears the token and notifies invalidation on AUTH_REQUIRED', async () => {
    setCsrfToken('existing-token')
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    axiosInstance.defaults.adapter = async (config) => {
      throw apiError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(fetchCurrentUser()).resolves.toBeNull()

    unsubscribe()
    expect(getCsrfToken()).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
  })

  it('keeps the token when login fails with INVALID_CREDENTIALS', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      throw apiError(config, 401, 'INVALID_CREDENTIALS')
    }

    await expect(
      loginAdmin({ email: user.email, password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(AxiosError)
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('clears the token after a successful logout', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => okResponse(config)

    await expect(logout()).resolves.toBeUndefined()
    expect(getCsrfToken()).toBeNull()
  })

  it('treats logout AUTH_REQUIRED as a completed logout', async () => {
    setCsrfToken('existing-token')
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    axiosInstance.defaults.adapter = async (config) => {
      throw apiError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(logout()).resolves.toBeUndefined()

    unsubscribe()
    expect(getCsrfToken()).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
  })

  it('keeps the token when logout fails with a network error', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }

    await expect(logout()).rejects.toBeInstanceOf(AxiosError)
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('keeps the token when logout returns a server error', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      throw apiError(config, 500, 'INTERNAL_ERROR')
    }

    await expect(logout()).rejects.toBeInstanceOf(AxiosError)
    expect(getCsrfToken()).toBe('existing-token')
  })
})
