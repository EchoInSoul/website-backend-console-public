import { z } from 'zod'
import { createPasswordSchema } from '#/lib/validation/password'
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
    password: createPasswordSchema({
      missing: t('auth.login.missingPassword'),
      invalid: t('auth.login.invalidPassword'),
      tooLong: t('auth.login.passwordTooLong'),
      whitespace: t('auth.login.passwordWhitespace'),
      type: t('auth.login.passwordType'),
    }),
  })
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginFormSchema>>
