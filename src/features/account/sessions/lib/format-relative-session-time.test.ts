import { describe, expect, it } from 'vitest'
import { formatRelativeSessionTime } from './format-relative-session-time'

const NOW_MS = 1_700_000_000_000
const NOW_SECONDS = NOW_MS / 1000

function secondsAgo(seconds: number) {
  return NOW_SECONDS - seconds
}

describe('formatRelativeSessionTime', () => {
  it.each([
    [0, '现在'],
    [59, '现在'],
    [60, '1分钟前'],
    [120, '2分钟前'],
    [3599, '59分钟前'],
    [3600, '1小时前'],
    [3 * 3600, '3小时前'],
    [86399, '23小时前'],
    [86400, '昨天'],
    [3 * 86400, '3天前'],
  ])('formats %i seconds ago as %s in zh-CN', (seconds, expected) => {
    expect(
      formatRelativeSessionTime(secondsAgo(seconds), 'zh-CN', NOW_MS),
    ).toBe(expected)
  })

  it.each([
    [0, 'now'],
    [120, '2 minutes ago'],
    [3 * 3600, '3 hours ago'],
    [86400, 'yesterday'],
    [3 * 86400, '3 days ago'],
  ])('formats %i seconds ago as %s in en', (seconds, expected) => {
    expect(formatRelativeSessionTime(secondsAgo(seconds), 'en', NOW_MS)).toBe(
      expected,
    )
  })

  it('formats a future timestamp with the future suffix', () => {
    expect(formatRelativeSessionTime(secondsAgo(-120), 'zh-CN', NOW_MS)).toBe(
      '2分钟后',
    )
    expect(formatRelativeSessionTime(secondsAgo(-120), 'en', NOW_MS)).toBe(
      'in 2 minutes',
    )
  })
})
