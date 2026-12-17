import { queryOptions, useQuery } from '@tanstack/react-query'
import { authKeys } from '#/integrations/auth/auth-keys'
import { fetchCurrentUser, syncCsrfToken } from './auth-api'

export { authKeys } from '#/integrations/auth/auth-keys'

export const currentUserQueryOptions = queryOptions({
  queryKey: authKeys.currentUser,
  queryFn: ({ signal }) => fetchCurrentUser(signal),
  retry: false,
})

export function useCurrentUser() {
  return useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
}

async function syncCsrfSession(signal: AbortSignal): Promise<true> {
  await syncCsrfToken(signal)

  return true
}

export const csrfSyncQueryOptions = queryOptions({
  queryKey: authKeys.csrf,
  queryFn: ({ signal }) => syncCsrfSession(signal),
  retry: false,
  staleTime: Infinity,
})

export function useCsrfSync(enabled: boolean) {
  return useQuery({
    ...csrfSyncQueryOptions,
    enabled,
  })
}

export function useAuthSession() {
  const userQuery = useCurrentUser()
  const isAuthenticated = userQuery.data != null
  const csrfQuery = useCsrfSync(isAuthenticated)
  const isCsrfPending = isAuthenticated && csrfQuery.isPending

  return {
    user: userQuery.data ?? null,
    isAuthenticated,
    isPending: userQuery.isPending || isCsrfPending,
    isSessionReady:
      userQuery.isSuccess && (!isAuthenticated || csrfQuery.isSuccess),
    csrfError: isAuthenticated ? csrfQuery.error : null,
    error: userQuery.error,
  }
}
