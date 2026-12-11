import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchCurrentUser, syncCsrfToken } from './auth-api'

export const authKeys = {
  all: ['auth'] as const,
  currentUser: ['auth', 'current-user'] as const,
  csrf: ['auth', 'csrf'] as const,
}

export const currentUserQueryOptions = queryOptions({
  queryKey: authKeys.currentUser,
  queryFn: fetchCurrentUser,
  retry: false,
})

export function useCurrentUser() {
  return useQuery(currentUserQueryOptions)
}

export function useCsrfSync(enabled: boolean) {
  return useQuery({
    queryKey: authKeys.csrf,
    queryFn: syncCsrfToken,
    enabled,
    retry: false,
    staleTime: Infinity,
  })
}

export function useAuthSession() {
  const userQuery = useCurrentUser()
  const csrfQuery = useCsrfSync(userQuery.data != null)

  return {
    user: userQuery.data ?? null,
    isAuthenticated: userQuery.data != null,
    isPending:
      userQuery.isPending || (userQuery.data != null && csrfQuery.isPending),
    error: userQuery.error,
  }
}
