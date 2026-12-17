import { z } from 'zod'
import { ZodSchemas } from '#/integrations/api'
import {
  createFieldMessageMapper,
  createZodFormResolver,
} from '#/lib/validation/form-schema'
import {
  createExistingPasswordSchema,
  createWritablePasswordSchema,
} from '#/lib/validation/password'
import type { TFunction } from 'i18next'

export function createChangeEmailSchema(t: TFunction) {
  return z.object({
    email: z.email(t('account.security.validation.emailInvalid')),
  })
}

export type ChangeEmailFormValues = z.infer<
  ReturnType<typeof createChangeEmailSchema>
>

const changePasswordApiSchema = ZodSchemas.ChangeCurrentUserPasswordBody

export function createChangePasswordSchema(t: TFunction) {
  return changePasswordApiSchema
    .extend({
      currentPassword: createExistingPasswordSchema(
        changePasswordApiSchema.shape.currentPassword,
        {
          tooLong: t('account.security.validation.currentPasswordTooLong'),
        },
      ),
      newPassword: createWritablePasswordSchema(
        changePasswordApiSchema.shape.newPassword,
        {
          tooLong: t('account.security.validation.newPasswordTooLong'),
        },
      ),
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

export function createChangePasswordMessageMapper(t: TFunction) {
  return createFieldMessageMapper(
    {
      currentPassword: {
        missing: 'account.security.validation.currentPasswordRequired',
      },
      newPassword: {
        missing: 'account.security.validation.newPasswordRequired',
        invalid: 'account.security.validation.newPasswordTooShort',
        tooLong: 'account.security.validation.newPasswordTooLong',
        whitespace: 'account.security.validation.newPasswordWhitespace',
        type: 'account.security.validation.newPasswordType',
      },
    },
    t,
  )
}

export function createChangePasswordResolver(t: TFunction) {
  return createZodFormResolver(
    createChangePasswordSchema(t),
    createChangePasswordMessageMapper(t),
  )
}
