import { queryOptions, useQuery } from '@tanstack/react-query'
import { accountKeys } from '#/integrations/account/account-keys'
import { listCurrentUserSessions } from '#/integrations/api/generated/user/user'
import { ZodSchemas } from '#/integrations/api'
import type { ListCurrentUserSessionsParams } from '#/integrations/api'

export const SESSIONS_PAGE_SIZE = 20

export type SessionsListSortBy = NonNullable<
  ListCurrentUserSessionsParams['sortBy']
>
export type SessionsListSortOrder = NonNullable<
  ListCurrentUserSessionsParams['sortOrder']
>

export interface SessionsListSearch {
  readonly page: number
  readonly sortBy: SessionsListSortBy
  readonly sortOrder: SessionsListSortOrder
}

export const DEFAULT_SESSIONS_SEARCH: SessionsListSearch = {
  page: ZodSchemas.listCurrentUserSessionsQueryPageDefault,
  sortBy: ZodSchemas.listCurrentUserSessionsQuerySortByDefault,
  sortOrder: ZodSchemas.listCurrentUserSessionsQuerySortOrderDefault,
}

export const sessionsKeys = {
  lists: (userId: string | null) =>
    [...accountKeys.all, 'sessions', 'list', userId] as const,
  list: (userId: string | null, search: SessionsListSearch) =>
    [
      ...accountKeys.all,
      'sessions',
      'list',
      userId,
      {
        page: search.page,
        sortBy: search.sortBy,
        sortOrder: search.sortOrder,
      },
    ] as const,
}

const currentUserSessionsSummaryParams = {
  sortBy: 'lastActivityAt',
  sortOrder: 'desc',
  page: 1,
} satisfies ListCurrentUserSessionsParams

export function currentUserSessionsSummaryQueryOptions(userId: string | null) {
  return queryOptions({
    queryKey: accountKeys.currentUserSessionsSummary(userId),
    queryFn: async ({ signal }) => {
      const response = await listCurrentUserSessions(
        currentUserSessionsSummaryParams,
        { signal },
      )

      return response.data
    },
    enabled: userId !== null,
  })
}

export function useCurrentUserSessionsSummary(userId: string | null) {
  return useQuery(currentUserSessionsSummaryQueryOptions(userId))
}

export function currentUserSessionsListQueryOptions(
  userId: string | null,
  search: SessionsListSearch,
) {
  return queryOptions({
    queryKey: sessionsKeys.list(userId, search),
    queryFn: async ({ signal }) => {
      const response = await listCurrentUserSessions(
        {
          page: search.page,
          sortBy: search.sortBy,
          sortOrder: search.sortOrder,
        },
        { signal },
      )

      return response.data
    },
    enabled: userId !== null,
  })
}

export function useCurrentUserSessionsList(
  userId: string | null,
  search: SessionsListSearch,
) {
  return useQuery(currentUserSessionsListQueryOptions(userId, search))
}
