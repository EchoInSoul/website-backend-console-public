import { redirect } from '@tanstack/react-router'
import { normalizeApiError } from '#/integrations/api/api-error'
import { csrfSyncQueryOptions, currentUserQueryOptions } from './auth-queries'
import type { AuthUser } from './auth-api'
import type { QueryClient } from '@tanstack/react-query'

export type GuestRouteResult = 'allowed' | 'network-error'

export async function requireAuthenticatedRoute(
  queryClient: QueryClient,
): Promise<void> {
  const user = await queryClient.ensureQueryData(currentUserQueryOptions)

  if (!user) {
    throw redirect({ to: '/login', replace: true })
  }

  try {
    await queryClient.ensureQueryData(csrfSyncQueryOptions)
  } catch (error) {
    const apiError = normalizeApiError(error)

    if (apiError.status === 401 && apiError.code === 'AUTH_REQUIRED') {
      throw redirect({ to: '/login', replace: true })
    }

    throw error
  }
}

export async function requireGuestRoute(
  queryClient: QueryClient,
): Promise<GuestRouteResult> {
  let user: AuthUser | null | undefined

  try {
    user = await queryClient.ensureQueryData(currentUserQueryOptions)
  } catch (error) {
    if (normalizeApiError(error).status === undefined) {
      return 'network-error'
    }

    throw error
  }

  if (user) {
    throw redirect({ to: '/', replace: true })
  }

  return 'allowed'
}
