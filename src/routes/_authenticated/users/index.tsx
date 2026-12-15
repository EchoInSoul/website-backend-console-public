import { useCallback, useEffect } from 'react'
import {
  createFileRoute,
  defaultParseSearch,
  stripSearchParams,
  useLocation,
} from '@tanstack/react-router'
import { DEFAULT_USERS_SEARCH, USERS_MAX_PAGE } from '#/features/admin/users'
import { UsersPage } from '#/features/admin/users/pages'
import { ListAdminUsersStatus } from '#/integrations/api/generated/model'
import type { UsersListSearch, UsersListStatus } from '#/features/admin/users'

const USERS_LIST_STATUS_VALUES = new Set<string>(
  Object.values(ListAdminUsersStatus),
)

function parseUsersPage(value: unknown): number {
  const numericValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN

  if (
    !Number.isInteger(numericValue) ||
    numericValue < 1 ||
    numericValue > USERS_MAX_PAGE
  ) {
    return DEFAULT_USERS_SEARCH.page
  }

  return numericValue
}

function parseUsersSearchValue(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }

  const trimmed = value.trim()

  if (!trimmed || trimmed.length > 100) {
    return undefined
  }

  return trimmed
}

function parseUsersStatus(value: unknown): UsersListStatus | undefined {
  return typeof value === 'string' && USERS_LIST_STATUS_VALUES.has(value)
    ? (value as UsersListStatus)
    : undefined
}

function validateUsersSearch(search: Record<string, unknown>): UsersListSearch {
  const parsedSearch = parseUsersSearchValue(search.search)
  const status = parseUsersStatus(search.status)

  return {
    page: parseUsersPage(search.page),
    ...(parsedSearch ? { search: parsedSearch } : {}),
    ...(status ? { status } : {}),
  }
}

function hasNonCanonicalSearch(
  search: Record<string, unknown>,
  normalized: UsersListSearch,
) {
  const allowedKeys = new Set(['page', 'search', 'status'])

  if (Object.keys(search).some((key) => !allowedKeys.has(key))) {
    return true
  }

  return (
    ('page' in search && search.page !== normalized.page) ||
    ('search' in search && search.search !== normalized.search) ||
    ('status' in search && search.status !== normalized.status)
  )
}

export const Route = createFileRoute('/_authenticated/users/')({
  validateSearch: validateUsersSearch,
  search: {
    middlewares: [stripSearchParams(DEFAULT_USERS_SEARCH)],
  },
  component: UsersRoute,
})

function UsersRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const searchStr = useLocation({ select: (location) => location.searchStr })
  const rawSearch = defaultParseSearch(searchStr) as Record<string, unknown>
  const normalizedRawSearch = validateUsersSearch(rawSearch)
  const shouldNormalizeSearch = hasNonCanonicalSearch(
    rawSearch,
    normalizedRawSearch,
  )

  useEffect(() => {
    if (!shouldNormalizeSearch) {
      return
    }

    void navigate({
      search: normalizedRawSearch,
      replace: true,
    })
  }, [navigate, normalizedRawSearch, shouldNormalizeSearch])

  const handlePageChange = useCallback(
    (page: number) => {
      void navigate({ search: (previous) => ({ ...previous, page }) })
    },
    [navigate],
  )

  const handleSearchChange = useCallback(
    (nextSearch: string | undefined) => {
      void navigate({
        search: (previous) => ({
          ...previous,
          search: nextSearch,
          page: 1,
        }),
      })
    },
    [navigate],
  )

  const handleStatusChange = useCallback(
    (nextStatus: UsersListStatus | undefined) => {
      void navigate({
        search: (previous) => ({
          ...previous,
          status: nextStatus,
          page: 1,
        }),
      })
    },
    [navigate],
  )

  return (
    <UsersPage
      page={search.page}
      search={search.search}
      status={search.status}
      onPageChange={handlePageChange}
      onSearchChange={handleSearchChange}
      onStatusChange={handleStatusChange}
    />
  )
}
