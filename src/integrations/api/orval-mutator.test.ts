import { describe, expect, it } from 'vitest'

import { getApiV1Health } from './generated/health/health'
import type { GetApiV1Health200 } from './generated/model'

describe('customInstance', () => {
  it('forwards the AbortSignal from the generated client to Axios', async () => {
    const controller = new AbortController()
    let requestSignal: unknown

    await getApiV1Health({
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
    const payload: GetApiV1Health200 = {
      data: {
        status: 'ok',
        service: 'api',
        uptime: 1,
        timestamp: 1,
        database: { status: 'up' },
      },
    }

    const result = await getApiV1Health({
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
