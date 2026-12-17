import { useEffect, useRef } from 'react'
import { useRouter } from '@tanstack/react-router'
import { hashKey, useQueryClient } from '@tanstack/react-query'
import { authKeys } from '#/integrations/auth/auth-keys'
import {
  subscribeToAuthInvalidation,
  subscribeToCsrfTokenCleared,
  subscribeToRoleForbidden,
} from '#/integrations/auth/auth-events'
import {
  hasEstablishedSession,
  isLogoutInProgress,
  markConsoleAccessDeniedNotice,
  markSessionExpiredNotice,
} from '#/integrations/auth/session-notice'
import { clearCsrfToken } from '#/integrations/auth/csrf-token'
import { clearUserPrivateQueries } from '#/integrations/auth/user-private-queries'

const PUBLIC_PATHS = new Set(['/login', '/register'])

function isAdminUserData(data: unknown): boolean {
  return (
    typeof data === 'object' &&
    data !== null &&
    'role' in data &&
    (data as { role?: unknown }).role === 'admin'
  )
}

export function AuthSessionBridge() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const navigatingRef = useRef(false)
  const roleForbiddenHandledRef = useRef(false)
  const adminVerificationStartedAfterRoleForbiddenRef = useRef(false)

  useEffect(() => {
    const currentUserQueryHash = hashKey(authKeys.currentUser)

    const unsubscribeAuth = subscribeToAuthInvalidation((source) => {
      void clearUserPrivateQueries(queryClient)

      if (source.kind === 'current-user') {
        queryClient.removeQueries({ queryKey: authKeys.csrf })
        return
      }

      queryClient.setQueryData(authKeys.currentUser, null)
      queryClient.removeQueries({ queryKey: authKeys.csrf })

      if (source.kind === 'logout' || isLogoutInProgress()) {
        return
      }

      if (hasEstablishedSession()) {
        markSessionExpiredNotice()
      }

      if (
        PUBLIC_PATHS.has(router.state.location.pathname) ||
        navigatingRef.current
      ) {
        return
      }

      navigatingRef.current = true
      void router.navigate({ to: '/login', replace: true }).finally(() => {
        navigatingRef.current = false
      })
    })
    const unsubscribeCsrf = subscribeToCsrfTokenCleared(() => {
      queryClient.removeQueries({ queryKey: authKeys.csrf })
    })
    const unsubscribeRoleForbidden = subscribeToRoleForbidden(() => {
      if (roleForbiddenHandledRef.current) {
        return
      }

      roleForbiddenHandledRef.current = true
      adminVerificationStartedAfterRoleForbiddenRef.current = false

      markConsoleAccessDeniedNotice()
      // Increment the session generation so cached admin route checks and
      // in-flight requests are invalidated, then let the public route re-sync
      // the CSRF token for the still-valid session.
      clearCsrfToken()
      queryClient.removeQueries({ queryKey: authKeys.csrf, exact: true })

      navigatingRef.current = true
      void (async () => {
        await clearUserPrivateQueries(queryClient)
        await queryClient.cancelQueries({
          queryKey: authKeys.currentUser,
          exact: true,
        })
        queryClient.removeQueries({
          queryKey: authKeys.currentUser,
          exact: true,
        })
        await router.navigate({ to: '/login', replace: true })
      })().finally(() => {
        navigatingRef.current = false
      })
    })
    const unsubscribeQueryCache = queryClient
      .getQueryCache()
      .subscribe((event) => {
        if (event.type === 'removed') {
          if (event.query.queryHash === currentUserQueryHash) {
            adminVerificationStartedAfterRoleForbiddenRef.current = false
          }
          return
        }

        if (
          event.type !== 'updated' ||
          event.query.queryHash !== currentUserQueryHash
        ) {
          return
        }

        const { action, query } = event

        if (action.type === 'fetch') {
          if (roleForbiddenHandledRef.current) {
            adminVerificationStartedAfterRoleForbiddenRef.current = true
          }
          return
        }

        if (action.type === 'success') {
          if (action.manual === true) {
            return
          }

          if (adminVerificationStartedAfterRoleForbiddenRef.current) {
            adminVerificationStartedAfterRoleForbiddenRef.current = false

            if (isAdminUserData(query.state.data)) {
              roleForbiddenHandledRef.current = false
            }
          }
          return
        }

        if (action.type === 'error') {
          adminVerificationStartedAfterRoleForbiddenRef.current = false
          return
        }

        if (query.state.fetchStatus === 'idle') {
          adminVerificationStartedAfterRoleForbiddenRef.current = false
        }
      })

    return () => {
      unsubscribeAuth()
      unsubscribeCsrf()
      unsubscribeRoleForbidden()
      unsubscribeQueryCache()
    }
  }, [queryClient, router])

  return null
}
