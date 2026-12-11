import { describe, expect, it } from 'vitest'

import { normalizeApiError } from './api-error'

describe('normalizeApiError', () => {
  it('extracts the backend error envelope', () => {
    const error = {
      isAxiosError: true,
      message: 'Request failed',
      response: {
        status: 403,
        data: {
          error: {
            code: 'CSRF_TOKEN_INVALID',
            message: 'CSRF token is invalid',
            details: [{ field: 'x-csrf-token', message: 'invalid' }],
          },
        },
      },
    }

    expect(normalizeApiError(error)).toMatchObject({
      status: 403,
      code: 'CSRF_TOKEN_INVALID',
      message: 'CSRF token is invalid',
      details: [{ field: 'x-csrf-token', message: 'invalid' }],
    })
  })

  it('supports an unwrapped error body', () => {
    const error = {
      isAxiosError: true,
      message: 'Request failed',
      response: {
        status: 409,
        data: {
          code: 'EMAIL_TAKEN',
          message: 'Email is already registered',
        },
      },
    }

    expect(normalizeApiError(error)).toMatchObject({
      status: 409,
      code: 'EMAIL_TAKEN',
      message: 'Email is already registered',
    })
  })

  it('normalizes a plain Error', () => {
    const error = new Error('network down')

    expect(normalizeApiError(error)).toMatchObject({
      message: 'network down',
      cause: error,
    })
  })

  it('normalizes an Axios network error without a response', () => {
    const error = {
      isAxiosError: true,
      message: 'Network Error',
    }
    const result = normalizeApiError(error)

    expect(result.status).toBeUndefined()
    expect(result.message).toBe('Network Error')
    expect(result.cause).toBe(error)
  })

  it('normalizes an unknown value', () => {
    expect(normalizeApiError('unexpected')).toMatchObject({
      message: 'Unknown API error',
      cause: 'unexpected',
    })
  })
})
