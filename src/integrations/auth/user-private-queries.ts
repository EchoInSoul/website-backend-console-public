import { accountKeys } from '#/integrations/account/account-keys'
import type { QueryClient } from '@tanstack/react-query'

// Feature-owned user-private query roots cleared at auth lifecycle boundaries.
// Auth keys keep their existing cleanup paths; register shared roots here.
const userPrivateQueryKeys = [accountKeys.all] as const

export function clearUserPrivateQueries(queryClient: QueryClient) {
  for (const queryKey of userPrivateQueryKeys) {
    queryClient.removeQueries({ queryKey })
  }
}
