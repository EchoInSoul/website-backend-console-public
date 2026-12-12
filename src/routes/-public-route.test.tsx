import { QueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { clearCsrfToken } from '#/integrations/auth/csrf-token'
import { currentUserQueryOptions, requireGuestRoute } from '#/features/auth'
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

function authRequiredError(config: Parameters<AxiosAdapter>[0]) {
  return new AxiosError(
    'Authentication required',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    {
      config,
      data: {
        error: { code: 'AUTH_REQUIRED', message: 'Authentication required' },
      },
      headers: {},
      status: 401,
      statusText: 'Unauthorized',
    } satisfies AxiosResponse,
  )
}

describe('public route guard', () => {
  it('allows unauthenticated users to open public pages', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, null)

    await expect(requireGuestRoute(queryClient)).resolves.toBe('allowed')
  })

  it('redirects authenticated users away from login and register', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)

    await expect(requireGuestRoute(queryClient)).rejects.toMatchObject({
      options: { to: '/', replace: true },
    })
  })

  it('allows public pages when restoring the current user returns AUTH_REQUIRED', async () => {
    const queryClient = createQueryClient()
    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    clearCsrfToken()

    axiosInstance.defaults.adapter = async (config) => {
      throw authRequiredError(config)
    }

    try {
      await expect(requireGuestRoute(queryClient)).resolves.toBe('allowed')
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })

  it('reports a network error without blocking public pages', async () => {
    const queryClient = createQueryClient()
    const originalAdapter = axiosInstance.defaults.adapter
    const originalBaseUrl = axiosInstance.defaults.baseURL
    clearCsrfToken()

    axiosInstance.defaults.adapter = async () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }

    try {
      await expect(requireGuestRoute(queryClient)).resolves.toBe(
        'network-error',
      )
    } finally {
      axiosInstance.defaults.adapter = originalAdapter
      axiosInstance.defaults.baseURL = originalBaseUrl
      clearCsrfToken()
    }
  })
})
