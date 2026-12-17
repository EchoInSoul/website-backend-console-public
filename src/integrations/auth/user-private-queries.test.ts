import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { authKeys } from './auth-keys'
import {
  clearUserPrivateQueries,
  PRIVATE_QUERY_META,
} from './user-private-queries'

describe('clearUserPrivateQueries', () => {
  it('removes registered feature user-private queries without touching auth keys', async () => {
    const queryClient = new QueryClient()
    const accountKey = accountKeys.currentUserSessionsSummary('user-1')

    queryClient.setQueryDefaults(accountKeys.all, {
      meta: PRIVATE_QUERY_META,
    })
    queryClient.setQueryData(accountKey, { total: 2 })
    queryClient.setQueryData(authKeys.currentUser, { id: 'user-1' })
    queryClient.setQueryData(authKeys.csrf, true)

    await clearUserPrivateQueries(queryClient)

    expect(queryClient.getQueryData(accountKey)).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual({
      id: 'user-1',
    })
    expect(queryClient.getQueryData(authKeys.csrf)).toBe(true)
  })
})
