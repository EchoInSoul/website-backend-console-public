import {
  getGetAdminUserQueryKey,
  getGetAdminUserQueryOptions,
  getListAdminUsersQueryKey,
  getListAdminUsersQueryOptions,
  useGetAdminUser,
  useListAdminUsers,
} from '#/integrations/api/generated/admin/admin'
import { ZodSchemas } from '#/integrations/api'
import { PRIVATE_QUERY_META } from '#/integrations/auth/user-private-queries'
import type {
  ListAdminUsersParams,
  User,
  UserListResponseData,
} from '#/integrations/api'

export const USERS_PAGE_SIZE = ZodSchemas.listAdminUsersQueryPageSizeDefault

export type UsersListStatus = NonNullable<ListAdminUsersParams['status']>

export interface UsersListSearch {
  readonly page: number
  readonly search?: string
  readonly status?: UsersListStatus
}

export const DEFAULT_USERS_SEARCH: UsersListSearch = {
  page: ZodSchemas.listAdminUsersQueryPageDefault,
}

export function normalizeUsersListSearch(
  search: UsersListSearch,
): UsersListSearch {
  const trimmedSearch = search.search?.trim()

  return {
    page:
      Number.isInteger(search.page) && search.page > 0
        ? search.page
        : DEFAULT_USERS_SEARCH.page,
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
  lists: () => getListAdminUsersQueryKey(),
  list: (search: UsersListSearch) =>
    getListAdminUsersQueryKey(toAdminUsersListParams(search)),
  detail: (userId: string | null) => getGetAdminUserQueryKey(userId ?? ''),
}

export function adminUsersListQueryOptions(search: UsersListSearch) {
  const params = toAdminUsersListParams(search)

  return getListAdminUsersQueryOptions<UserListResponseData>(params, {
    query: {
      queryKey: adminUsersKeys.list(search),
      meta: PRIVATE_QUERY_META,
      select: (response) => response.data,
    },
  })
}

export function useAdminUsersList(search: UsersListSearch) {
  const params = toAdminUsersListParams(search)

  return useListAdminUsers(params, {
    query: adminUsersListQueryOptions(search),
  })
}

export function adminUserDetailQueryOptions(userId: string | null) {
  const hasValidUserId = userId !== null && userId.trim() !== ''

  return getGetAdminUserQueryOptions<User>(userId ?? '', {
    query: {
      queryKey: adminUsersKeys.detail(userId),
      enabled: hasValidUserId,
      meta: PRIVATE_QUERY_META,
      select: (response) => response.data,
    },
  })
}

export function useAdminUserDetail(userId: string | null) {
  return useGetAdminUser(userId ?? '', {
    query: adminUserDetailQueryOptions(userId),
  })
}
