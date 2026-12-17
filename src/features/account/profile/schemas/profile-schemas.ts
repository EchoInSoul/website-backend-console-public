import { z } from 'zod'
import { ZodSchemas, requireApiField } from '#/integrations/api'
import {
  createFieldMessageMapper,
  createZodFormResolver,
} from '#/lib/validation/form-schema'
import { createApiNicknameSchema } from '#/lib/validation/user-nickname'
import type { TFunction } from 'i18next'

const updateCurrentUserApiSchema = ZodSchemas.UpdateCurrentUserBody

export function createProfileNicknameSchema(t: TFunction) {
  return createApiNicknameSchema(
    requireApiField(updateCurrentUserApiSchema.shape.nickname),
    {
      missing: t('account.profile.nickname.missing'),
      invalid: t('account.profile.nickname.invalid'),
    },
  )
}

export function createProfileNicknameFormSchema(t: TFunction) {
  return z.object({
    nickname: createProfileNicknameSchema(t),
  })
}

export type ProfileNicknameFormValues = z.infer<
  ReturnType<typeof createProfileNicknameFormSchema>
>

export function createProfileNicknameMessageMapper(t: TFunction) {
  return createFieldMessageMapper(
    {
      nickname: {
        missing: 'account.profile.nickname.missing',
        invalid: 'account.profile.nickname.invalid',
      },
    },
    t,
  )
}

export function createProfileNicknameResolver(t: TFunction) {
  return createZodFormResolver(
    createProfileNicknameFormSchema(t),
    createProfileNicknameMessageMapper(t),
  )
}
