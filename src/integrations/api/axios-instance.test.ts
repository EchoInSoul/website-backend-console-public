import { describe, expect, it } from 'vitest'

import { axiosInstance, resolveBaseUrl } from './axios-instance'

describe('resolveBaseUrl', () => {
  it('returns an empty string when the value is unset or blank', () => {
    expect(resolveBaseUrl(undefined)).toBe('')
    expect(resolveBaseUrl('   ')).toBe('')
  })

  it('keeps a root-relative path and strips trailing slashes', () => {
    expect(resolveBaseUrl('/api/')).toBe('/api')
  })

  it('keeps an absolute URL and strips trailing slashes', () => {
    expect(resolveBaseUrl('http://localhost:3001/')).toBe(
      'http://localhost:3001',
    )
  })

  it('rejects a value that is neither absolute nor root-relative', () => {
    expect(() => resolveBaseUrl('not a valid url')).toThrow(
      'VITE_API_BASE_URL must be an absolute URL or a root-relative path.',
    )
    expect(() => resolveBaseUrl('//evil.example')).toThrow(
      'VITE_API_BASE_URL must be an absolute URL or a root-relative path.',
    )
  })
})

describe('axiosInstance', () => {
  it('uses the expected transport defaults', async () => {
    expect(axiosInstance.defaults.timeout).toBe(30_000)
    expect(axiosInstance.defaults.withCredentials).toBe(true)

    let acceptHeader: string | undefined

    await axiosInstance.get('/__test__', {
      adapter: async (config) => {
        acceptHeader = config.headers.get('Accept')?.toString()
        return {
          data: null,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }
      },
    })

    expect(acceptHeader).toBe('application/json')
  })
})
