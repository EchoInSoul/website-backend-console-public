import { CancelledError, QueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  clearConsoleAccessDeniedNotice,
  clearSessionEstablished,
  clearSessionExpiredNotice,
  hasConsoleAccessDeniedNotice,
  hasSessionExpiredNotice,
  markSessionEstablished,
} from '#/integrations/auth/session-notice'
import {
  getAdminSessionStatus,
  getSessionStatus,
  requireAdminRoute,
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

const adminUser: AuthUser = { ...user, role: 'admin' }

const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function userResponse(
  config: Parameters<AxiosAdapter>[0],
  currentUser: AuthUser = user,
) {
  return {
    config,
    data: { data: { user: currentUser } },
    headers: {},
    status: 200,
    statusText: 'OK',
  } satisfies AxiosResponse
}

function csrfResponse(config: Parameters<AxiosAdapter>[0]) {
  return {
    config,
    data: { data: { csrfToken: 'guard-token' } },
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

describe('root auth guard', () => {
  beforeEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    clearConsoleAccessDeniedNotice()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    clearConsoleAccessDeniedNotice()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('redirects to login when /user/me returns 500', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
    }

    await expect(
      requireAuthenticatedRoute(createQueryClient()),
    ).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('does not treat a non-AUTH_REQUIRED 401 as a confirmed logout', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 401, 'SESSION_REVOKED')
    }

    await expect(
      requireAuthenticatedRoute(createQueryClient()),
    ).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('redirects to login for AUTH_REQUIRED', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(
      requireAuthenticatedRoute(createQueryClient()),
    ).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(getCsrfToken()).toBeNull()
    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('flags an expired notice when a previously established session is gone', async () => {
    markSessionEstablished()

    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(
      requireAuthenticatedRoute(createQueryClient()),
    ).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('allows an authenticated user and restores CSRF', async () => {
    clearCsrfToken()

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
      requireAuthenticatedRoute(createQueryClient()),
    ).resolves.toBeUndefined()
    expect(getCsrfToken()).toBe('guard-token')
  })

  it('reports verification-failed when CSRF sync fails', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config)
      }

      throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
    }

    await expect(getSessionStatus(createQueryClient())).resolves.toBe(
      'verification-failed',
    )
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('reports unauthenticated for AUTH_REQUIRED', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 401, 'AUTH_REQUIRED')
    }

    await expect(getSessionStatus(createQueryClient())).resolves.toBe(
      'unauthenticated',
    )
  })

  it('reports verification-failed when /user/me fails', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
    }

    await expect(getSessionStatus(createQueryClient())).resolves.toBe(
      'verification-failed',
    )
  })

  it('redirects to login when CSRF sync fails', async () => {
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config)
      }

      throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
    }

    await expect(
      requireAuthenticatedRoute(createQueryClient()),
    ).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('allows access after the auth endpoint recovers', async () => {
    const queryClient = createQueryClient()
    let recovering = true

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        if (recovering) {
          throw httpError(config, 503, 'SERVICE_UNAVAILABLE')
        }

        return userResponse(config)
      }

      if (config.url === '/api/v1/user/auth/csrf') {
        return csrfResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    await expect(requireAuthenticatedRoute(queryClient)).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })

    recovering = false

    await expect(
      requireAuthenticatedRoute(queryClient),
    ).resolves.toBeUndefined()
  })
})

describe('admin route guard', () => {
  beforeEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    clearConsoleAccessDeniedNotice()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    clearCsrfToken()
    clearSessionEstablished()
    clearSessionExpiredNotice()
    clearConsoleAccessDeniedNotice()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('allows an admin session and synchronizes CSRF', async () => {
    let csrfRequests = 0

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config, adminUser)
      }

      if (config.url === '/api/v1/user/auth/csrf') {
        csrfRequests += 1
        return csrfResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    await expect(getAdminSessionStatus(createQueryClient())).resolves.toBe(
      'admin',
    )
    await expect(
      requireAdminRoute(createQueryClient()),
    ).resolves.toBeUndefined()
    expect(csrfRequests).toBe(2)
    expect(getCsrfToken()).toBe('guard-token')
  })

  it('rejects a regular user without requesting CSRF or clearing the session', async () => {
    let csrfRequests = 0
    markSessionEstablished()
    setCsrfToken('existing-token')

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config, user)
      }

      if (config.url === '/api/v1/user/auth/csrf') {
        csrfRequests += 1
        return csrfResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    await expect(getAdminSessionStatus(createQueryClient())).resolves.toBe(
      'user',
    )
    await expect(requireAdminRoute(createQueryClient())).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(csrfRequests).toBe(0)
    expect(hasConsoleAccessDeniedNotice()).toBe(true)
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(getCsrfToken()).toBe('existing-token')
  })

  it('reports verification-failed when the authenticated user has an unknown role', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config, {
          ...user,
          role: 'owner',
        } as unknown as AuthUser)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    await expect(getAdminSessionStatus(createQueryClient())).resolves.toBe(
      'verification-failed',
    )
    await expect(requireAdminRoute(createQueryClient())).rejects.toMatchObject({
      options: { to: '/login', replace: true },
    })
    expect(hasConsoleAccessDeniedNotice()).toBe(false)
  })

  it('reports verification-failed when admin CSRF synchronization fails', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config, adminUser)
      }

      throw httpError(config, 500, 'INTERNAL_SERVER_ERROR')
    }

    await expect(getAdminSessionStatus(createQueryClient())).resolves.toBe(
      'verification-failed',
    )
  })

  it('rethrows a cancelled current-user query instead of redirecting', async () => {
    axiosInstance.defaults.adapter = async () => {
      throw new CancelledError()
    }

    await expect(requireAdminRoute(createQueryClient())).rejects.toBeInstanceOf(
      CancelledError,
    )
  })

  it('rethrows a cancelled CSRF query instead of redirecting', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === '/api/v1/user/me') {
        return userResponse(config, adminUser)
      }

      throw new CancelledError()
    }

    await expect(requireAdminRoute(createQueryClient())).rejects.toBeInstanceOf(
      CancelledError,
    )
  })
})
