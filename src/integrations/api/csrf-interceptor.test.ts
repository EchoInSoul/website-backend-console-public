import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  subscribeToAuthInvalidation,
  subscribeToCsrfTokenCleared,
  subscribeToRoleForbidden,
} from '../auth/auth-events'
import {
  clearCsrfToken,
  getCsrfToken,
  getSessionGeneration,
  setCsrfToken,
} from '../auth/csrf-token'
import { axiosInstance } from './axios-instance'
import type {
  AxiosAdapter,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'

const CSRF_URL = '/api/v1/user/auth/csrf'
const PASSWORD_URL = '/api/v1/user/me/password'
const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

function okResponse(config: InternalAxiosRequestConfig, data: unknown = null) {
  return {
    config,
    data,
    headers: {},
    status: 200,
    statusText: 'OK',
  } satisfies AxiosResponse
}

function apiError(
  config: InternalAxiosRequestConfig,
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

function forbiddenCsrfError(config: InternalAxiosRequestConfig) {
  return apiError(config, 403, 'CSRF_TOKEN_INVALID')
}

describe('CSRF request interceptor', () => {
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

  it('attaches the token to unsafe methods', async () => {
    setCsrfToken('csrf-token')
    let seenToken: string | null = null

    await axiosInstance.post(PASSWORD_URL, undefined, {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBe('csrf-token')
  })

  it('does not attach the token to safe methods', async () => {
    setCsrfToken('csrf-token')
    let seenToken: string | null = null

    await axiosInstance.get('/api/v1/user/me', {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it('attaches the token to trusted storage GET and HEAD requests', async () => {
    setCsrfToken('csrf-token')
    const seenTokens: Array<string | null> = []
    const capture = async (config: InternalAxiosRequestConfig) => {
      seenTokens.push(config.headers.get('X-CSRF-Token')?.toString() ?? null)
      return okResponse(config)
    }

    await axiosInstance.get('/storage/uploads/a.webp', { adapter: capture })
    await axiosInstance.head('/storage/uploads/a.webp', { adapter: capture })

    expect(seenTokens).toEqual(['csrf-token', 'csrf-token'])
  })

  it('does not attach a storage token when none is stored', async () => {
    let seenToken: string | null = null

    await axiosInstance.get('/storage/uploads/a.webp', {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it.each([
    ['an absolute URL', 'https://evil.example/storage/a.webp'],
    ['a protocol-relative URL', '//evil.example/storage/a.webp'],
    ['a lookalike path', '/storage-evil/a.webp'],
    ['a path outside storage', '/api/storage/a.webp'],
    ['a non-root-relative URL', 'storage/a.webp'],
  ])('does not attach the token to %s', async (_label, url) => {
    setCsrfToken('csrf-token')
    let seenToken: string | null = null

    await axiosInstance.get(url, {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it('does not trust a request-level baseURL override for storage', async () => {
    setCsrfToken('csrf-token')
    axiosInstance.defaults.baseURL = 'https://api.example.com'
    let seenToken: string | null = null

    await axiosInstance.get('/storage/a.webp', {
      baseURL: 'https://evil.example',
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it('refreshes and retries a storage CSRF failure once', async () => {
    setCsrfToken('stale-token')
    let storageRequests = 0

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      storageRequests += 1

      if (storageRequests === 1) {
        throw forbiddenCsrfError(config)
      }

      expect(config.headers.get('X-CSRF-Token')).toBe('fresh-token')
      return okResponse(config)
    }

    await expect(axiosInstance.get('/storage/a.webp')).resolves.toBeDefined()
    expect(storageRequests).toBe(2)
    expect(getCsrfToken()).toBe('fresh-token')
  })

  it('does not retry storage ROLE_FORBIDDEN responses', async () => {
    setCsrfToken('csrf-token')
    let refreshRequests = 0

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      throw apiError(config, 403, 'ROLE_FORBIDDEN')
    }

    await expect(
      axiosInstance.get('/storage/private.webp'),
    ).rejects.toMatchObject({ response: { status: 403 } })
    expect(refreshRequests).toBe(0)
  })

  it('clears the token on a storage AUTH_REQUIRED response', async () => {
    setCsrfToken('stale-token')
    const generation = getSessionGeneration()
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    try {
      await expect(
        axiosInstance.get('/storage/private.webp', {
          adapter: async (config) => {
            throw apiError(config, 401, 'AUTH_REQUIRED')
          },
        }),
      ).rejects.toBeInstanceOf(AxiosError)
    } finally {
      unsubscribe()
    }

    expect(getCsrfToken()).toBeNull()
    expect(getSessionGeneration()).toBeGreaterThan(generation)
    expect(listener).toHaveBeenCalledOnce()
  })

  it('does not attach the token to login or register', async () => {
    setCsrfToken('csrf-token')
    const seenTokens: Array<string | null> = []

    for (const url of [
      '/api/v1/user/auth/login',
      '/api/v1/user/auth/register',
      '/api/v1/admin/auth/login',
    ]) {
      await axiosInstance.post(url, undefined, {
        adapter: async (config) => {
          seenTokens.push(
            config.headers.get('X-CSRF-Token')?.toString() ?? null,
          )
          return okResponse(config)
        },
      })
    }

    expect(seenTokens).toEqual([null, null, null])
  })

  it('emits role-forbidden for admin-protected APIs outside /admin paths', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToRoleForbidden(listener)

    try {
      axiosInstance.defaults.adapter = async (config) => {
        throw apiError(config, 403, 'ROLE_FORBIDDEN')
      }

      await expect(axiosInstance.get('/api/v1/media')).rejects.toBeInstanceOf(
        AxiosError,
      )

      expect(listener).toHaveBeenCalledTimes(1)
    } finally {
      unsubscribe()
    }
  })

  it('does not emit role-forbidden for admin login failures', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToRoleForbidden(listener)

    try {
      axiosInstance.defaults.adapter = async (config) => {
        throw apiError(config, 403, 'ROLE_FORBIDDEN')
      }

      await expect(
        axiosInstance.post('/api/v1/admin/auth/login', undefined),
      ).rejects.toBeInstanceOf(AxiosError)
      await expect(
        axiosInstance.post('/api/v1/admin/auth/login/?source=test', undefined),
      ).rejects.toBeInstanceOf(AxiosError)

      expect(listener).not.toHaveBeenCalled()
    } finally {
      unsubscribe()
    }
  })

  it('does not emit role-forbidden for admin login under a prefixed base URL', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToRoleForbidden(listener)

    try {
      axiosInstance.defaults.baseURL = 'https://api.example.com/api'
      axiosInstance.defaults.adapter = async (config) => {
        throw apiError(config, 403, 'ROLE_FORBIDDEN')
      }

      await expect(
        axiosInstance.post('/api/v1/admin/auth/login', undefined),
      ).rejects.toBeInstanceOf(AxiosError)

      expect(listener).not.toHaveBeenCalled()
    } finally {
      unsubscribe()
    }
  })

  it('does not emit role-forbidden for CSRF or AUTH_REQUIRED errors', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToRoleForbidden(listener)

    try {
      axiosInstance.defaults.adapter = async (config) => {
        if (config.url === CSRF_URL) {
          return okResponse(config, { data: { csrfToken: 'fresh-token' } })
        }

        if (config.url === '/api/v1/media') {
          throw apiError(config, 403, 'CSRF_TOKEN_INVALID')
        }

        throw apiError(config, 401, 'AUTH_REQUIRED')
      }

      await expect(axiosInstance.get('/api/v1/media')).rejects.toBeInstanceOf(
        AxiosError,
      )
      await expect(axiosInstance.get('/api/v1/user/me')).rejects.toBeInstanceOf(
        AxiosError,
      )

      expect(listener).not.toHaveBeenCalled()
    } finally {
      unsubscribe()
    }
  })

  it('does not emit role-forbidden when the status is not 403', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToRoleForbidden(listener)

    try {
      axiosInstance.defaults.adapter = async (config) => {
        throw apiError(config, 401, 'ROLE_FORBIDDEN')
      }

      await expect(axiosInstance.get('/api/v1/media')).rejects.toBeInstanceOf(
        AxiosError,
      )
      expect(listener).not.toHaveBeenCalled()
    } finally {
      unsubscribe()
    }
  })

  it('attaches the token to a configured absolute API base URL', async () => {
    setCsrfToken('csrf-token')
    axiosInstance.defaults.baseURL = 'https://api.example.com/api'
    let seenToken: string | null = null

    await axiosInstance.post('/v1/users', undefined, {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBe('csrf-token')
  })

  it.each([
    ['an absolute request URL', 'https://evil.example/api/v1/users'],
    ['a protocol-relative request URL', '//evil.example/api/v1/users'],
    ['a path outside the API prefix', '/other/users'],
    ['a sibling path with the same string prefix', '/api-evil/users'],
    ['a path that leaves the API prefix after normalization', '/api/../other'],
  ])('does not attach the token to %s', async (_label, url) => {
    setCsrfToken('csrf-token')
    let seenToken: string | null = null

    await axiosInstance.post(url, undefined, {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it('does not trust a request-level baseURL override', async () => {
    setCsrfToken('csrf-token')
    axiosInstance.defaults.baseURL = 'https://api.example.com/api'
    let seenToken: string | null = null

    await axiosInstance.post('/v1/users', undefined, {
      baseURL: 'https://evil.example/api',
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it('enforces the configured API path boundary after normalization', async () => {
    setCsrfToken('csrf-token')
    axiosInstance.defaults.baseURL = 'https://api.example.com/api'
    let seenToken: string | null = null

    await axiosInstance.post('/../api-evil', undefined, {
      adapter: async (config) => {
        seenToken = config.headers.get('X-CSRF-Token')?.toString() ?? null
        return okResponse(config)
      },
    })

    expect(seenToken).toBeNull()
  })

  it('clears the token only for AUTH_REQUIRED 401 responses', async () => {
    setCsrfToken('stale-token')
    const generation = getSessionGeneration()
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    await expect(
      axiosInstance.post(PASSWORD_URL, undefined, {
        adapter: async (config) => {
          throw apiError(config, 401, 'AUTH_REQUIRED')
        },
      }),
    ).rejects.toBeInstanceOf(AxiosError)

    unsubscribe()
    expect(getCsrfToken()).toBeNull()
    expect(getSessionGeneration()).toBeGreaterThan(generation)
    expect(listener).toHaveBeenCalledOnce()
  })

  it('keeps the token for INVALID_CREDENTIALS 401 responses', async () => {
    setCsrfToken('existing-token')
    const generation = getSessionGeneration()
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    await expect(
      axiosInstance.post('/api/v1/user/auth/login', undefined, {
        adapter: async (config) => {
          throw apiError(config, 401, 'INVALID_CREDENTIALS')
        },
      }),
    ).rejects.toBeInstanceOf(AxiosError)

    unsubscribe()
    expect(getCsrfToken()).toBe('existing-token')
    expect(getSessionGeneration()).toBe(generation)
    expect(listener).not.toHaveBeenCalled()
  })

  it('refreshes the token and retries a CSRF failure once', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0

    const adapter: AxiosAdapter = async (config) => {
      if (config.url === CSRF_URL) {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      if (config.url === PASSWORD_URL) {
        protectedRequests += 1

        if (protectedRequests === 1) {
          throw forbiddenCsrfError(config)
        }

        expect(config.headers.get('X-CSRF-Token')).toBe('fresh-token')
        return okResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    axiosInstance.defaults.adapter = adapter

    await expect(axiosInstance.post(PASSWORD_URL)).resolves.toBeDefined()
    expect(protectedRequests).toBe(2)
    expect(getCsrfToken()).toBe('fresh-token')
  })

  it('propagates a refresh 401 instead of the original 403', async () => {
    setCsrfToken('stale-token')

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        throw apiError(config, 401, 'AUTH_REQUIRED')
      }

      throw forbiddenCsrfError(config)
    }

    await expect(axiosInstance.post(PASSWORD_URL)).rejects.toMatchObject({
      response: { status: 401 },
    })
    expect(getCsrfToken()).toBeNull()
  })

  it('propagates a refresh 500 and clears the stale token', async () => {
    setCsrfToken('stale-token')
    const listener = vi.fn()
    const unsubscribe = subscribeToCsrfTokenCleared(listener)

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        throw apiError(config, 500, 'INTERNAL_ERROR')
      }

      throw forbiddenCsrfError(config)
    }

    try {
      await expect(axiosInstance.post(PASSWORD_URL)).rejects.toMatchObject({
        response: { status: 500 },
      })
      expect(getCsrfToken()).toBeNull()
      expect(listener).toHaveBeenCalledOnce()
    } finally {
      unsubscribe()
    }
  })

  it('propagates a retry error instead of the original CSRF error', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1

      if (protectedRequests === 1) {
        throw forbiddenCsrfError(config)
      }

      throw apiError(config, 500, 'INTERNAL_ERROR')
    }

    await expect(axiosInstance.post(PASSWORD_URL)).rejects.toMatchObject({
      response: { status: 500 },
    })
    expect(protectedRequests).toBe(2)
    expect(getCsrfToken()).toBe('fresh-token')
  })

  it('does not retry more than once when the retry still fails with CSRF', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0
    let refreshRequests = 0

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1
      throw forbiddenCsrfError(config)
    }

    await expect(axiosInstance.post(PASSWORD_URL)).rejects.toMatchObject({
      response: { status: 403 },
    })
    expect(protectedRequests).toBe(2)
    expect(refreshRequests).toBe(1)
  })

  it('shares one refresh between concurrent CSRF failures', async () => {
    setCsrfToken('stale-token')
    let refreshRequests = 0
    let protectedRequests = 0
    const retriedTokens: string[] = []
    let releaseRefresh!: () => void
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve
    })

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1
        await refreshGate
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1
      const token = config.headers.get('X-CSRF-Token')?.toString() ?? null

      if (token !== 'fresh-token') {
        throw forbiddenCsrfError(config)
      }

      retriedTokens.push(token)
      return okResponse(config)
    }

    const firstRequest = axiosInstance.post(PASSWORD_URL)
    const secondRequest = axiosInstance.post(PASSWORD_URL)

    await vi.waitFor(() => expect(refreshRequests).toBe(1))
    releaseRefresh()

    await expect(
      Promise.all([firstRequest, secondRequest]),
    ).resolves.toBeDefined()
    expect(refreshRequests).toBe(1)
    expect(protectedRequests).toBe(4)
    expect(retriedTokens).toEqual(['fresh-token', 'fresh-token'])
  })

  it('shares a refresh failure between concurrent CSRF failures', async () => {
    setCsrfToken('stale-token')
    let refreshRequests = 0
    let releaseRefresh!: () => void
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve
    })

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1
        await refreshGate
        throw apiError(config, 401, 'AUTH_REQUIRED')
      }

      throw forbiddenCsrfError(config)
    }

    const firstRequest = axiosInstance.post(PASSWORD_URL)
    const secondRequest = axiosInstance.post(PASSWORD_URL)

    await vi.waitFor(() => expect(refreshRequests).toBe(1))
    releaseRefresh()

    const results = await Promise.allSettled([firstRequest, secondRequest])

    expect(
      results.every(
        (result) =>
          result.status === 'rejected' &&
          result.reason instanceof AxiosError &&
          result.reason.response?.status === 401,
      ),
    ).toBe(true)
    expect(refreshRequests).toBe(1)
    expect(getCsrfToken()).toBeNull()
  })

  it('does not write a refresh result after the session changes', async () => {
    setCsrfToken('stale-token')
    let refreshRequests = 0
    let resolveRefresh!: (token: string) => void

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1

        return new Promise<AxiosResponse>((resolve) => {
          resolveRefresh = (token) => {
            resolve(okResponse(config, { data: { csrfToken: token } }))
          }
        })
      }

      throw forbiddenCsrfError(config)
    }

    const request = axiosInstance.post(PASSWORD_URL)

    await vi.waitFor(() => expect(refreshRequests).toBe(1))
    clearCsrfToken()
    resolveRefresh('late-token')

    await expect(request).rejects.toThrow('Session changed')
    expect(getCsrfToken()).toBeNull()
  })

  it('keeps a newer refresh when an older refresh finishes late', async () => {
    setCsrfToken('stale-token')
    let refreshRequests = 0
    let protectedRequests = 0
    const refreshResolvers: Array<(token: string) => void> = []

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1

        return new Promise<AxiosResponse>((resolve) => {
          refreshResolvers.push((token) => {
            resolve(okResponse(config, { data: { csrfToken: token } }))
          })
        })
      }

      protectedRequests += 1
      const token = config.headers.get('X-CSRF-Token')?.toString() ?? null

      if (token === 'new-token') {
        return okResponse(config)
      }

      throw forbiddenCsrfError(config)
    }

    const firstRequest = axiosInstance.post(PASSWORD_URL)

    await vi.waitFor(() => expect(refreshRequests).toBe(1))
    clearCsrfToken()

    const secondRequest = axiosInstance.post(PASSWORD_URL)

    await vi.waitFor(() => expect(refreshRequests).toBe(2))
    refreshResolvers[0]('late-token')

    await expect(firstRequest).rejects.toThrow('Session changed')
    expect(getCsrfToken()).toBeNull()

    refreshResolvers[1]('new-token')

    await expect(secondRequest).resolves.toBeDefined()
    expect(refreshRequests).toBe(2)
    expect(protectedRequests).toBe(3)
    expect(getCsrfToken()).toBe('new-token')
  })

  it('retries JSON request bodies', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1

      if (protectedRequests === 1) {
        throw forbiddenCsrfError(config)
      }

      expect(config.data).toBe(JSON.stringify({ currentPassword: 'old' }))
      return okResponse(config)
    }

    await expect(
      axiosInstance.post(PASSWORD_URL, { currentPassword: 'old' }),
    ).resolves.toBeDefined()
    expect(protectedRequests).toBe(2)
  })

  it('retries FormData request bodies', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0
    const body = new FormData()
    body.append('title', 'avatar')

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1

      if (protectedRequests === 1) {
        throw forbiddenCsrfError(config)
      }

      expect(config.data).toBe(body)
      return okResponse(config)
    }

    await expect(
      axiosInstance.post('/api/v1/media/upload', body),
    ).resolves.toBeDefined()
    expect(protectedRequests).toBe(2)
  })

  it('retries Blob and File request bodies', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0
    const blob = new Blob(['content'], { type: 'text/plain' })
    const file = new File(['content'], 'file.txt', { type: 'text/plain' })

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1

      if (protectedRequests % 2 === 1) {
        throw forbiddenCsrfError(config)
      }

      if (protectedRequests === 2) {
        expect(config.data).toBe(blob)
      } else {
        expect(config.data).toBe(file)
      }

      return okResponse(config)
    }

    await expect(
      axiosInstance.post('/api/v1/media/upload', blob),
    ).resolves.toBeDefined()
    await expect(
      axiosInstance.post('/api/v1/media/upload', file),
    ).resolves.toBeDefined()
    expect(protectedRequests).toBe(4)
  })

  it('does not retry non-replayable stream bodies', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0
    let refreshRequests = 0
    const stream = { pipe: () => undefined }

    axiosInstance.defaults.adapter = async (config) => {
      if (config.url === CSRF_URL) {
        refreshRequests += 1
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      protectedRequests += 1
      throw forbiddenCsrfError(config)
    }

    await expect(
      axiosInstance.post('/api/v1/media/upload', stream),
    ).rejects.toMatchObject({ response: { status: 403 } })
    expect(protectedRequests).toBe(1)
    expect(refreshRequests).toBe(0)
  })
})
