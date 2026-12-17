import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  createFieldMessageMapper,
  createZodFormResolver,
  validateZodForm,
} from './form-schema'
import type { TFunction } from 'i18next'
import type { ResolverOptions } from 'react-hook-form'

const t = ((key: string) => key) as unknown as TFunction

const schema = z
  .object({
    email: z.email(),
    password: z
      .string()
      .min(8)
      .regex(/^[A-Za-z0-9!]+$/),
    nested: z.object({
      nickname: z.string().min(2),
    }),
  })
  .refine((values) => values.password !== values.nested.nickname, {
    message: 'custom.mismatch',
    path: ['nested', 'nickname'],
  })

const messageMapper = createFieldMessageMapper(
  {
    email: { missing: 'test.emailMissing', invalid: 'test.emailInvalid' },
    password: {
      missing: 'test.passwordMissing',
      invalid: 'test.passwordShort',
      whitespace: 'test.passwordWhitespace',
      type: 'test.passwordType',
    },
    nickname: {
      missing: 'test.nicknameMissing',
      invalid: 'test.nicknameInvalid',
    },
  },
  t,
)

function validate(values: unknown) {
  return validateZodForm(
    schema,
    values as z.input<typeof schema>,
    messageMapper,
  )
}

function messagesFor(values: unknown) {
  const result = validate(values)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

const validValues = {
  email: 'user@example.com',
  password: 'Abcdefg!',
  nested: { nickname: 'Neo' },
}

describe('Zod form error mapping PoC', () => {
  it('maps missing, invalid format and length errors without changing validity', () => {
    expect(validate(validValues).success).toBe(true)
    expect(schema.safeParse(validValues).success).toBe(true)

    const missing = validate({
      email: '',
      password: '',
      nested: { nickname: '' },
    })
    expect(missing.success).toBe(false)
    expect(
      messagesFor({ email: '', password: '', nested: { nickname: '' } }),
    ).toEqual(
      expect.arrayContaining([
        'test.emailMissing',
        'test.passwordMissing',
        'test.nicknameMissing',
      ]),
    )

    expect(messagesFor({ ...validValues, email: 'not-an-email' })).toContain(
      'test.emailInvalid',
    )
    expect(messagesFor({ ...validValues, password: 'Abc!' })).toContain(
      'test.passwordShort',
    )
    expect(
      messagesFor({ ...validValues, nested: { nickname: 'a' } }),
    ).toContain('test.nicknameInvalid')
  })

  it('distinguishes whitespace, invalid characters and custom refinements', () => {
    expect(messagesFor({ ...validValues, password: 'Abc defg!' })).toContain(
      'test.passwordWhitespace',
    )
    expect(messagesFor({ ...validValues, password: 'Abcdefg-' })).toContain(
      'test.passwordType',
    )
    expect(
      messagesFor({ ...validValues, nested: { nickname: 'Abcdefg!' } }),
    ).toContain('custom.mismatch')
  })

  it('returns nested field errors through the RHF resolver wrapper', async () => {
    const resolver = createZodFormResolver(schema, messageMapper)
    const options = {
      fields: {},
      names: [],
      shouldUseNativeValidation: false,
    } as unknown as ResolverOptions<z.infer<typeof schema>>

    const result = await resolver(
      { email: '', password: '', nested: { nickname: '' } },
      undefined,
      options,
    )

    expect(result.errors.email?.message).toBe('test.emailMissing')
    expect(result.errors.password?.message).toBe('test.passwordMissing')
    expect(
      (result.errors.nested as { nickname?: { message?: string } } | undefined)
        ?.nickname?.message,
    ).toBe('test.nicknameMissing')
  })
})
