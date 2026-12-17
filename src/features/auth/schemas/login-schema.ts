import { z } from 'zod'
import { ZodSchemas } from '#/integrations/api'
import {
  createFieldMessageMapper,
  createZodFormResolver,
} from '#/lib/validation/form-schema'
import { createExistingPasswordSchema } from '#/lib/validation/password'
import type { TFunction } from 'i18next'

const loginApiSchema = ZodSchemas.LoginAdminBody

export function createLoginFormSchema(t: TFunction) {
  return loginApiSchema.extend({
    email: loginApiSchema.shape.email.pipe(z.email()),
    password: createExistingPasswordSchema(loginApiSchema.shape.password, {
      tooLong: t('auth.login.passwordTooLong'),
    }),
  })
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginFormSchema>>

export function createLoginFormMessageMapper(t: TFunction) {
  return createFieldMessageMapper(
    {
      email: {
        missing: 'auth.login.missingEmail',
        invalid: 'auth.login.invalidEmail',
      },
      password: {
        missing: 'auth.login.missingPassword',
        invalid: 'auth.login.invalidPassword',
        tooLong: 'auth.login.passwordTooLong',
      },
    },
    t,
  )
}

export function createLoginFormResolver(t: TFunction) {
  return createZodFormResolver(
    createLoginFormSchema(t),
    createLoginFormMessageMapper(t),
  )
}
