import type { ApiError } from '#/integrations/api/api-error'

const AVATAR_ERROR_KEYS: Readonly<Record<string, string>> = {
  AVATAR_INVALID: 'account.profile.errors.avatarInvalid',
  AVATAR_CONFLICT: 'account.profile.errors.avatarConflict',
  MEDIA_FILE_REQUIRED: 'account.profile.errors.mediaFileRequired',
  MEDIA_INVALID_MULTIPART: 'account.profile.errors.mediaInvalidMultipart',
  MEDIA_FILE_TOO_LARGE: 'account.profile.errors.mediaFileTooLarge',
  MEDIA_REQUEST_TOO_LARGE: 'account.profile.errors.mediaRequestTooLarge',
  MEDIA_UNSUPPORTED_EXTENSION: 'account.profile.errors.mediaUnsupportedType',
  MEDIA_UNSUPPORTED_MIME_TYPE: 'account.profile.errors.mediaUnsupportedType',
  MEDIA_MIME_MISMATCH: 'account.profile.errors.mediaContentMismatch',
  MEDIA_CONTENT_MISMATCH: 'account.profile.errors.mediaContentMismatch',
  UNSUPPORTED_MEDIA_TYPE: 'account.profile.errors.mediaRequestInvalid',
  MEDIA_IMAGE_METADATA_INVALID: 'account.profile.errors.mediaImageInvalid',
  MEDIA_IMAGE_DIMENSIONS_INVALID: 'account.profile.errors.mediaImageInvalid',
  MEDIA_CONTENT_LENGTH_REQUIRED:
    'account.profile.errors.mediaRequestIncomplete',
  MEDIA_UNAVAILABLE: 'account.profile.errors.serviceUnavailable',
  MEDIA_STORAGE_WRITE_FAILED: 'account.profile.errors.serviceUnavailable',
  DATABASE_UNAVAILABLE: 'account.profile.errors.serviceUnavailable',
  RATE_LIMITED: 'account.profile.errors.rateLimited',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isNicknameValidationError(apiError: ApiError) {
  if (
    apiError.status !== 400 ||
    apiError.code !== 'VALIDATION_ERROR' ||
    !Array.isArray(apiError.details)
  ) {
    return false
  }

  return apiError.details.some(
    (detail) => isRecord(detail) && detail.field === 'nickname',
  )
}

export function getAvatarErrorMessageKey(apiError: ApiError): string | null {
  if (apiError.code === 'AUTH_REQUIRED') {
    return null
  }

  if (apiError.code && AVATAR_ERROR_KEYS[apiError.code]) {
    return AVATAR_ERROR_KEYS[apiError.code]
  }

  if (apiError.code === 'CSRF_TOKEN_INVALID') {
    return 'account.profile.errors.csrfFailed'
  }

  if (apiError.status === 413) {
    return 'account.profile.errors.mediaFileTooLarge'
  }

  if (apiError.status === 415) {
    return 'account.profile.errors.mediaUnsupportedType'
  }

  if (apiError.status === 503) {
    return 'account.profile.errors.serviceUnavailable'
  }

  return 'account.profile.errors.requestFailed'
}

export function getRequestErrorMessageKey(apiError: ApiError): string | null {
  if (apiError.code === 'AUTH_REQUIRED') {
    return null
  }

  if (apiError.code === 'CSRF_TOKEN_INVALID') {
    return 'account.profile.errors.csrfFailed'
  }

  if (apiError.code === 'RATE_LIMITED') {
    return 'account.profile.errors.rateLimited'
  }

  if (apiError.code === 'DATABASE_UNAVAILABLE' || apiError.status === 503) {
    return 'account.profile.errors.serviceUnavailable'
  }

  return 'account.profile.errors.requestFailed'
}

export function shouldRefreshProfileOnAvatarError(apiError: ApiError) {
  return apiError.code === 'AVATAR_CONFLICT'
}
