import { useEffect, useRef } from 'react'
import { useRouter } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { authKeys } from '#/integrations/auth/auth-keys'
import {
  subscribeToAuthInvalidation,
  subscribeToCsrfTokenCleared,
} from '#/integrations/auth/auth-events'
import {
  hasEstablishedSession,
  isLogoutInProgress,
  markSessionExpiredNotice,
} from '#/integrations/auth/session-notice'
import { clearUserPrivateQueries } from '#/integrations/auth/user-private-queries'

const PUBLIC_PATHS = new Set(['/login', '/register'])

export function AuthSessionBridge() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const navigatingRef = useRef(false)

  useEffect(() => {
    const unsubscribeAuth = subscribeToAuthInvalidation((source) => {
      clearUserPrivateQueries(queryClient)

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

    return () => {
      unsubscribeAuth()
      unsubscribeCsrf()
    }
  }, [queryClient, router])

  return null
}
