import type { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 24
export const PASSWORD_CHARACTER_PATTERN =
  /^[A-Za-z0-9!@#$%^&*()\-_=+[\]{};:,.?]+$/

export type PasswordLimitMessages = {
  tooLong: string
}

export function isPasswordWithinByteLimit(value: string) {
  return new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES
}

/**
 * Adds the backend UTF-8 byte cap to a generated "existing password" schema.
 * Login credentials only require non-empty input (declared by the generated
 * API schema) and the byte cap; they must not inherit new-password strength
 * rules.
 */
export function createExistingPasswordSchema(
  base: z.ZodString,
  messages: PasswordLimitMessages,
) {
  return base.refine(isPasswordWithinByteLimit, messages.tooLong)
}

/**
 * Adds the backend UTF-8 byte cap to a generated writable-password schema.
 * Minimum length and allowed characters remain owned by the generated schema.
 */
export function createWritablePasswordSchema(
  base: z.ZodString,
  messages: PasswordLimitMessages,
) {
  return base.refine(isPasswordWithinByteLimit, messages.tooLong)
}
