import { QueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from './axios-instance'
import {
  fetchHealthResult,
  healthQueryOptions,
  healthRefetchInterval,
} from './health-query'
import type { AxiosAdapter, AxiosResponse } from 'axios'

const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

function okHealthResponse(
  config: Parameters<AxiosAdapter>[0],
  databaseStatus = 'up',
  status = 200,
) {
  return {
    config,
    data: {
      data: {
        status: databaseStatus === 'up' ? 'ok' : 'degraded',
        service: 'backend',
        uptime: 1,
        timestamp: 1,
        database: {
          status: databaseStatus,
          latencyMs: 1,
        },
      },
    },
    headers: {},
    status,
    statusText: 'OK',
  } satisfies AxiosResponse
}

function httpError(
  config: Parameters<AxiosAdapter>[0],
  status: number,
  code = 'DATABASE_UNAVAILABLE',
) {
  return new AxiosError(code, 'ERR_BAD_REQUEST', config, undefined, {
    config,
    data: { error: { code, message: code } },
    headers: {},
    status,
    statusText: String(status),
  } satisfies AxiosResponse)
}

describe('health query', () => {
  beforeEach(() => {
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('returns available for a healthy 200 response', async () => {
    axiosInstance.defaults.adapter = async (config) => okHealthResponse(config)

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({ status: 'available' })
  })

  it('returns http-error for a 503 response', async () => {
    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(config, 503)
    }

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({
      status: 'unavailable',
      reason: 'http-error',
    })
  })

  it('returns network-error when the backend is unreachable', async () => {
    axiosInstance.defaults.adapter = async () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({
      status: 'unavailable',
      reason: 'network-error',
    })
  })

  it('returns timeout for a timed-out request', async () => {
    axiosInstance.defaults.adapter = async () => {
      throw new AxiosError('Timeout', 'ECONNABORTED')
    }

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({
      status: 'unavailable',
      reason: 'timeout',
    })
  })

  it('returns invalid-response for a malformed 200 response', async () => {
    axiosInstance.defaults.adapter = async (config) => ({
      config,
      data: { data: { status: 'ok' } },
      headers: {},
      status: 200,
      statusText: 'OK',
    })

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({
      status: 'unavailable',
      reason: 'invalid-response',
    })
  })

  it('returns a degraded reason for a valid degraded health response', async () => {
    axiosInstance.defaults.adapter = async (config) =>
      okHealthResponse(config, 'down')

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({
      status: 'unavailable',
      reason: 'degraded',
    })
  })

  it('configures Axios to accept only HTTP 200', async () => {
    let validateStatus: ((status: number) => boolean) | null | undefined

    axiosInstance.defaults.adapter = async (config) => {
      validateStatus = config.validateStatus
      return okHealthResponse(config)
    }

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).resolves.toEqual({ status: 'available' })
    expect(validateStatus?.(200)).toBe(true)
    expect(validateStatus?.(201)).toBe(false)
  })

  it('rethrows canceled requests instead of marking the service unavailable', async () => {
    axiosInstance.defaults.adapter = async () => {
      throw new AxiosError('Canceled', 'ERR_CANCELED')
    }

    await expect(
      fetchHealthResult(new AbortController().signal),
    ).rejects.toMatchObject({
      code: 'ERR_CANCELED',
    })
  })

  it('shares a fresh cached health result', async () => {
    let requests = 0
    axiosInstance.defaults.adapter = async (config) => {
      requests += 1
      return okHealthResponse(config)
    }
    const queryClient = new QueryClient()

    await queryClient.query(healthQueryOptions)
    await queryClient.query(healthQueryOptions)

    expect(requests).toBe(1)
  })

  it('polls while unavailable and stops after recovery', () => {
    expect(
      healthRefetchInterval({ status: 'unavailable', reason: 'network-error' }),
    ).toBe(10_000)
    expect(healthRefetchInterval({ status: 'available' })).toBe(false)
    expect(healthRefetchInterval(undefined)).toBe(false)
  })

  it('does not replace a previous available result when a refresh is canceled', async () => {
    let requests = 0
    axiosInstance.defaults.adapter = async (config) => {
      requests += 1

      if (requests === 1) {
        return okHealthResponse(config)
      }

      return new Promise((_resolve, reject) => {
        const signal = config.signal

        if (!signal) {
          reject(new Error('Missing abort signal'))
          return
        }

        if (signal.aborted) {
          reject(new AxiosError('Canceled', 'ERR_CANCELED'))
          return
        }

        signal.addEventListener?.(
          'abort',
          () => {
            reject(new AxiosError('Canceled', 'ERR_CANCELED'))
          },
          { once: true },
        )
      })
    }
    const queryClient = new QueryClient()

    await queryClient.query(healthQueryOptions)

    const refresh = queryClient.query({
      ...healthQueryOptions,
      staleTime: 0,
      queryFn: ({ signal }) => fetchHealthResult(signal),
    })

    await vi.waitFor(() => expect(requests).toBe(2))
    await queryClient.cancelQueries({ queryKey: healthQueryOptions.queryKey })

    await expect(refresh).resolves.toEqual({ status: 'available' })
    expect(queryClient.getQueryData(healthQueryOptions.queryKey)).toEqual({
      status: 'available',
    })
  })
})
