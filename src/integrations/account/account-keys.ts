import { getListCurrentUserSessionsQueryKey } from '#/integrations/api/generated/user/user'

const currentUserSessionsSummaryParams = {
  sortBy: 'lastActivityAt',
  sortOrder: 'desc',
  page: 1,
} as const

export const accountKeys = {
  all: getListCurrentUserSessionsQueryKey(),
  currentUserSessionsSummary: (userId: string | null) =>
    [
      ...getListCurrentUserSessionsQueryKey(),
      userId,
      currentUserSessionsSummaryParams,
    ] as const,
}
