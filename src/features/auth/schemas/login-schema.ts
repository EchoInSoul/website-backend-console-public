import { z } from 'zod'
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
    password: z.string().min(1, t('auth.login.missingPassword')),
  })
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginFormSchema>>
