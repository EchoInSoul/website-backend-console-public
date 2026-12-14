import { describe, expect, it } from 'vitest'
import { formatProfileCreatedAt } from './format-profile-created-at'

const CREATED_AT = 1_699_000_000

describe('formatProfileCreatedAt', () => {
  it('formats a Unix-seconds timestamp with the requested locale and time zone', () => {
    expect(formatProfileCreatedAt(CREATED_AT, 'zh-CN', 'Asia/Singapore')).toBe(
      '2023年11月3日 16:26',
    )
    expect(formatProfileCreatedAt(CREATED_AT, 'en', 'Asia/Singapore')).toBe(
      'Nov 3, 2023, 4:26 PM',
    )
  })

  it('returns null for invalid timestamps or time zones', () => {
    expect(formatProfileCreatedAt(Number.NaN, 'zh-CN', 'Asia/Singapore')).toBe(
      null,
    )
    expect(formatProfileCreatedAt(-1, 'zh-CN', 'Asia/Singapore')).toBe(null)
    expect(formatProfileCreatedAt(CREATED_AT, 'zh-CN', 'Invalid/Zone')).toBe(
      null,
    )
  })
})
