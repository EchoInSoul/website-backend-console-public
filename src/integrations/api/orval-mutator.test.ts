import { describe, expect, it } from 'vitest'

import { getHealth } from './generated/health/health'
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
})
