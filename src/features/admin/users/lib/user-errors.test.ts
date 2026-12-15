import { describe, expect, it } from 'vitest'
import {
  getUsersErrorMessageKey,
  getValidationErrorFieldKeys,
} from './user-errors'
import type { ApiError } from '#/integrations/api/api-error'

function apiError(overrides: Partial<ApiError>): ApiError {
  return { message: 'error', ...overrides }
}

describe('admin user error mapping', () => {
  it('maps stable business and transport errors', () => {
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'SELF_TARGET_FORBIDDEN', status: 403 }),
      ),
    ).toBe('admin.users.errors.selfTargetForbidden')
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'USER_TARGET_FORBIDDEN', status: 403 }),
      ),
    ).toBe('admin.users.errors.userTargetForbidden')
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'USER_NOT_FOUND', status: 404 }),
      ),
    ).toBe('admin.users.errors.userNotFound')
    expect(
      getUsersErrorMessageKey(apiError({ code: 'EMAIL_TAKEN', status: 409 })),
    ).toBe('admin.users.errors.emailTaken')
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'PAGINATION_OUT_OF_RANGE', status: 400 }),
      ),
    ).toBe('admin.users.errors.paginationOutOfRange')
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'VALIDATION_ERROR', status: 400 }),
      ),
    ).toBe('admin.users.errors.validationFailed')
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'CSRF_TOKEN_INVALID', status: 403 }),
      ),
    ).toBe('admin.users.errors.csrfFailed')
    expect(
      getUsersErrorMessageKey(apiError({ code: 'RATE_LIMITED', status: 429 })),
    ).toBe('admin.users.errors.rateLimited')
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'DATABASE_UNAVAILABLE', status: 503 }),
      ),
    ).toBe('admin.users.errors.serviceUnavailable')
    expect(
      getUsersErrorMessageKey(apiError({ code: 'UNKNOWN', status: 503 })),
    ).toBe('admin.users.errors.serviceUnavailable')
    expect(
      getUsersErrorMessageKey(apiError({ code: 'UNKNOWN', status: 500 })),
    ).toBe('admin.users.errors.requestFailed')
  })

  it('delegates session and role failures to global handling', () => {
    expect(
      getUsersErrorMessageKey(apiError({ code: 'AUTH_REQUIRED', status: 401 })),
    ).toBeNull()
    expect(
      getUsersErrorMessageKey(
        apiError({ code: 'ROLE_FORBIDDEN', status: 403 }),
      ),
    ).toBeNull()
  })

  it('extracts allowed validation error fields and ignores malformed details', () => {
    const error = apiError({
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'email', code: 'INVALID_FORMAT' },
        { field: 'nickname', code: 'TOO_SMALL' },
        { field: 'nickname', code: 'TOO_SMALL' },
        { field: 'unknown', code: 'CUSTOM' },
        { code: 'CUSTOM' },
        'not-an-object',
      ],
    })

    expect(getValidationErrorFieldKeys(error, ['email', 'nickname'])).toEqual([
      { field: 'email', messageKey: 'admin.users.form.emailInvalid' },
      { field: 'nickname', messageKey: 'admin.users.form.nicknameInvalid' },
    ])
    expect(getValidationErrorFieldKeys(error, ['email'])).toEqual([
      { field: 'email', messageKey: 'admin.users.form.emailInvalid' },
    ])
    expect(
      getValidationErrorFieldKeys(
        apiError({ code: 'EMAIL_TAKEN', details: [{ field: 'email' }] }),
        ['email'],
      ),
    ).toEqual([])
  })
})
