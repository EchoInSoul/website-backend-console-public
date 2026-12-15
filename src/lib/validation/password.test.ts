import { describe, expect, it } from 'vitest'
import {
  PASSWORD_CHARACTER_PATTERN,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  createPasswordSchema,
} from './password'

const messages = {
  missing: 'missing password',
  invalid: 'invalid password',
  tooLong: 'password too long',
  whitespace: 'password whitespace',
  type: 'password type',
}
const schema = createPasswordSchema(messages)

describe('shared password validation', () => {
  it('exposes the backend-compatible constants', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8)
    expect(PASSWORD_MAX_BYTES).toBe(24)
    expect(PASSWORD_CHARACTER_PATTERN.test('Abcdefg!')).toBe(true)
    expect(PASSWORD_CHARACTER_PATTERN.test('Abcdefg/')).toBe(false)
  })

  it('accepts allowed passwords and rejects invalid cases consistently', () => {
    expect(schema.safeParse('Abcdefg!').success).toBe(true)
    expect(schema.safeParse('').error?.issues[0]?.message).toBe(
      messages.missing,
    )
    expect(schema.safeParse('Abc!').error?.issues[0]?.message).toBe(
      messages.invalid,
    )
    expect(schema.safeParse('A' + 'b'.repeat(23) + '!').error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: messages.tooLong }),
      ]),
    )
    expect(schema.safeParse('Abc defg!').error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: messages.whitespace }),
      ]),
    )
    expect(schema.safeParse('Abcdefg密!').error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: messages.type }),
      ]),
    )
  })
})
