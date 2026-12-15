import { queryOptions, useQuery } from '@tanstack/react-query'
import {
  getAdminUser,
  listAdminUsers,
} from '#/integrations/api/generated/admin/admin'
import type {
  ListAdminUsersParams,
  User,
  UserListResponseData,
} from '#/integrations/api/generated/model'

export const USERS_PAGE_SIZE = 20
export const USERS_MAX_PAGE = 501

export type UsersListStatus = NonNullable<ListAdminUsersParams['status']>

export interface UsersListSearch {
  readonly page: number
  readonly search?: string
  readonly status?: UsersListStatus
}

export const DEFAULT_USERS_SEARCH: UsersListSearch = {
  page: 1,
}

export function normalizeUsersListSearch(
  search: UsersListSearch,
): UsersListSearch {
  const trimmedSearch = search.search?.trim()

  return {
    page: Number.isInteger(search.page) && search.page > 0 ? search.page : 1,
    ...(trimmedSearch ? { search: trimmedSearch } : {}),
    ...(search.status ? { status: search.status } : {}),
  }
}

function toAdminUsersListParams(search: UsersListSearch): ListAdminUsersParams {
  const normalizedSearch = normalizeUsersListSearch(search)

  return {
    page: normalizedSearch.page,
    pageSize: USERS_PAGE_SIZE,
    ...(normalizedSearch.search ? { search: normalizedSearch.search } : {}),
    ...(normalizedSearch.status ? { status: normalizedSearch.status } : {}),
  }
}

export const adminUsersKeys = {
  all: ['admin', 'users'] as const,
  lists: () => [...adminUsersKeys.all, 'list'] as const,
  list: (search: UsersListSearch) =>
    [...adminUsersKeys.lists(), toAdminUsersListParams(search)] as const,
  details: () => [...adminUsersKeys.all, 'detail'] as const,
  detail: (userId: string | null) =>
    [...adminUsersKeys.details(), userId] as const,
}

export function adminUsersListQueryOptions(search: UsersListSearch) {
  const normalizedSearch = normalizeUsersListSearch(search)

  return queryOptions({
    queryKey: adminUsersKeys.list(normalizedSearch),
    queryFn: async ({ signal }): Promise<UserListResponseData> => {
      const params = toAdminUsersListParams(normalizedSearch)
      const response = await listAdminUsers(params, { signal })

      return response.data
    },
  })
}

export function useAdminUsersList(search: UsersListSearch) {
  return useQuery(adminUsersListQueryOptions(search))
}

export function adminUserDetailQueryOptions(userId: string | null) {
  const hasValidUserId = userId !== null && userId.trim() !== ''

  return queryOptions({
    queryKey: adminUsersKeys.detail(userId),
    queryFn: async ({ signal }): Promise<User> => {
      if (!userId || userId.trim() === '') {
        throw new Error('A userId is required to load admin user detail.')
      }

      const response = await getAdminUser(userId, { signal })

      return response.data
    },
    enabled: hasValidUserId,
  })
}

export function useAdminUserDetail(userId: string | null) {
  return useQuery(adminUserDetailQueryOptions(userId))
}
