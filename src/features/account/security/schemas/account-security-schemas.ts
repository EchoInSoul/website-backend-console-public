import { z } from 'zod'
import type { TFunction } from 'i18next'

export function createChangeEmailSchema(t: TFunction) {
  return z.object({
    email: z.email(t('account.security.validation.emailInvalid')),
  })
}

export type ChangeEmailFormValues = z.infer<
  ReturnType<typeof createChangeEmailSchema>
>

export function createChangePasswordSchema(t: TFunction) {
  return z
    .object({
      currentPassword: z
        .string()
        .min(1, t('account.security.validation.currentPasswordRequired')),
      newPassword: z
        .string()
        .min(1, t('account.security.validation.newPasswordRequired'))
        .min(8, t('account.security.validation.newPasswordTooShort')),
      confirmPassword: z
        .string()
        .min(1, t('account.security.validation.confirmPasswordRequired')),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      message: t('account.security.validation.passwordMismatch'),
      path: ['confirmPassword'],
    })
}

export type ChangePasswordFormValues = z.infer<
  ReturnType<typeof createChangePasswordSchema>
>
