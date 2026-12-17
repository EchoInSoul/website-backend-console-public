import { accountKeys } from '#/integrations/account/account-keys'
import {
  getListCurrentUserSessionsQueryKey,
  getListCurrentUserSessionsQueryOptions,
  useListCurrentUserSessions,
} from '#/integrations/api/generated/user/user'
import { ZodSchemas } from '#/integrations/api'
import { PRIVATE_QUERY_META } from '#/integrations/auth/user-private-queries'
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
    [...getListCurrentUserSessionsQueryKey(), userId] as const,
  list: (userId: string | null, search: SessionsListSearch) =>
    [
      ...getListCurrentUserSessionsQueryKey(),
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
  return getListCurrentUserSessionsQueryOptions(
    currentUserSessionsSummaryParams,
    {
      query: {
        queryKey: accountKeys.currentUserSessionsSummary(userId),
        enabled: userId !== null,
        meta: PRIVATE_QUERY_META,
        select: (response) => response.data,
      },
    },
  )
}

export function useCurrentUserSessionsSummary(userId: string | null) {
  return useListCurrentUserSessions(currentUserSessionsSummaryParams, {
    query: currentUserSessionsSummaryQueryOptions(userId),
  })
}

export function currentUserSessionsListQueryOptions(
  userId: string | null,
  search: SessionsListSearch,
) {
  const params = {
    page: search.page,
    sortBy: search.sortBy,
    sortOrder: search.sortOrder,
  } satisfies ListCurrentUserSessionsParams

  return getListCurrentUserSessionsQueryOptions(params, {
    query: {
      queryKey: sessionsKeys.list(userId, search),
      enabled: userId !== null,
      meta: PRIVATE_QUERY_META,
      select: (response) => response.data,
    },
  })
}

export function useCurrentUserSessionsList(
  userId: string | null,
  search: SessionsListSearch,
) {
  const params = {
    page: search.page,
    sortBy: search.sortBy,
    sortOrder: search.sortOrder,
  } satisfies ListCurrentUserSessionsParams

  return useListCurrentUserSessions(params, {
    query: currentUserSessionsListQueryOptions(userId, search),
  })
}
