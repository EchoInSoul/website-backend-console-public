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

describe('register form schema password limits', () => {
  it('accepts passwords at exactly 24 UTF-8 bytes', () => {
    expect(parsePassword('a'.repeat(24)).success).toBe(true)
    expect(parsePassword('密'.repeat(8)).success).toBe(true)
  })

  it('rejects passwords above 24 UTF-8 bytes with the registration message', () => {
    for (const password of [
      'a'.repeat(25),
      '密'.repeat(8) + 'a',
      '密'.repeat(9),
    ]) {
      const result = parsePassword(password)

      expect(result.success).toBe(false)
      expect(
        result.error?.issues.some(
          (issue) => issue.message === 'auth.register.passwordTooLong',
        ),
      ).toBe(true)
    }
  })
})
