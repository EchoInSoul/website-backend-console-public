import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { DEFAULT_SESSIONS_SEARCH } from '#/features/account/sessions'
import { AccountSessionsPage } from '#/features/account/sessions/pages'
import { parseSearchPage, useCanonicalSearch } from '#/routes/-search-params'
import type { SessionsListSearch } from '#/features/account/sessions'

function validateSessionsSearch(
  search: Record<string, unknown>,
): SessionsListSearch {
  const page = parseSearchPage(search.page, DEFAULT_SESSIONS_SEARCH.page)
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
