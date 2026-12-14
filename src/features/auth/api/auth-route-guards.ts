import { redirect } from '@tanstack/react-router'
import { isCancelledError } from '@tanstack/react-query'
import {
  hasEstablishedSession,
  markConsoleAccessDeniedNotice,
  markSessionExpiredNotice,
} from '#/integrations/auth/session-notice'
import { csrfSyncQueryOptions, currentUserQueryOptions } from './auth-queries'
import type { QueryClient } from '@tanstack/react-query'

export type SessionStatus =
  'authenticated' | 'unauthenticated' | 'verification-failed'

export type AdminSessionStatus =
  'admin' | 'user' | 'unauthenticated' | 'verification-failed'

const loginRedirect = () => redirect({ to: '/login', replace: true })

export async function getSessionStatus(
  queryClient: QueryClient,
): Promise<SessionStatus> {
  let user

  try {
    user = await queryClient.query({
      ...currentUserQueryOptions,
      staleTime: 0,
    })
  } catch (error) {
    if (isCancelledError(error)) {
      throw error
    }

    return 'verification-failed'
  }

  if (!user) {
    return 'unauthenticated'
  }

  try {
    await queryClient.query(csrfSyncQueryOptions)
  } catch (error) {
    if (isCancelledError(error)) {
      throw error
    }

    return 'verification-failed'
  }

  return 'authenticated'
}

export async function requireAuthenticatedRoute(
  queryClient: QueryClient,
): Promise<void> {
  const status = await getSessionStatus(queryClient)

  if (status === 'unauthenticated' && hasEstablishedSession()) {
    markSessionExpiredNotice()
  }

  if (status !== 'authenticated') {
    throw loginRedirect()
  }
}

export async function getAdminSessionStatus(
  queryClient: QueryClient,
): Promise<AdminSessionStatus> {
  let user

  try {
    user = await queryClient.query({
      ...currentUserQueryOptions,
      staleTime: 0,
    })
  } catch (error) {
    if (isCancelledError(error)) {
      throw error
    }

    return 'verification-failed'
  }

  if (!user) {
    return 'unauthenticated'
  }

  const role: string = user.role

  if (role === 'user') {
    return 'user'
  }

  if (role !== 'admin') {
    return 'verification-failed'
  }

  try {
    await queryClient.query(csrfSyncQueryOptions)
  } catch (error) {
    if (isCancelledError(error)) {
      throw error
    }

    return 'verification-failed'
  }

  return 'admin'
}

export async function requireAdminRoute(
  queryClient: QueryClient,
): Promise<void> {
  const status = await getAdminSessionStatus(queryClient)

  if (status === 'unauthenticated' && hasEstablishedSession()) {
    markSessionExpiredNotice()
  }

  if (status === 'user') {
    markConsoleAccessDeniedNotice()
  }

  if (status !== 'admin') {
    throw loginRedirect()
  }
}
