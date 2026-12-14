import type { ApiError } from '#/integrations/api/api-error'

const SESSION_ERROR_KEYS: Readonly<Record<string, string>> = {
  SESSION_NOT_FOUND: 'account.sessions.errors.sessionNotFound',
  CSRF_TOKEN_INVALID: 'account.sessions.errors.csrfFailed',
  RATE_LIMITED: 'account.sessions.errors.rateLimited',
  DATABASE_UNAVAILABLE: 'account.sessions.errors.serviceUnavailable',
}

export function getSessionsErrorMessageKey(apiError: ApiError): string | null {
  if (apiError.code === 'AUTH_REQUIRED') {
    return null
  }

  if (apiError.code && SESSION_ERROR_KEYS[apiError.code]) {
    return SESSION_ERROR_KEYS[apiError.code]
  }

  if (apiError.status === 503) {
    return 'account.sessions.errors.serviceUnavailable'
  }

  return 'account.sessions.errors.requestFailed'
}
