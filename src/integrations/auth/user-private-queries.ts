import type { Query, QueryClient } from '@tanstack/react-query'

export const PRIVATE_QUERY_META = {
  authScope: 'private',
} as const

function isPrivateQuery(query: Query): boolean {
  return query.meta?.authScope === PRIVATE_QUERY_META.authScope
}

export function clearUserPrivateQueries(
  queryClient: QueryClient,
): Promise<void> {
  const cancellation = queryClient.cancelQueries({ predicate: isPrivateQuery })
  queryClient.removeQueries({ predicate: isPrivateQuery })

  return cancellation.then(() => undefined)
}
