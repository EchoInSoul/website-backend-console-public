import { describe, expect, it } from 'vitest'
import { createLoginFormSchema } from './login-schema'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createLoginFormSchema(t)

function parsePassword(password: string) {
  return schema.safeParse({ email: 'user@example.com', password })
}

function issuesFor(password: string) {
  const result = parsePassword(password)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('login form schema password validation', () => {
  it('accepts allowed passwords without requiring character composition', () => {
    for (const password of [
      'Password!',
      'abc12345',
      'ABCDEFGH',
      '12345678',
      '!@#$%^&*',
    ]) {
      expect(parsePassword(password).success, password).toBe(true)
    }
  })

  it('rejects empty, short, long, whitespace and disallowed-character passwords', () => {
    expect(issuesFor('')).toContain('auth.login.missingPassword')
    expect(issuesFor('Abc!')).toContain('auth.login.invalidPassword')
    expect(issuesFor('A' + 'b'.repeat(23) + '!')).toContain(
      'auth.login.passwordTooLong',
    )
    expect(issuesFor('Abc defg!')).toContain('auth.login.passwordWhitespace')
    for (const password of ['Abcdefg/', 'Abcdefg~!', 'Abcdefg密!']) {
      expect(issuesFor(password), password).toContain('auth.login.passwordType')
    }
  })
})
