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
  ])('formats %i seconds ago as %s', (seconds, expected) => {
    expect(formatRelativeSessionTime(secondsAgo(seconds), NOW_MS)).toBe(
      expected,
    )
  })

  it('formats a future timestamp with the future suffix', () => {
    expect(formatRelativeSessionTime(secondsAgo(-120), NOW_MS)).toBe('2分钟后')
  })
})
