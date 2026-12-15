import { useEffect, useMemo } from 'react'
import { defaultParseSearch, useLocation } from '@tanstack/react-router'

export type SearchRecord = Record<string, unknown>

type SearchNavigate<T extends object> = (options: {
  search: T
  replace: true
}) => unknown

export function parseSearchPage(value: unknown, fallbackPage = 1): number {
  const numericValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN

  if (!Number.isSafeInteger(numericValue) || numericValue < 1) {
    return fallbackPage
  }

  return numericValue
}

export function hasNonCanonicalSearch<T extends object>(
  search: SearchRecord,
  normalizedSearch: T,
): boolean {
  const normalizedRecord = normalizedSearch as SearchRecord
  const normalizedKeys = new Set(Object.keys(normalizedRecord))

  if (Object.keys(search).some((key) => !normalizedKeys.has(key))) {
    return true
  }

  return Object.keys(search).some(
    (key) => search[key] !== normalizedRecord[key],
  )
}

export function useCanonicalSearch<T extends object>(
  validateSearch: (search: SearchRecord) => T,
  navigate: SearchNavigate<T>,
) {
  const searchStr = useLocation({ select: (location) => location.searchStr })
  const rawSearch = useMemo(
    () => defaultParseSearch(searchStr) as SearchRecord,
    [searchStr],
  )
  const normalizedSearch = useMemo(
    () => validateSearch(rawSearch),
    [rawSearch, validateSearch],
  )
  const shouldNormalizeSearch = hasNonCanonicalSearch(
    rawSearch,
    normalizedSearch,
  )

  useEffect(() => {
    if (!shouldNormalizeSearch) {
      return
    }

    void navigate({
      search: normalizedSearch,
      replace: true,
    })
  }, [navigate, normalizedSearch, shouldNormalizeSearch])
}
