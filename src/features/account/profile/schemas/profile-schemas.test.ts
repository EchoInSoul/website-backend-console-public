import { describe, expect, it } from 'vitest'
import { validateZodForm } from '#/lib/validation/form-schema'
import {
  createProfileNicknameFormSchema,
  createProfileNicknameMessageMapper,
} from './profile-schemas'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createProfileNicknameFormSchema(t)
const messageMapper = createProfileNicknameMessageMapper(t)

function parseNickname(nickname: string) {
  return validateZodForm(schema, { nickname }, messageMapper)
}

function messagesFor(nickname: string) {
  const result = parseNickname(nickname)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('createProfileNicknameFormSchema', () => {
  it('uses the generated nickname constraints with profile error messages', () => {
    expect(parseNickname('  张三  ')).toMatchObject({
      success: true,
      data: { nickname: '张三' },
    })
    expect(messagesFor('')).toContain('account.profile.nickname.missing')
    expect(messagesFor('a')).toContain('account.profile.nickname.invalid')
    expect(messagesFor('Dev@Home')).toContain(
      'account.profile.nickname.invalid',
    )
  })
})
