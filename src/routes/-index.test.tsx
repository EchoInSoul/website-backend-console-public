import { QueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { clearCsrfToken, getCsrfToken } from '#/integrations/auth/csrf-token'
import {
  csrfSyncQueryOptions,
  currentUserQueryOptions,
  requireAuthenticatedRoute,
} from '#/features/auth'
import type { AuthUser } from '#/features/auth'
import type { AxiosAdapter, AxiosResponse } from 'axios'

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

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function csrfError(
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

describe('root auth guard', () => {
  it('redirects unauthenticated users to login', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, null)
    await expect(requireAuthenticatedRoute(queryClient)).rejects.toMatchObject({
      options: { to: '/login' },
    })
  })

  it('allows authenticated users to enter the root route', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
    queryClient.setQueryData(csrfSyncQueryOptions.queryKey, true)
    await expect(
      requireAuthenticatedRoute(queryClient),
    ).resolves.toBeUndefined()
  })

  it('restores the CSRF token after restoring the user', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
    clearCsrfToken()

    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    let requestedUrl: string | undefined

    const adapter: AxiosAdapter = async (config) => {
      requestedUrl = config.url
      return {
        config,
        data: { data: { csrfToken: 'guard-token' } },
        headers: {},
        status: 200,
        statusText: 'OK',
      } satisfies AxiosResponse
    }

    axiosInstance.defaults.adapter = adapter

    try {
      await requireAuthenticatedRoute(queryClient)

      expect(requestedUrl).toBe('/api/v1/user/auth/csrf')
      expect(getCsrfToken()).toBe('guard-token')
      expect(queryClient.getQueryData(csrfSyncQueryOptions.queryKey)).toBe(true)
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })

  it('redirects to login when CSRF restore returns AUTH_REQUIRED', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
    clearCsrfToken()

    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    axiosInstance.defaults.adapter = async (config) => {
      throw csrfError(config, 401, 'AUTH_REQUIRED')
    }

    try {
      await expect(
        requireAuthenticatedRoute(queryClient),
      ).rejects.toMatchObject({
        options: { to: '/login' },
      })
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })

  it('propagates non-401 CSRF restore errors', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
    clearCsrfToken()

    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    axiosInstance.defaults.adapter = async (config) => {
      throw csrfError(config, 500, 'INTERNAL_ERROR')
    }

    try {
      await expect(
        requireAuthenticatedRoute(queryClient),
      ).rejects.toBeInstanceOf(AxiosError)
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })

  it('redirects when restoring the current user returns AUTH_REQUIRED', async () => {
    const queryClient = createQueryClient()
    clearCsrfToken()

    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    axiosInstance.defaults.adapter = async (config) => {
      throw csrfError(config, 401, 'AUTH_REQUIRED')
    }

    try {
      await expect(
        requireAuthenticatedRoute(queryClient),
      ).rejects.toMatchObject({
        options: { to: '/login' },
      })
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })

  it('propagates current-user restore errors that are not AUTH_REQUIRED', async () => {
    const queryClient = createQueryClient()
    clearCsrfToken()

    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    axiosInstance.defaults.adapter = async (config) => {
      throw csrfError(config, 500, 'INTERNAL_ERROR')
    }

    try {
      await expect(
        requireAuthenticatedRoute(queryClient),
      ).rejects.toBeInstanceOf(AxiosError)
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })
})
