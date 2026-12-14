import { describe, expect, it } from 'vitest'
import { createRegisterFormSchema } from './register-schema'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createRegisterFormSchema(t)

function parsePassword(password: string) {
  return schema.safeParse({
    nickname: 'Neo',
    email: 'neo@example.com',
    password,
    confirmPassword: password,
  })
}

function issuesFor(password: string) {
  const result = parsePassword(password)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

const VALID_PASSWORD = 'Abcdefg!'

describe('register form schema password rules', () => {
  it('accepts allowed passwords without requiring character composition', () => {
    for (const password of [
      VALID_PASSWORD,
      'abcdefgh',
      'ABCDEFGH',
      '12345678',
      '!@#$%^&*',
      'Pass1234',
    ]) {
      expect(parsePassword(password).success, password).toBe(true)
    }

    for (const special of '!@#$%^&*()-_=+[]{};:,.?') {
      expect(parsePassword('Abcdefg' + special).success, special).toBe(true)
    }
    expect(parsePassword('A' + 'b'.repeat(22) + '!').success).toBe(true)
  })

  it('rejects passwords below 8 characters', () => {
    expect(issuesFor('Abcde!')).toContain('auth.register.invalidPassword')
  })

  it('rejects passwords above 24 UTF-8 bytes', () => {
    expect(issuesFor('A' + 'b'.repeat(23) + '!')).toContain(
      'auth.register.passwordTooLong',
    )
  })

  it('rejects passwords with disallowed or non-ASCII characters', () => {
    for (const password of [
      'Abcdefg/',
      'Abcdefg密!',
      'Abcdefg~!',
      'Abcdefg😀!',
    ]) {
      expect(issuesFor(password), password).toContain(
        'auth.register.passwordType',
      )
    }
  })

  it('rejects passwords containing whitespace', () => {
    for (const password of [
      'Abc defg!',
      'Abc' + String.fromCharCode(9) + 'defg!',
      'Abc' + String.fromCharCode(10) + 'defg!',
    ]) {
      expect(issuesFor(password), password).toContain(
        'auth.register.passwordWhitespace',
      )
    }
  })
})

function parseNickname(nickname: string) {
  return schema.safeParse({
    nickname,
    email: 'neo@example.com',
    password: VALID_PASSWORD,
    confirmPassword: VALID_PASSWORD,
  })
}

describe('register form schema nickname rules', () => {
  it('reuses the shared nickname rules with registration messages', () => {
    expect(parseNickname('  张三  ')).toMatchObject({
      success: true,
      data: { nickname: '张三' },
    })

    const missing = parseNickname('')
    expect(missing.success).toBe(false)
    if (!missing.success) {
      expect(
        missing.error.issues.some(
          (issue) => issue.message === 'auth.register.missingNickname',
        ),
      ).toBe(true)
    }

    const invalid = parseNickname('a_b')
    expect(invalid.success).toBe(false)
    if (!invalid.success) {
      expect(
        invalid.error.issues.some(
          (issue) => issue.message === 'auth.register.invalidNickname',
        ),
      ).toBe(true)
    }
  })
})
