import { describe, expect, it } from 'vitest'
import { validateZodForm } from '#/lib/validation/form-schema'
import {
  createRegisterFormMessageMapper,
  createRegisterFormSchema,
} from './register-schema'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createRegisterFormSchema(t)
const messageMapper = createRegisterFormMessageMapper(t)

function parseValues(values: {
  nickname: string
  email: string
  password: string
  confirmPassword: string
}) {
  return validateZodForm(schema, values, messageMapper)
}

function parsePassword(password: string) {
  return parseValues({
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
  return parseValues({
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

  it('validates email UX format and password confirmation', () => {
    const badEmail = parseValues({
      nickname: 'Neo',
      email: 'not-an-email',
      password: VALID_PASSWORD,
      confirmPassword: VALID_PASSWORD,
    })
    expect(badEmail.success).toBe(false)
    if (!badEmail.success) {
      expect(badEmail.error.issues.map((issue) => issue.message)).toContain(
        'auth.register.invalidEmail',
      )
    }

    const missingEmail = parseValues({
      nickname: 'Neo',
      email: '',
      password: VALID_PASSWORD,
      confirmPassword: VALID_PASSWORD,
    })
    expect(missingEmail.success).toBe(false)
    if (!missingEmail.success) {
      expect(missingEmail.error.issues.map((issue) => issue.message)).toContain(
        'auth.register.missingEmail',
      )
    }

    const tooLongEmail = parseValues({
      nickname: 'Neo',
      email: `${'a'.repeat(250)}@b.co`,
      password: VALID_PASSWORD,
      confirmPassword: VALID_PASSWORD,
    })
    expect(tooLongEmail.success).toBe(false)
    if (!tooLongEmail.success) {
      expect(tooLongEmail.error.issues.map((issue) => issue.message)).toContain(
        'auth.register.emailTooLong',
      )
    }

    for (const nickname of ['a', 'a'.repeat(21)]) {
      const invalidNickname = parseNickname(nickname)
      expect(invalidNickname.success, nickname).toBe(false)
      if (!invalidNickname.success) {
        expect(
          invalidNickname.error.issues.map((issue) => issue.message),
          nickname,
        ).toContain('auth.register.invalidNickname')
      }
    }

    const mismatch = parseValues({
      nickname: 'Neo',
      email: 'neo@example.com',
      password: VALID_PASSWORD,
      confirmPassword: 'Different1!',
    })
    expect(mismatch.success).toBe(false)
    if (!mismatch.success) {
      expect(mismatch.error.issues.map((issue) => issue.message)).toContain(
        'auth.register.passwordMismatch',
      )
    }
  })
})
