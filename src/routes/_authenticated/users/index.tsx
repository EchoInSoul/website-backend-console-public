import { useCallback } from 'react'
import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { DEFAULT_USERS_SEARCH } from '#/features/admin/users'
import { UsersPage } from '#/features/admin/users/pages'
import { ListAdminUsersStatus, ZodSchemas } from '#/integrations/api'
import { parseSearchPage, useCanonicalSearch } from '#/routes/-search-params'
import type { UsersListSearch, UsersListStatus } from '#/features/admin/users'

const USERS_LIST_STATUS_VALUES = new Set<string>(
  Object.values(ListAdminUsersStatus),
)

function parseUsersSearchValue(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }

  const trimmed = value.trim()

  if (!trimmed || trimmed.length > ZodSchemas.listAdminUsersQuerySearchMax) {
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
    page: parseSearchPage(search.page, DEFAULT_USERS_SEARCH.page),
    ...(parsedSearch ? { search: parsedSearch } : {}),
    ...(status ? { status } : {}),
  }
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
  useCanonicalSearch(validateUsersSearch, navigate)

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
