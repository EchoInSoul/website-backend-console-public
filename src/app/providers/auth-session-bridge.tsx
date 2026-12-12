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

const PUBLIC_PATHS = new Set(['/login', '/register'])

function isCurrentUserRequest(url: string | undefined): boolean {
  return url?.includes('/user/me') ?? false
}

export function AuthSessionBridge() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const navigatingRef = useRef(false)

  useEffect(() => {
    const unsubscribeAuth = subscribeToAuthInvalidation((source) => {
      void queryClient
        .cancelQueries({ queryKey: authKeys.currentUser })
        .catch(() => undefined)
      queryClient.setQueryData(authKeys.currentUser, null)
      queryClient.removeQueries({ queryKey: authKeys.csrf })

      if (isLogoutInProgress()) {
        return
      }

      if (hasEstablishedSession()) {
        markSessionExpiredNotice()
      }

      if (
        isCurrentUserRequest(source.url) ||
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
