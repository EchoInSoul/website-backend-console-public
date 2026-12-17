import { describe, expect, it } from 'vitest'
import { ZodSchemas, requireApiField } from '#/integrations/api'
import { createApiNicknameSchema } from './user-nickname'

const messages = {
  missing: 'missing nickname',
  invalid: 'invalid nickname',
}
const schema = createApiNicknameSchema(
  requireApiField(ZodSchemas.UpdateCurrentUserBody.shape.nickname),
  messages,
)

function issuesFor(value: unknown) {
  const result = schema.safeParse(value)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('createApiNicknameSchema', () => {
  it('applies generated length constraints after trim and keeps format checks', () => {
    expect(schema.safeParse('  张三  ')).toMatchObject({
      success: true,
      data: '张三',
    })
    expect(schema.safeParse('a'.repeat(2)).success).toBe(true)
    expect(schema.safeParse('a'.repeat(20)).success).toBe(true)
    expect(schema.safeParse('a'.repeat(21)).success).toBe(false)
    expect(schema.safeParse('').error?.issues[0]?.message).toBe(
      messages.missing,
    )
    expect(schema.safeParse('a_b').error?.issues[0]?.message).toBe(
      messages.invalid,
    )
    expect(schema.safeParse('  a  ').success).toBe(false)
  })

  it('reports the missing message for empty or whitespace-only input', () => {
    for (const value of ['', '   ', '\t', '\n']) {
      expect(issuesFor(value), JSON.stringify(value)).toContain(
        messages.missing,
      )
    }
  })

  it('supports multilingual names, spaces, separators and combining marks', () => {
    for (const value of [
      '张三',
      'a b',
      'Jean-Luc',
      "O'Brien",
      '阿卜杜拉·买买提',
      'メアリー・スミス',
      'A1',
      'e\u0301x',
    ]) {
      expect(schema.safeParse(value).success, JSON.stringify(value)).toBe(true)
    }
  })

  it('rejects invalid characters and leading/trailing separators', () => {
    for (const value of [
      'a_b',
      'Dev@Home',
      'hi😀',
      'a\nb',
      '-Neo',
      'Neo.',
      "'Neo",
      'a/b',
      'J.R.',
    ]) {
      const result = schema.safeParse(value)
      expect(result.success, JSON.stringify(value)).toBe(false)
      if (!result.success) {
        expect(
          result.error.issues.some(
            (issue) => issue.message === messages.invalid,
          ),
          JSON.stringify(value),
        ).toBe(true)
      }
    }
  })
})
