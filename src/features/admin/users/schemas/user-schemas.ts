import { z } from 'zod'
import { createPasswordSchema } from '#/lib/validation/password'
import { createUserNicknameSchema } from '#/lib/validation/user-nickname'
import {
  CreateAdminUserBodyRole,
  CreateAdminUserBodyStatus,
} from '#/integrations/api/generated/model'
import type { TFunction } from 'i18next'
import type { UpdateAdminUserProfileBody } from '#/integrations/api/generated/model'

function createEmailSchema(t: TFunction) {
  return z
    .email({
      error: (iss) =>
        t(
          iss.input === ''
            ? 'admin.users.form.emailMissing'
            : 'admin.users.form.emailInvalid',
        ),
    })
    .max(254, t('admin.users.form.emailTooLong'))
}

function createNicknameSchema(t: TFunction) {
  return createUserNicknameSchema({
    missing: t('admin.users.form.nicknameMissing'),
    invalid: t('admin.users.form.nicknameInvalid'),
  })
}

function createNewPasswordSchema(t: TFunction) {
  return createPasswordSchema({
    missing: t('admin.users.form.passwordMissing'),
    invalid: t('admin.users.form.passwordInvalid'),
    tooLong: t('admin.users.form.passwordTooLong'),
    whitespace: t('admin.users.form.passwordWhitespace'),
    type: t('admin.users.form.passwordType'),
  })
}

export function createAdminUserSchema(t: TFunction) {
  return z.object({
    email: createEmailSchema(t),
    nickname: createNicknameSchema(t),
    password: createNewPasswordSchema(t),
    role: z.enum(CreateAdminUserBodyRole, {
      error: t('admin.users.form.roleInvalid'),
    }),
    status: z.enum(CreateAdminUserBodyStatus, {
      error: t('admin.users.form.statusInvalid'),
    }),
  })
}

export type CreateAdminUserFormValues = z.infer<
  ReturnType<typeof createAdminUserSchema>
>

export function createUpdateAdminUserRoleSchema(t: TFunction) {
  return z.object({
    role: z.enum(CreateAdminUserBodyRole, {
      error: t('admin.users.form.roleInvalid'),
    }),
  })
}

export type UpdateAdminUserRoleFormValues = z.infer<
  ReturnType<typeof createUpdateAdminUserRoleSchema>
>

export function createUpdateAdminUserStatusSchema(t: TFunction) {
  return z.object({
    status: z.enum(CreateAdminUserBodyStatus, {
      error: t('admin.users.form.statusInvalid'),
    }),
  })
}

export type UpdateAdminUserStatusFormValues = z.infer<
  ReturnType<typeof createUpdateAdminUserStatusSchema>
>

export function createEditAdminUserSchema(t: TFunction) {
  return z.object({
    email: createEmailSchema(t),
    nickname: createNicknameSchema(t),
  })
}

export type EditAdminUserFormValues = z.infer<
  ReturnType<typeof createEditAdminUserSchema>
>

export function createResetAdminUserPasswordSchema(t: TFunction) {
  return z
    .object({
      newPassword: createNewPasswordSchema(t),
      confirmPassword: z
        .string()
        .min(1, t('admin.users.form.confirmPasswordMissing')),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      message: t('admin.users.form.passwordMismatch'),
      path: ['confirmPassword'],
    })
}

export type ResetAdminUserPasswordFormValues = z.infer<
  ReturnType<typeof createResetAdminUserPasswordSchema>
>

export function buildAdminUserProfilePatch(
  values: EditAdminUserFormValues,
  user: { readonly email: string; readonly nickname: string },
): UpdateAdminUserProfileBody | null {
  const nickname = values.nickname.trim()
  const email = values.email.trim()
  const patch: { nickname?: string; email?: string } = {}

  if (nickname !== user.nickname) {
    patch.nickname = nickname
  }

  if (hasActualEmailChange(email, user.email)) {
    patch.email = email
  }

  if (Object.keys(patch).length === 0) {
    return null
  }

  return patch as UpdateAdminUserProfileBody
}

export function hasActualEmailChange(nextEmail: string, currentEmail: string) {
  return nextEmail.trim().toLowerCase() !== currentEmail.trim().toLowerCase()
}
