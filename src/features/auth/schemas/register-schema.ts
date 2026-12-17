import { z } from 'zod'
import { ZodSchemas } from '#/integrations/api'
import {
  createFieldMessageMapper,
  createZodFormResolver,
} from '#/lib/validation/form-schema'
import { createWritablePasswordSchema } from '#/lib/validation/password'
import { createApiNicknameSchema } from '#/lib/validation/user-nickname'
import type { TFunction } from 'i18next'

const registerApiSchema = ZodSchemas.RegisterUserBody

export function createRegisterFormSchema(t: TFunction) {
  return registerApiSchema
    .extend({
      // 生成 Schema 已约束昵称长度；共享校验只补充 trim 与字符规则。
      nickname: createApiNicknameSchema(registerApiSchema.shape.nickname, {
        missing: t('auth.register.missingNickname'),
        invalid: t('auth.register.invalidNickname'),
      }),
      password: createWritablePasswordSchema(registerApiSchema.shape.password, {
        tooLong: t('auth.register.passwordTooLong'),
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

export function createRegisterFormMessageMapper(t: TFunction) {
  return createFieldMessageMapper(
    {
      email: {
        missing: 'auth.register.missingEmail',
        invalid: 'auth.register.invalidEmail',
        tooLong: 'auth.register.emailTooLong',
      },
      nickname: {
        missing: 'auth.register.missingNickname',
        invalid: 'auth.register.invalidNickname',
      },
      password: {
        missing: 'auth.register.missingPassword',
        invalid: 'auth.register.invalidPassword',
        tooLong: 'auth.register.passwordTooLong',
        whitespace: 'auth.register.passwordWhitespace',
        type: 'auth.register.passwordType',
      },
    },
    t,
  )
}

export function createRegisterFormResolver(t: TFunction) {
  return createZodFormResolver(
    createRegisterFormSchema(t),
    createRegisterFormMessageMapper(t),
  )
}
