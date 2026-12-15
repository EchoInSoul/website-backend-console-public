import { describe, expect, it } from 'vitest'
import {
  getAvatarErrorMessageKey,
  getRequestErrorMessageKey,
  isNicknameValidationError,
  shouldRefreshProfileOnAvatarError,
} from './profile-errors'
import type { ApiError } from '#/integrations/api/api-error'

function apiError(overrides: Partial<ApiError>): ApiError {
  return { message: 'request failed', ...overrides }
}

describe('profile error mapping', () => {
  it('maps avatar media error codes to specific message keys', () => {
    const cases = [
      ['AVATAR_INVALID', 400, 'account.profile.errors.avatarInvalid'],
      ['AVATAR_CONFLICT', 409, 'account.profile.errors.avatarConflict'],
      ['MEDIA_FILE_REQUIRED', 400, 'account.profile.errors.mediaFileRequired'],
      [
        'MEDIA_INVALID_MULTIPART',
        400,
        'account.profile.errors.mediaInvalidMultipart',
      ],
      ['MEDIA_FILE_TOO_LARGE', 413, 'account.profile.errors.mediaFileTooLarge'],
      [
        'MEDIA_REQUEST_TOO_LARGE',
        413,
        'account.profile.errors.mediaRequestTooLarge',
      ],
      [
        'MEDIA_UNSUPPORTED_EXTENSION',
        415,
        'account.profile.errors.mediaUnsupportedType',
      ],
      [
        'MEDIA_UNSUPPORTED_MIME_TYPE',
        415,
        'account.profile.errors.mediaUnsupportedType',
      ],
      [
        'MEDIA_MIME_MISMATCH',
        415,
        'account.profile.errors.mediaContentMismatch',
      ],
      [
        'MEDIA_CONTENT_MISMATCH',
        415,
        'account.profile.errors.mediaContentMismatch',
      ],
      [
        'UNSUPPORTED_MEDIA_TYPE',
        415,
        'account.profile.errors.mediaRequestInvalid',
      ],
      [
        'MEDIA_IMAGE_METADATA_INVALID',
        400,
        'account.profile.errors.mediaImageInvalid',
      ],
      [
        'MEDIA_IMAGE_DIMENSIONS_INVALID',
        400,
        'account.profile.errors.mediaImageInvalid',
      ],
      [
        'MEDIA_CONTENT_LENGTH_REQUIRED',
        411,
        'account.profile.errors.mediaRequestIncomplete',
      ],
      ['MEDIA_UNAVAILABLE', 503, 'account.profile.errors.serviceUnavailable'],
      [
        'MEDIA_STORAGE_WRITE_FAILED',
        503,
        'account.profile.errors.serviceUnavailable',
      ],
      [
        'DATABASE_UNAVAILABLE',
        503,
        'account.profile.errors.serviceUnavailable',
      ],
      ['RATE_LIMITED', 429, 'account.profile.errors.rateLimited'],
    ] as const

    for (const [code, status, expected] of cases) {
      expect(getAvatarErrorMessageKey(apiError({ code, status })), code).toBe(
        expected,
      )
    }
  })

  it('uses status fallbacks and generic errors for unknown avatar failures', () => {
    expect(getAvatarErrorMessageKey(apiError({ status: 413 }))).toBe(
      'account.profile.errors.mediaFileTooLarge',
    )
    expect(getAvatarErrorMessageKey(apiError({ status: 415 }))).toBe(
      'account.profile.errors.mediaUnsupportedType',
    )
    expect(getAvatarErrorMessageKey(apiError({ status: 503 }))).toBe(
      'account.profile.errors.serviceUnavailable',
    )
    expect(getAvatarErrorMessageKey(apiError({ status: 500 }))).toBe(
      'account.profile.errors.requestFailed',
    )
    expect(
      getAvatarErrorMessageKey(
        apiError({ code: 'CSRF_TOKEN_INVALID', status: 403 }),
      ),
    ).toBe('account.profile.errors.csrfFailed')
    expect(getAvatarErrorMessageKey(apiError({ code: 'AUTH_REQUIRED' }))).toBe(
      null,
    )
  })

  it('maps nickname validation details only when the nickname field is present', () => {
    expect(
      isNicknameValidationError(
        apiError({
          status: 400,
          code: 'VALIDATION_ERROR',
          details: [{ field: 'nickname', code: 'CUSTOM', message: 'bad' }],
        }),
      ),
    ).toBe(true)
    expect(
      isNicknameValidationError(
        apiError({
          status: 400,
          code: 'VALIDATION_ERROR',
          details: [{ field: 'avatarMediaId', message: 'bad' }],
        }),
      ),
    ).toBe(false)
    expect(
      isNicknameValidationError(
        apiError({ status: 400, code: 'VALIDATION_ERROR' }),
      ),
    ).toBe(false)
    expect(
      isNicknameValidationError(apiError({ status: 500, code: 'BOOM' })),
    ).toBe(false)
  })

  it('maps generic request failures and avatar conflict refresh behavior', () => {
    expect(
      getRequestErrorMessageKey(
        apiError({ code: 'CSRF_TOKEN_INVALID', status: 403 }),
      ),
    ).toBe('account.profile.errors.csrfFailed')
    expect(
      getRequestErrorMessageKey(
        apiError({ code: 'DATABASE_UNAVAILABLE', status: 503 }),
      ),
    ).toBe('account.profile.errors.serviceUnavailable')
    expect(getRequestErrorMessageKey(apiError({ status: 503 }))).toBe(
      'account.profile.errors.serviceUnavailable',
    )
    expect(getRequestErrorMessageKey(apiError({ status: 400 }))).toBe(
      'account.profile.errors.requestFailed',
    )
    expect(
      getRequestErrorMessageKey(
        apiError({ code: 'RATE_LIMITED', status: 429 }),
      ),
    ).toBe('account.profile.errors.rateLimited')
    expect(getRequestErrorMessageKey(apiError({ code: 'AUTH_REQUIRED' }))).toBe(
      null,
    )
    expect(
      shouldRefreshProfileOnAvatarError(
        apiError({ code: 'AVATAR_CONFLICT', status: 409 }),
      ),
    ).toBe(true)
    expect(
      shouldRefreshProfileOnAvatarError(
        apiError({ code: 'AVATAR_INVALID', status: 400 }),
      ),
    ).toBe(false)
  })
})
