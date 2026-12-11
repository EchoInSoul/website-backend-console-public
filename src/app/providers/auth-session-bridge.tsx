import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authKeys } from '#/integrations/auth/auth-keys'
import { subscribeToAuthInvalidation } from '#/integrations/auth/auth-events'

export function AuthSessionBridge() {
  const queryClient = useQueryClient()

  useEffect(
    () =>
      subscribeToAuthInvalidation(() => {
        void queryClient.cancelQueries({ queryKey: authKeys.currentUser })
        queryClient.setQueryData(authKeys.currentUser, null)
        queryClient.removeQueries({ queryKey: authKeys.csrf })
        // Future user-scoped Feature queries must be registered here (or in a
        // shared user-cache registry) when those caches are introduced.
      }),
    [queryClient],
  )

  return null
}
