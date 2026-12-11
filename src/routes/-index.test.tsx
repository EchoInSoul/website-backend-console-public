import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { currentUserQueryOptions } from '#/features/auth'
import { Route } from './index'
import type { AuthUser } from '#/features/auth'

const user: AuthUser = {
  id: 'user-1',
  username: 'user_name',
  email: 'user@example.com',
  nickname: 'User',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

describe('root auth guard', () => {
  it('redirects unauthenticated users to login', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, null)
    const beforeLoad = Route.options.beforeLoad

    expect(beforeLoad).toBeTypeOf('function')
    await expect(
      beforeLoad?.({ context: { queryClient } } as never),
    ).rejects.toMatchObject({
      options: { to: '/login' },
    })
  })

  it('allows authenticated users to enter the root route', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
    const beforeLoad = Route.options.beforeLoad

    await expect(
      beforeLoad?.({ context: { queryClient } } as never),
    ).resolves.toBeUndefined()
  })
})
