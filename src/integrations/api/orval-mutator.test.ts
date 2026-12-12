import { describe, expect, it } from 'vitest'

import { getHealth } from './generated/health/health'
import { getStorageObject, headStorageObject } from './generated/media/media'
import type { HealthResponse } from './generated/model'

describe('customInstance', () => {
  it('forwards the AbortSignal from the generated client to Axios', async () => {
    const controller = new AbortController()
    let requestSignal: unknown

    await getHealth({
      signal: controller.signal,
      adapter: async (config) => {
        requestSignal = config.signal
        return {
          data: null,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }
      },
    })

    expect(requestSignal).toBe(controller.signal)
  })

  it('returns response data rather than the Axios response object', async () => {
    const payload: HealthResponse = {
      data: {
        status: 'ok',
        service: 'api',
        uptime: 1,
        timestamp: 1,
        database: { status: 'up' },
      },
    }

    const result = await getHealth({
      adapter: async (config) => ({
        data: payload,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }),
    })

    expect(result).toBe(payload)
  })

  it('requests storage objects as blobs', async () => {
    const blob = new Blob(['payload'], { type: 'image/png' })
    let responseType: unknown

    const result = await getStorageObject('uploads/2026/12/file.png', {
      adapter: async (config) => {
        responseType = config.responseType
        return {
          data: blob,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }
      },
    })

    expect(responseType).toBe('blob')
    expect(result).toBe(blob)
  })

  it('sends HEAD storage requests without a response body', async () => {
    let method: string | undefined

    await headStorageObject('uploads/2026/12/file.png', {
      adapter: async (config) => {
        method = config.method
        return {
          data: null,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }
      },
    })

    expect(method?.toUpperCase()).toBe('HEAD')
  })
})
