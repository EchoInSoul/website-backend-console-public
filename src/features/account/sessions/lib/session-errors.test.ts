import { describe, expect, it } from 'vitest'
import { getSessionsErrorMessageKey } from './session-errors'

describe('getSessionsErrorMessageKey', () => {
  it.each([
    [{ code: 'AUTH_REQUIRED' }, null],
    [{ code: 'SESSION_NOT_FOUND' }, 'account.sessions.errors.sessionNotFound'],
    [{ code: 'CSRF_TOKEN_INVALID' }, 'account.sessions.errors.csrfFailed'],
    [{ code: 'RATE_LIMITED' }, 'account.sessions.errors.rateLimited'],
    [
      { code: 'DATABASE_UNAVAILABLE' },
      'account.sessions.errors.serviceUnavailable',
    ],
    [{ status: 503 }, 'account.sessions.errors.serviceUnavailable'],
    [{ code: 'UNEXPECTED' }, 'account.sessions.errors.requestFailed'],
  ])('maps %o to the expected message key', (apiError, expectedKey) => {
    expect(getSessionsErrorMessageKey({ message: 'error', ...apiError })).toBe(
      expectedKey,
    )
  })
})
