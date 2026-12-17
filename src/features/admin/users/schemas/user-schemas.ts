import { z } from 'zod'
import {
  ZodSchemas,
  requireApiField,
  requireAtLeastOneApiField,
} from '#/integrations/api'
import {
  createFieldMessageMapper,
  createZodFormResolver,
} from '#/lib/validation/form-schema'
import { createWritablePasswordSchema } from '#/lib/validation/password'
import { createApiNicknameSchema } from '#/lib/validation/user-nickname'
import type { TFunction } from 'i18next'
import type { UpdateAdminUserProfileBody } from '#/integrations/api'

const createAdminUserApiSchema = ZodSchemas.CreateAdminUserBody
const updateAdminUserStatusApiSchema = ZodSchemas.UpdateAdminUserStatusBody
const updateAdminUserProfileApiSchema = ZodSchemas.UpdateAdminUserProfileBody
const resetAdminUserPasswordApiSchema = ZodSchemas.ResetAdminUserPasswordBody

export function createAdminUserFormMessageMapper(t: TFunction) {
  return createFieldMessageMapper(
    {
      email: {
        missing: 'admin.users.form.emailMissing',
        invalid: 'admin.users.form.emailInvalid',
        tooLong: 'admin.users.form.emailTooLong',
      },
      nickname: {
        missing: 'admin.users.form.nicknameMissing',
        invalid: 'admin.users.form.nicknameInvalid',
      },
      password: {
        missing: 'admin.users.form.passwordMissing',
        invalid: 'admin.users.form.passwordInvalid',
        tooLong: 'admin.users.form.passwordTooLong',
        whitespace: 'admin.users.form.passwordWhitespace',
        type: 'admin.users.form.passwordType',
      },
      status: {
        invalid: 'admin.users.form.statusInvalid',
      },
    },
    t,
  )
}

function createAdminNicknameSchema(base: z.ZodString, t: TFunction) {
  return createApiNicknameSchema(base, {
    missing: t('admin.users.form.nicknameMissing'),
    invalid: t('admin.users.form.nicknameInvalid'),
  })
}

export function createAdminUserSchema(t: TFunction) {
  return createAdminUserApiSchema.extend({
    nickname: createAdminNicknameSchema(
      createAdminUserApiSchema.shape.nickname,
      t,
    ),
    password: createWritablePasswordSchema(
      createAdminUserApiSchema.shape.password,
      {
        tooLong: t('admin.users.form.passwordTooLong'),
      },
    ),
    status: requireApiField(createAdminUserApiSchema.shape.status),
  })
}

export type CreateAdminUserFormValues = z.infer<
  ReturnType<typeof createAdminUserSchema>
>

export function createAdminUserResolver(t: TFunction) {
  return createZodFormResolver(
    createAdminUserSchema(t),
    createAdminUserFormMessageMapper(t),
  )
}

export function createUpdateAdminUserStatusSchema(_t: TFunction) {
  return updateAdminUserStatusApiSchema
}

export type UpdateAdminUserStatusFormValues = z.infer<
  ReturnType<typeof createUpdateAdminUserStatusSchema>
>

export function createUpdateAdminUserStatusResolver(t: TFunction) {
  return createZodFormResolver(
    createUpdateAdminUserStatusSchema(t),
    createAdminUserFormMessageMapper(t),
  )
}

export function createEditAdminUserSchema(t: TFunction) {
  return updateAdminUserProfileApiSchema.extend({
    email: requireApiField(updateAdminUserProfileApiSchema.shape.email),
    nickname: createAdminNicknameSchema(
      requireApiField(updateAdminUserProfileApiSchema.shape.nickname),
      t,
    ),
  })
}

export type EditAdminUserFormValues = z.infer<
  ReturnType<typeof createEditAdminUserSchema>
>

export function createEditAdminUserResolver(t: TFunction) {
  return createZodFormResolver(
    createEditAdminUserSchema(t),
    createAdminUserFormMessageMapper(t),
  )
}

export function createUpdateAdminUserProfilePatchSchema() {
  return requireAtLeastOneApiField(updateAdminUserProfileApiSchema, [
    'email',
    'nickname',
  ])
}

export function createResetAdminUserPasswordSchema(t: TFunction) {
  return resetAdminUserPasswordApiSchema
    .extend({
      newPassword: createWritablePasswordSchema(
        resetAdminUserPasswordApiSchema.shape.newPassword,
        {
          tooLong: t('admin.users.form.passwordTooLong'),
        },
      ),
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

export function createResetAdminUserPasswordResolver(t: TFunction) {
  return createZodFormResolver(
    createResetAdminUserPasswordSchema(t),
    createAdminUserFormMessageMapper(t),
  )
}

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
