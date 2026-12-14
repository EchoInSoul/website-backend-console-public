import { z } from 'zod'
import { createUserNicknameSchema } from '#/lib/validation/user-nickname'
import {
  PASSWORD_CHARACTER_PATTERN,
  PASSWORD_MAX_BYTES,
} from './password-rules'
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
      password: z
        .string()
        .min(1, t('auth.register.missingPassword'))
        .min(8, t('auth.register.invalidPassword'))
        .refine(
          (value) =>
            new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
          t('auth.register.passwordTooLong'),
        )
        .refine(
          (value) => !/\s/.test(value),
          t('auth.register.passwordWhitespace'),
        )
        .refine(
          (value) => PASSWORD_CHARACTER_PATTERN.test(value),
          t('auth.register.passwordType'),
        ),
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
