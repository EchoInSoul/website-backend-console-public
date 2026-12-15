import { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 24
export const PASSWORD_CHARACTER_PATTERN =
  /^[A-Za-z0-9!@#$%^&*()\-_=+[\]{};:,.?]+$/

export type PasswordValidationMessages = {
  missing: string
  invalid: string
  tooLong: string
  whitespace: string
  type: string
}

export function createPasswordSchema(messages: PasswordValidationMessages) {
  return z
    .string()
    .min(1, messages.missing)
    .min(PASSWORD_MIN_LENGTH, messages.invalid)
    .refine(
      (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
      messages.tooLong,
    )
    .refine((value) => !/\s/.test(value), messages.whitespace)
    .refine((value) => PASSWORD_CHARACTER_PATTERN.test(value), messages.type)
}
