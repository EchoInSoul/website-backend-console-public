import { describe, expect, it } from 'vitest'
import {
  USER_NICKNAME_MAX_LENGTH,
  USER_NICKNAME_MIN_LENGTH,
  createUserNicknameSchema,
} from './user-nickname'

const messages = {
  missing: 'missing nickname',
  invalid: 'invalid nickname',
}
const schema = createUserNicknameSchema(messages)

function parse(value: unknown) {
  return schema.safeParse(value)
}

function issuesFor(value: unknown) {
  const result = parse(value)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('createUserNicknameSchema', () => {
  it('trims valid nicknames and accepts the length boundaries', () => {
    expect(parse('  张三  ')).toMatchObject({
      success: true,
      data: '张三',
    })
    expect(parse('a'.repeat(USER_NICKNAME_MIN_LENGTH)).success).toBe(true)
    expect(parse('a'.repeat(USER_NICKNAME_MAX_LENGTH)).success).toBe(true)
    expect(parse('a'.repeat(USER_NICKNAME_MAX_LENGTH + 1)).success).toBe(false)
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
      expect(parse(value).success, JSON.stringify(value)).toBe(true)
    }
  })

  it('rejects invalid length, characters and leading/trailing separators', () => {
    for (const value of [
      'a',
      'a_b',
      'Dev@Home',
      'hi😀',
      'a\nb',
      '-Neo',
      'Neo.',
      "'Neo",
      'a/b',
      'J.R.',
      'a'.repeat(USER_NICKNAME_MAX_LENGTH + 1),
    ]) {
      const result = parse(value)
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
