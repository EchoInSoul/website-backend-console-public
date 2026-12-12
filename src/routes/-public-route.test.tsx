import { QueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  clearSessionEstablished,
  clearSessionExpiredNotice,
  hasSessionExpiredNotice,
  markSessionEstablished,
} from '#/integrations/auth/session-notice'
import { Route } from './_public/route'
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

const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

const beforeLoad = Route.options.beforeLoad

if (!beforeLoad) {
  throw new Error('Public route is missing beforeLoad.')
}

type BeforeLoadArgs = Parameters<typeof beforeLoad>[0]

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function createBeforeLoadArgs(queryClient: QueryClient): BeforeLoadArgs {
  return {
    context: { queryClient },
  } as unknown as BeforeLoadArgs
}

function userResponse(config: Parameters<AxiosAdapter>[0]) {
  return {
    config,
    data: { data: { user } },
    headers: {},
    status: 200,
    statusText: 'OK',
  } satisfies AxiosResponse
}

function csrfResponse(config: Parameters<AxiosAdapter>[0]) {
  return {
    config,
    data: { data: { csrfToken: 'public-route-token' } },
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

describe('public route beforeLoad', () => {
  beforeEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('redirects a fully authenticated session to the root route', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config)
      }

      if (config.url === '/api/v1/user/auth/csrf') {
        return csrfResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    await expect(
      beforeLoad(createBeforeLoadArgs(createQueryClient())),
    ).rejects.toMatchObject({
      options: { to: '/', replace: true },
    })
  })

  it('allows the login page for an unauthenticated visitor', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(
      beforeLoad(createBeforeLoadArgs(createQueryClient())),
    ).resolves.toEqual({
      sessionCheckFailed: false,
    })
    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('flags an expired notice for a previously established session', async () => {
    markSessionEstablished()

    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(
      beforeLoad(createBeforeLoadArgs(createQueryClient())),
    ).resolves.toEqual({
      sessionCheckFailed: false,
    })
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('allows the login page and flags verification failure', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config)
      }

      throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
    }

    await expect(
      beforeLoad(createBeforeLoadArgs(createQueryClient())),
    ).resolves.toEqual({
      sessionCheckFailed: true,
    })
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(getCsrfToken()).toBe('existing-token')
  })
})
