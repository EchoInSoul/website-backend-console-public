export function formatSessionTimestamp(
  unixSeconds: number,
  locale: string,
  timeZone?: string,
): string {
  if (!Number.isFinite(unixSeconds) || unixSeconds < 0) {
    return '—'
  }

  const date = new Date(unixSeconds * 1000)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...(timeZone ? { timeZone } : {}),
    }).format(date)
  } catch {
    return '—'
  }
}
