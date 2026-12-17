import { describe, expect, it } from 'vitest'
import { ZodSchemas } from '#/integrations/api'
import {
  PASSWORD_CHARACTER_PATTERN,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  createExistingPasswordSchema,
  createWritablePasswordSchema,
  isPasswordWithinByteLimit,
} from './password'

const messages = {
  tooLong: 'password too long',
}

const writableSchema = createWritablePasswordSchema(
  ZodSchemas.CreateAdminUserBody.shape.password,
  messages,
)
const existingSchema = createExistingPasswordSchema(
  ZodSchemas.LoginAdminBody.shape.password,
  messages,
)

function issuesFor(schema: typeof writableSchema, value: string) {
  const result = schema.safeParse(value)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('shared password validation', () => {
  it('exposes the backend-compatible constants', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8)
    expect(PASSWORD_MAX_BYTES).toBe(24)
    expect(PASSWORD_CHARACTER_PATTERN.test('Abcdefg!')).toBe(true)
    expect(PASSWORD_CHARACTER_PATTERN.test('Abcdefg/')).toBe(false)
    expect(isPasswordWithinByteLimit('Abcdefg!')).toBe(true)
    expect(isPasswordWithinByteLimit('密'.repeat(9))).toBe(false)
  })

  it('composes the byte cap with the generated writable password schema', () => {
    expect(writableSchema.safeParse('Abcdefg!').success).toBe(true)
    expect(writableSchema.safeParse('Abc!').success).toBe(false)
    expect(writableSchema.safeParse('Abcdefg/').success).toBe(false)
    expect(issuesFor(writableSchema, 'A' + 'b'.repeat(23) + '!')).toContain(
      messages.tooLong,
    )
  })

  it('keeps existing-password login validation limited to non-empty and byte cap', () => {
    for (const value of ['Abc!', 'old-password', 'A'.repeat(24)]) {
      expect(existingSchema.safeParse(value).success, value).toBe(true)
    }
    expect(existingSchema.safeParse('').success).toBe(false)
    expect(existingSchema.safeParse('A' + 'b'.repeat(23) + '!').success).toBe(
      false,
    )
    expect(issuesFor(existingSchema, 'A' + 'b'.repeat(23) + '!')).toContain(
      messages.tooLong,
    )
  })
})
