import { useMutation, useQueryClient } from '@tanstack/react-query'
import { accountKeys } from '#/integrations/account/account-keys'
import { normalizeApiError } from '#/integrations/api/api-error'
import { deleteCurrentUserSession } from '#/integrations/api/generated/user/user'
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

  return useMutation({
    mutationFn: (sessionId: string) => deleteCurrentUserSession(sessionId),
    onSuccess: async () => {
      if (userId !== null) {
        await invalidateUserSessionQueries(queryClient, userId)
      }
    },
    onError: async (error) => {
      if (userId === null) {
        return
      }

      if (normalizeApiError(error).code === 'SESSION_NOT_FOUND') {
        await invalidateUserSessionQueries(queryClient, userId)
      }
    },
  })
}

export function useBulkDeleteCurrentUserSessionsMutation(
  userId: string | null,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (ids: string[]): Promise<number> => {
      let deletedCount = 0

      for (const sessionId of ids) {
        try {
          await deleteCurrentUserSession(sessionId)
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
