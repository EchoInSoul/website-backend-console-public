import { describe, expect, it } from 'vitest'
import { createProfileNicknameSchema } from './profile-schemas'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const schema = createProfileNicknameSchema(t)

describe('createProfileNicknameSchema', () => {
  it('uses the shared nickname rules with profile error messages', () => {
    expect(schema.parse('  张三  ')).toBe('张三')
    expect(schema.safeParse('').error?.issues[0]?.message).toBe(
      'account.profile.nickname.missing',
    )
    expect(schema.safeParse('a').error?.issues[0]?.message).toBe(
      'account.profile.nickname.invalid',
    )
    expect(schema.safeParse('Dev@Home').error?.issues[0]?.message).toBe(
      'account.profile.nickname.invalid',
    )
  })
})
