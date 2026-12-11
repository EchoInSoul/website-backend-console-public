import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authKeys } from '#/integrations/auth/auth-keys'
import {
  subscribeToAuthInvalidation,
  subscribeToCsrfTokenCleared,
} from '#/integrations/auth/auth-events'

export function AuthSessionBridge() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const unsubscribeAuth = subscribeToAuthInvalidation(() => {
      void queryClient
        .cancelQueries({ queryKey: authKeys.currentUser })
        .catch(() => undefined)
      queryClient.setQueryData(authKeys.currentUser, null)
      queryClient.removeQueries({ queryKey: authKeys.csrf })
      // Future user-scoped Feature queries must be registered here (or in a
      // shared user-cache registry) when those caches are introduced.
    })
    const unsubscribeCsrf = subscribeToCsrfTokenCleared(() => {
      queryClient.removeQueries({ queryKey: authKeys.csrf })
    })

    return () => {
      unsubscribeAuth()
      unsubscribeCsrf()
    }
  }, [queryClient])

  return null
}
