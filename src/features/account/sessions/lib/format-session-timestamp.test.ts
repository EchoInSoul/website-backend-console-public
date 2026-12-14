import { describe, expect, it } from 'vitest'
import { formatSessionTimestamp } from './format-session-timestamp'

const TIMESTAMP = 1_700_000_000

describe('formatSessionTimestamp', () => {
  it('formats an absolute Unix-seconds timestamp for zh-CN and en', () => {
    expect(formatSessionTimestamp(TIMESTAMP, 'zh-CN', 'Asia/Singapore')).toBe(
      '2023年11月15日 06:13',
    )
    expect(formatSessionTimestamp(TIMESTAMP, 'en', 'Asia/Singapore')).toBe(
      'Nov 15, 2023, 6:13 AM',
    )
  })

  it('uses the runtime time zone when timeZone is omitted', () => {
    expect(formatSessionTimestamp(TIMESTAMP, 'en')).toBe(
      new Intl.DateTimeFormat('en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(TIMESTAMP * 1000)),
    )
  })

  it('falls back to a placeholder for invalid input', () => {
    expect(formatSessionTimestamp(Number.NaN, 'zh-CN')).toBe('—')
    expect(formatSessionTimestamp(-1, 'zh-CN')).toBe('—')
    expect(formatSessionTimestamp(TIMESTAMP, 'zh-CN', 'Invalid/Zone')).toBe('—')
  })
})
