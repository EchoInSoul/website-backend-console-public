const relativeTimeFormatter = new Intl.RelativeTimeFormat('zh-CN', {
  numeric: 'auto',
})

const MINUTE_SECONDS = 60
const HOUR_SECONDS = 60 * MINUTE_SECONDS
const DAY_SECONDS = 24 * HOUR_SECONDS

/**
 * Formats a Unix-seconds session timestamp relative to `now` in milliseconds.
 */
export function formatRelativeSessionTime(
  unixSeconds: number,
  now: number = Date.now(),
) {
  const diffSeconds = unixSeconds - Math.trunc(now / 1000)
  const absSeconds = Math.abs(diffSeconds)

  if (absSeconds < MINUTE_SECONDS) {
    return relativeTimeFormatter.format(0, 'second')
  }

  if (absSeconds < HOUR_SECONDS) {
    return relativeTimeFormatter.format(
      Math.trunc(diffSeconds / MINUTE_SECONDS),
      'minute',
    )
  }

  if (absSeconds < DAY_SECONDS) {
    return relativeTimeFormatter.format(
      Math.trunc(diffSeconds / HOUR_SECONDS),
      'hour',
    )
  }

  return relativeTimeFormatter.format(
    Math.trunc(diffSeconds / DAY_SECONDS),
    'day',
  )
}
