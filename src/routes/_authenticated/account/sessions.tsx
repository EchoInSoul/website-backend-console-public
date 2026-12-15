import { useEffect } from 'react'
import {
  createFileRoute,
  defaultParseSearch,
  stripSearchParams,
  useLocation,
} from '@tanstack/react-router'
import {
  DEFAULT_SESSIONS_SEARCH,
  SESSIONS_MAX_PAGE,
} from '#/features/account/sessions'
import { AccountSessionsPage } from '#/features/account/sessions/pages'
import type { SessionsListSearch } from '#/features/account/sessions'

function parsePage(value: unknown): number {
  const numericValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN

  if (
    !Number.isInteger(numericValue) ||
    numericValue < 1 ||
    numericValue > SESSIONS_MAX_PAGE
  ) {
    return DEFAULT_SESSIONS_SEARCH.page
  }

  return numericValue
}

function validateSessionsSearch(
  search: Record<string, unknown>,
): SessionsListSearch {
  const page = parsePage(search.page)
  const sortBy =
    search.sortBy === 'createdAt' || search.sortBy === 'lastActivityAt'
      ? search.sortBy
      : DEFAULT_SESSIONS_SEARCH.sortBy
  const sortOrder =
    search.sortOrder === 'asc' || search.sortOrder === 'desc'
      ? search.sortOrder
      : DEFAULT_SESSIONS_SEARCH.sortOrder

  return { page, sortBy, sortOrder }
}

function hasNonCanonicalSearch(
  search: Record<string, unknown>,
  normalized: SessionsListSearch,
) {
  const allowedKeys = new Set(['page', 'sortBy', 'sortOrder'])

  if (Object.keys(search).some((key) => !allowedKeys.has(key))) {
    return true
  }

  return (
    ('page' in search && search.page !== normalized.page) ||
    ('sortBy' in search && search.sortBy !== normalized.sortBy) ||
    ('sortOrder' in search && search.sortOrder !== normalized.sortOrder)
  )
}

export const Route = createFileRoute('/_authenticated/account/sessions')({
  validateSearch: validateSessionsSearch,
  search: {
    middlewares: [stripSearchParams(DEFAULT_SESSIONS_SEARCH)],
  },
  component: AccountSessionsRoute,
})

function AccountSessionsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const searchStr = useLocation({ select: (location) => location.searchStr })
  const rawSearch = defaultParseSearch(searchStr) as Record<string, unknown>
  const normalizedRawSearch = validateSessionsSearch(rawSearch)
  const shouldNormalizeSearch = hasNonCanonicalSearch(
    rawSearch,
    normalizedRawSearch,
  )

  useEffect(() => {
    if (!shouldNormalizeSearch) {
      return
    }

    void navigate({
      search: {
        page: normalizedRawSearch.page,
        sortBy: normalizedRawSearch.sortBy,
        sortOrder: normalizedRawSearch.sortOrder,
      },
      replace: true,
    })
  }, [
    navigate,
    normalizedRawSearch.page,
    normalizedRawSearch.sortBy,
    normalizedRawSearch.sortOrder,
    shouldNormalizeSearch,
  ])

  return (
    <AccountSessionsPage
      page={search.page}
      sortBy={search.sortBy}
      sortOrder={search.sortOrder}
      onPageChange={(page) => {
        void navigate({ search: (previous) => ({ ...previous, page }) })
      }}
      onSortChange={(sortBy, sortOrder) => {
        void navigate({
          search: (previous) => ({ ...previous, sortBy, sortOrder, page: 1 }),
        })
      }}
    />
  )
}
