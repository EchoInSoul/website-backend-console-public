export function formatProfileCreatedAt(
  unixSeconds: number,
  locale: string,
  timeZone: string,
): string | null {
  if (!Number.isFinite(unixSeconds) || unixSeconds < 0) {
    return null
  }

  const date = new Date(unixSeconds * 1000)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(date)
  } catch {
    return null
  }
}
