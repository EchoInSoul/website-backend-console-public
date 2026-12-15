import type { ApiError } from '#/integrations/api/api-error'

const USER_ERROR_KEYS: Readonly<Record<string, string>> = {
  SELF_TARGET_FORBIDDEN: 'admin.users.errors.selfTargetForbidden',
  USER_TARGET_FORBIDDEN: 'admin.users.errors.userTargetForbidden',
  USER_NOT_FOUND: 'admin.users.errors.userNotFound',
  EMAIL_TAKEN: 'admin.users.errors.emailTaken',
  PAGINATION_OUT_OF_RANGE: 'admin.users.errors.paginationOutOfRange',
  VALIDATION_ERROR: 'admin.users.errors.validationFailed',
  CSRF_TOKEN_INVALID: 'admin.users.errors.csrfFailed',
  RATE_LIMITED: 'admin.users.errors.rateLimited',
  DATABASE_UNAVAILABLE: 'admin.users.errors.serviceUnavailable',
  AVATAR_INVALID: 'admin.users.errors.avatarInvalid',
  AVATAR_CONFLICT: 'admin.users.errors.avatarConflict',
  MEDIA_FILE_REQUIRED: 'admin.users.errors.avatarFileRequired',
  MEDIA_INVALID_MULTIPART: 'admin.users.errors.avatarInvalidRequest',
  MEDIA_FILE_TOO_LARGE: 'admin.users.errors.avatarTooLarge',
  MEDIA_REQUEST_TOO_LARGE: 'admin.users.errors.avatarTooLarge',
  MEDIA_UNSUPPORTED_EXTENSION: 'admin.users.errors.avatarInvalidType',
  MEDIA_UNSUPPORTED_MIME_TYPE: 'admin.users.errors.avatarInvalidType',
  MEDIA_MIME_MISMATCH: 'admin.users.errors.avatarContentMismatch',
  MEDIA_CONTENT_MISMATCH: 'admin.users.errors.avatarContentMismatch',
  UNSUPPORTED_MEDIA_TYPE: 'admin.users.errors.avatarInvalidRequest',
  MEDIA_IMAGE_METADATA_INVALID: 'admin.users.errors.avatarInvalidImage',
  MEDIA_IMAGE_DIMENSIONS_INVALID: 'admin.users.errors.avatarInvalidImage',
  MEDIA_CONTENT_LENGTH_REQUIRED: 'admin.users.errors.avatarIncomplete',
  MEDIA_UNAVAILABLE: 'admin.users.errors.serviceUnavailable',
  MEDIA_STORAGE_WRITE_FAILED: 'admin.users.errors.serviceUnavailable',
}

export type AdminUserFormField =
  'email' | 'nickname' | 'password' | 'role' | 'status' | 'newPassword'

const VALIDATION_FIELD_MESSAGE_KEYS: Readonly<
  Record<AdminUserFormField, string>
> = {
  email: 'admin.users.form.emailInvalid',
  nickname: 'admin.users.form.nicknameInvalid',
  password: 'admin.users.form.passwordInvalid',
  role: 'admin.users.form.roleInvalid',
  status: 'admin.users.form.statusInvalid',
  newPassword: 'admin.users.form.passwordInvalid',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function getUsersErrorMessageKey(apiError: ApiError): string | null {
  if (apiError.code === 'AUTH_REQUIRED' || apiError.code === 'ROLE_FORBIDDEN') {
    return null
  }

  if (apiError.code && USER_ERROR_KEYS[apiError.code]) {
    return USER_ERROR_KEYS[apiError.code]
  }

  if (apiError.status === 503) {
    return 'admin.users.errors.serviceUnavailable'
  }

  return 'admin.users.errors.requestFailed'
}

export function getValidationErrorFieldKeys<T extends AdminUserFormField>(
  apiError: ApiError,
  allowedFields: readonly T[],
) {
  if (
    apiError.code !== 'VALIDATION_ERROR' ||
    !Array.isArray(apiError.details)
  ) {
    return []
  }

  const fields = new Set<T>()

  for (const detail of apiError.details) {
    if (!isRecord(detail) || typeof detail.field !== 'string') {
      continue
    }

    if ((allowedFields as readonly string[]).includes(detail.field)) {
      fields.add(detail.field as T)
    }
  }

  return [...fields].map((field) => ({
    field,
    messageKey: VALIDATION_FIELD_MESSAGE_KEYS[field],
  }))
}
