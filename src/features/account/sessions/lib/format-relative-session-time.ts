const relativeTimeFormatters = new Map<string, Intl.RelativeTimeFormat>()

const MINUTE_SECONDS = 60
const HOUR_SECONDS = 60 * MINUTE_SECONDS
const DAY_SECONDS = 24 * HOUR_SECONDS

function getRelativeTimeFormatter(locale: string) {
  let formatter = relativeTimeFormatters.get(locale)

  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
    relativeTimeFormatters.set(locale, formatter)
  }

  return formatter
}

/**
 * Formats a Unix-seconds session timestamp relative to `now` in milliseconds.
 */
export function formatRelativeSessionTime(
  unixSeconds: number,
  locale: string,
  now: number = Date.now(),
) {
  const relativeTimeFormatter = getRelativeTimeFormatter(locale)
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
