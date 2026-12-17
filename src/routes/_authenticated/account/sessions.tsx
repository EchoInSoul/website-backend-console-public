import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { DEFAULT_SESSIONS_SEARCH } from '#/features/account/sessions'
import { AccountSessionsPage } from '#/features/account/sessions/pages'
import {
  ListCurrentUserSessionsSortBy,
  ListCurrentUserSessionsSortOrder,
} from '#/integrations/api'
import { parseSearchPage, useCanonicalSearch } from '#/routes/-search-params'
import type { SessionsListSearch } from '#/features/account/sessions'

const SESSION_SORT_BY_VALUES = new Set<string>(
  Object.values(ListCurrentUserSessionsSortBy),
)
const SESSION_SORT_ORDER_VALUES = new Set<string>(
  Object.values(ListCurrentUserSessionsSortOrder),
)

function parseSessionSortBy(value: unknown): SessionsListSearch['sortBy'] {
  return typeof value === 'string' && SESSION_SORT_BY_VALUES.has(value)
    ? (value as SessionsListSearch['sortBy'])
    : DEFAULT_SESSIONS_SEARCH.sortBy
}

function parseSessionSortOrder(
  value: unknown,
): SessionsListSearch['sortOrder'] {
  return typeof value === 'string' && SESSION_SORT_ORDER_VALUES.has(value)
    ? (value as SessionsListSearch['sortOrder'])
    : DEFAULT_SESSIONS_SEARCH.sortOrder
}

function validateSessionsSearch(
  search: Record<string, unknown>,
): SessionsListSearch {
  const page = parseSearchPage(search.page, DEFAULT_SESSIONS_SEARCH.page)
  const sortBy = parseSessionSortBy(search.sortBy)
  const sortOrder = parseSessionSortOrder(search.sortOrder)

  return { page, sortBy, sortOrder }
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
  useCanonicalSearch(validateSessionsSearch, navigate)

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
