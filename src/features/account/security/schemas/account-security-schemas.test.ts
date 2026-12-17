import { describe, expect, it } from 'vitest'
import { validateZodForm } from '#/lib/validation/form-schema'
import {
  createChangePasswordMessageMapper,
  createChangePasswordSchema,
} from './account-security-schemas'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createChangePasswordSchema(t)
const messageMapper = createChangePasswordMessageMapper(t)

function validate(values: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}) {
  return validateZodForm(schema, values, messageMapper)
}

function messagesFor(values: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}) {
  const result = validate(values)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

const validValues = {
  currentPassword: 'old-password',
  newPassword: 'Abcdefg!',
  confirmPassword: 'Abcdefg!',
}

describe('account security change password schema', () => {
  it('accepts valid passwords and rejects missing required fields', () => {
    expect(validate(validValues).success).toBe(true)
    expect(
      messagesFor({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }),
    ).toEqual(
      expect.arrayContaining([
        'account.security.validation.currentPasswordRequired',
        'account.security.validation.newPasswordRequired',
        'account.security.validation.confirmPasswordRequired',
      ]),
    )
  })

  it('reuses the generated new-password constraints and shared byte cap', () => {
    expect(
      messagesFor({
        ...validValues,
        newPassword: 'Abc!',
        confirmPassword: 'Abc!',
      }),
    ).toContain('account.security.validation.newPasswordTooShort')
    expect(
      messagesFor({
        ...validValues,
        newPassword: 'A' + 'b'.repeat(23) + '!',
        confirmPassword: 'A' + 'b'.repeat(23) + '!',
      }),
    ).toContain('account.security.validation.newPasswordTooLong')
    expect(messagesFor({ ...validValues, newPassword: 'Abc defg!' })).toContain(
      'account.security.validation.newPasswordWhitespace',
    )
    expect(messagesFor({ ...validValues, newPassword: 'Abcdefg/' })).toContain(
      'account.security.validation.newPasswordType',
    )
    expect(
      messagesFor({
        ...validValues,
        currentPassword: 'A' + 'b'.repeat(23) + '!',
      }),
    ).toContain('account.security.validation.currentPasswordTooLong')
  })

  it('enforces password confirmation', () => {
    expect(
      messagesFor({
        ...validValues,
        confirmPassword: 'Different1!',
      }),
    ).toContain('account.security.validation.passwordMismatch')
  })
})
