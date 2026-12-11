import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearCsrfToken, getCsrfToken, setCsrfToken } from '../auth/csrf-token'
import { axiosInstance } from './axios-instance'
import type {
  AxiosAdapter,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'

const originalAdapter = axiosInstance.defaults.adapter

function okResponse(config: InternalAxiosRequestConfig, data: unknown = null) {
  return {
    config,
    data,
    headers: {},
    status: 200,
    statusText: 'OK',
  } satisfies AxiosResponse
}

function forbiddenCsrfResponse(config: InternalAxiosRequestConfig) {
  return {
    config,
    data: { error: { code: 'CSRF_TOKEN_INVALID' } },
    headers: {},
    status: 403,
    statusText: 'Forbidden',
  } satisfies AxiosResponse
}

describe('CSRF request interceptor', () => {
  beforeEach(() => {
    clearCsrfToken()
  })

  afterEach(() => {
    clearCsrfToken()
    axiosInstance.defaults.adapter = originalAdapter
  })

  it('attaches the token to unsafe methods', async () => {
    setCsrfToken('csrf-token')
    let seenToken: string | null = null

    await axiosInstance.post('/api/v1/user/me/password', undefined, {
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

  it('does not attach the token to login or register', async () => {
    setCsrfToken('csrf-token')
    const seenTokens: Array<string | null> = []

    for (const url of [
      '/api/v1/user/auth/login',
      '/api/v1/user/auth/register',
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

    expect(seenTokens).toEqual([null, null])
  })

  it('refreshes the token and retries a CSRF failure once', async () => {
    setCsrfToken('stale-token')
    let protectedRequests = 0

    const adapter: AxiosAdapter = async (config) => {
      if (config.url === '/api/v1/user/auth/csrf') {
        return okResponse(config, { data: { csrfToken: 'fresh-token' } })
      }

      if (config.url === '/api/v1/user/me/password') {
        protectedRequests += 1

        if (protectedRequests === 1) {
          throw new AxiosError(
            'CSRF token is invalid',
            'ERR_BAD_REQUEST',
            config,
            undefined,
            forbiddenCsrfResponse(config),
          )
        }

        expect(config.headers.get('X-CSRF-Token')).toBe('fresh-token')
        return okResponse(config)
      }

      throw new Error(`Unexpected request: ${config.url}`)
    }

    axiosInstance.defaults.adapter = adapter

    await expect(
      axiosInstance.post('/api/v1/user/me/password'),
    ).resolves.toBeDefined()

    expect(protectedRequests).toBe(2)
    expect(getCsrfToken()).toBe('fresh-token')
  })

  it('clears the token on a 401 response', async () => {
    setCsrfToken('stale-token')

    const adapter: AxiosAdapter = async (config) => {
      const response = {
        config,
        data: { error: { code: 'AUTH_REQUIRED' } },
        headers: {},
        status: 401,
        statusText: 'Unauthorized',
      } satisfies AxiosResponse

      throw new AxiosError(
        'Authentication required',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        response,
      )
    }

    await expect(
      axiosInstance.post('/api/v1/user/me/password', undefined, { adapter }),
    ).rejects.toBeInstanceOf(AxiosError)

    expect(getCsrfToken()).toBeNull()
  })
})
