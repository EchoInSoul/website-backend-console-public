import { describe, expect, it } from 'vitest'
import { validateZodForm } from '#/lib/validation/form-schema'
import {
  createLoginFormMessageMapper,
  createLoginFormSchema,
} from './login-schema'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createLoginFormSchema(t)
const messageMapper = createLoginFormMessageMapper(t)

function parsePassword(password: string) {
  return validateZodForm(
    schema,
    { email: 'user@example.com', password },
    messageMapper,
  )
}

function issuesFor(password: string) {
  const result = parsePassword(password)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('login form schema password validation', () => {
  it('accepts legacy passwords without applying new-password strength rules', () => {
    for (const password of [
      'Password!',
      'abc12345',
      'ABCDEFGH',
      '12345678',
      '!@#$%^&*',
      'Abc!',
      'Abc defg!',
      'Abcdefg/',
    ]) {
      expect(parsePassword(password).success, password).toBe(true)
    }
  })

  it('rejects only empty or over-24-byte passwords', () => {
    expect(issuesFor('')).toContain('auth.login.missingPassword')
    expect(issuesFor('A' + 'b'.repeat(23) + '!')).toContain(
      'auth.login.passwordTooLong',
    )
    expect(issuesFor('密'.repeat(9))).toContain('auth.login.passwordTooLong')
  })

  it('preserves generated email length constraints while keeping the UX format check', () => {
    const tooLong = validateZodForm(
      schema,
      { email: `${'a'.repeat(255)}@b.co`, password: 'x' },
      messageMapper,
    )
    expect(tooLong.success).toBe(false)
    if (!tooLong.success) {
      expect(tooLong.error.issues.map((issue) => issue.message)).toContain(
        'auth.login.invalidEmail',
      )
    }

    const invalidFormat = validateZodForm(
      schema,
      { email: 'not-an-email', password: 'x' },
      messageMapper,
    )
    expect(invalidFormat.success).toBe(false)
  })
})
