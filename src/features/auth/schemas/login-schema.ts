import { z } from 'zod'
import {
  PASSWORD_CHARACTER_PATTERN,
  PASSWORD_MAX_BYTES,
} from './password-rules'
import type { TFunction } from 'i18next'

export function createLoginFormSchema(t: TFunction) {
  return z.object({
    email: z.email({
      error: (iss) =>
        t(
          iss.input === ''
            ? 'auth.login.missingEmail'
            : 'auth.login.invalidEmail',
        ),
    }),
    password: z
      .string()
      .min(1, t('auth.login.missingPassword'))
      .min(8, t('auth.login.invalidPassword'))
      .refine(
        (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
        t('auth.login.passwordTooLong'),
      )
      .refine((value) => !/\s/.test(value), t('auth.login.passwordWhitespace'))
      .refine(
        (value) => PASSWORD_CHARACTER_PATTERN.test(value),
        t('auth.login.passwordType'),
      ),
  })
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginFormSchema>>
