import { queryOptions, useQuery } from '@tanstack/react-query'
import { accountKeys } from '#/integrations/account/account-keys'
import { listCurrentUserSessions } from '#/integrations/api/generated/user/user'
import type { ListCurrentUserSessionsParams } from '#/integrations/api/generated/model'

const currentUserSessionsSummaryParams = {
  sortBy: 'lastActivityAt',
  sortOrder: 'desc',
  page: 1,
} satisfies ListCurrentUserSessionsParams

export function currentUserSessionsSummaryQueryOptions(userId: string | null) {
  return queryOptions({
    queryKey: accountKeys.currentUserSessionsSummary(userId),
    queryFn: async () => {
      const response = await listCurrentUserSessions(
        currentUserSessionsSummaryParams,
      )

      return response.data
    },
    enabled: userId !== null,
  })
}

export function useCurrentUserSessionsSummary(userId: string | null) {
  return useQuery(currentUserSessionsSummaryQueryOptions(userId))
}
