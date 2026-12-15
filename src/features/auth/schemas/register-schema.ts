import { z } from 'zod'
import { createPasswordSchema } from '#/lib/validation/password'
import { createUserNicknameSchema } from '#/lib/validation/user-nickname'
import type { TFunction } from 'i18next'

export function createRegisterFormSchema(t: TFunction) {
  return z
    .object({
      nickname: createUserNicknameSchema({
        missing: t('auth.register.missingNickname'),
        invalid: t('auth.register.invalidNickname'),
      }),
      email: z.email({
        error: (iss) =>
          t(
            iss.input === ''
              ? 'auth.register.missingEmail'
              : 'auth.register.invalidEmail',
          ),
      }),
      password: createPasswordSchema({
        missing: t('auth.register.missingPassword'),
        invalid: t('auth.register.invalidPassword'),
        tooLong: t('auth.register.passwordTooLong'),
        whitespace: t('auth.register.passwordWhitespace'),
        type: t('auth.register.passwordType'),
      }),
      confirmPassword: z
        .string()
        .min(1, t('auth.register.missingConfirmPassword')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('auth.register.passwordMismatch'),
      path: ['confirmPassword'],
    })
}

export type RegisterFormValues = z.infer<
  ReturnType<typeof createRegisterFormSchema>
>
