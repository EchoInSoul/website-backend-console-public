import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ZodSchemas } from '#/integrations/api'
import { requireApiField, requireAtLeastOneApiField } from './schema-helpers'

describe('API schema helpers', () => {
  it('removes only the outer optional wrapper and preserves nullable', () => {
    const optionalField = z.string().min(2).optional()
    const requiredField = requireApiField(optionalField)

    expect(requiredField.safeParse(undefined).success).toBe(false)
    expect(requiredField.safeParse('ab').success).toBe(true)
    expect(requiredField.safeParse('a').success).toBe(false)

    const nullableField = requireApiField(z.string().nullable().optional())
    expect(nullableField.safeParse(null).success).toBe(true)
    expect(nullableField.safeParse(undefined).success).toBe(false)
  })

  it('restores at-least-one-field semantics for generated patch bodies', () => {
    const schema = requireAtLeastOneApiField(
      ZodSchemas.UpdateAdminUserProfileBody,
      ['email', 'nickname'],
    )

    expect(schema.safeParse({}).success).toBe(false)
    expect(schema.safeParse({ email: 'neo@example.com' }).success).toBe(true)
    expect(schema.safeParse({ nickname: 'Neo' }).success).toBe(true)
  })
})
