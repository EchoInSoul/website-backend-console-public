import { useMutation, useQueryClient } from '@tanstack/react-query'
import { accountKeys } from '#/integrations/account/account-keys'
import { normalizeApiError } from '#/integrations/api/api-error'
import {
  getDeleteCurrentUserSessionMutationKey,
  useDeleteCurrentUserSession,
} from '#/integrations/api/generated/user/user'
import { sessionsKeys } from './sessions-queries'
import type { QueryClient } from '@tanstack/react-query'

function invalidateUserSessionQueries(
  queryClient: QueryClient,
  userId: string,
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: sessionsKeys.lists(userId) }),
    queryClient.invalidateQueries({
      queryKey: accountKeys.currentUserSessionsSummary(userId),
    }),
  ])
}

export function useDeleteCurrentUserSessionMutation(userId: string | null) {
  const queryClient = useQueryClient()
  const mutation = useDeleteCurrentUserSession({
    mutation: {
      onSuccess: async () => {
        if (userId !== null) {
          await invalidateUserSessionQueries(queryClient, userId)
        }
      },
      onError: async (error) => {
        if (
          userId !== null &&
          normalizeApiError(error).code === 'SESSION_NOT_FOUND'
        ) {
          await invalidateUserSessionQueries(queryClient, userId)
        }
      },
    },
  })

  return {
    ...mutation,
    mutateAsync: (sessionId: string) => mutation.mutateAsync({ sessionId }),
  }
}

export function useBulkDeleteCurrentUserSessionsMutation(
  userId: string | null,
) {
  const queryClient = useQueryClient()
  const deleteMutation = useDeleteCurrentUserSession({
    mutation: {},
  })

  return useMutation({
    mutationKey: [...getDeleteCurrentUserSessionMutationKey(), 'bulk'],
    mutationFn: async (ids: string[]): Promise<number> => {
      let deletedCount = 0

      for (const sessionId of ids) {
        try {
          await deleteMutation.mutateAsync({ sessionId })
          deletedCount += 1
        } catch (error) {
          if (normalizeApiError(error).code === 'SESSION_NOT_FOUND') {
            continue
          }

          throw error
        }
      }

      return deletedCount
    },
    onSuccess: async () => {
      if (userId !== null) {
        await invalidateUserSessionQueries(queryClient, userId)
      }
    },
  })
}
