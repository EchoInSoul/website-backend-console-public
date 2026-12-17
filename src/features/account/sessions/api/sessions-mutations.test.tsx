import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { deleteCurrentUserSession } from '#/integrations/api/generated/user/user'
import { customInstance } from '#/integrations/api/orval-mutator'
import { sessionsKeys } from './sessions-queries'
import {
  useBulkDeleteCurrentUserSessionsMutation,
  useDeleteCurrentUserSessionMutation,
} from './sessions-mutations'
import type * as GeneratedUserApi from '#/integrations/api/generated/user/user'
import type { ReactNode } from 'react'

vi.mock('#/integrations/api/orval-mutator', () => ({ customInstance: vi.fn() }))

vi.mock('#/integrations/api/generated/user/user', async (importOriginal) => {
  const actual = await importOriginal<typeof GeneratedUserApi>()

  return {
    ...actual,
    deleteCurrentUserSession: vi.fn(),
  }
})

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return { queryClient, Wrapper }
}

function axiosError(status: number, code: string) {
  return {
    isAxiosError: true,
    message: code,
    response: {
      status,
      data: {
        error: {
          code,
          message: code,
        },
      },
    },
  }
}

describe('session mutations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(customInstance).mockImplementation(async (config) => {
      const match = config.url?.match(
        /^\/api\/v1\/user\/me\/sessions\/([^/]+)$/,
      )
      if (match && config.method === 'DELETE')
        return vi.mocked(deleteCurrentUserSession)(match[1])
      throw new Error(
        'Unmocked generated request: ' + config.method + ' ' + config.url,
      )
    })
  })

  it('deletes a session and invalidates the list and summary queries', async () => {
    vi.mocked(deleteCurrentUserSession).mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () => useDeleteCurrentUserSessionMutation('user-1'),
      { wrapper: Wrapper },
    )

    await act(() => result.current.mutateAsync('session-1'))

    expect(deleteCurrentUserSession).toHaveBeenCalledWith('session-1')
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: sessionsKeys.lists('user-1'),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: accountKeys.currentUserSessionsSummary('user-1'),
    })
  })

  it('invalidates the list and summary when the session no longer exists', async () => {
    vi.mocked(deleteCurrentUserSession).mockRejectedValue(
      axiosError(404, 'SESSION_NOT_FOUND'),
    )
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () => useDeleteCurrentUserSessionMutation('user-1'),
      { wrapper: Wrapper },
    )

    await expect(
      act(() => result.current.mutateAsync('session-1')),
    ).rejects.toMatchObject({ message: 'SESSION_NOT_FOUND' })

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: sessionsKeys.lists('user-1'),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: accountKeys.currentUserSessionsSummary('user-1'),
    })
  })

  it('does not invalidate cached queries for ordinary delete failures', async () => {
    vi.mocked(deleteCurrentUserSession).mockRejectedValue(
      axiosError(503, 'DATABASE_UNAVAILABLE'),
    )
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () => useDeleteCurrentUserSessionMutation('user-1'),
      { wrapper: Wrapper },
    )

    await expect(
      act(() => result.current.mutateAsync('session-1')),
    ).rejects.toMatchObject({ message: 'DATABASE_UNAVAILABLE' })

    expect(invalidateSpy).not.toHaveBeenCalled()
  })

  it('does not invalidate when there is no current user', async () => {
    vi.mocked(deleteCurrentUserSession).mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () => useDeleteCurrentUserSessionMutation(null),
      { wrapper: Wrapper },
    )

    await act(() => result.current.mutateAsync('session-1'))

    expect(invalidateSpy).not.toHaveBeenCalled()
  })

  it('bulk deletes sessions through the current-user endpoint and invalidates cached queries', async () => {
    vi.mocked(deleteCurrentUserSession).mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () => useBulkDeleteCurrentUserSessionsMutation('user-1'),
      { wrapper: Wrapper },
    )
    let deletedCount: number | undefined

    await act(async () => {
      deletedCount = await result.current.mutateAsync(['s1', 's2'])
    })

    expect(deletedCount).toBe(2)
    expect(deleteCurrentUserSession).toHaveBeenNthCalledWith(1, 's1')
    expect(deleteCurrentUserSession).toHaveBeenNthCalledWith(2, 's2')
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: sessionsKeys.lists('user-1'),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: accountKeys.currentUserSessionsSummary('user-1'),
    })
  })

  it('ignores already-deleted sessions and counts only successful deletions', async () => {
    vi.mocked(deleteCurrentUserSession)
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(axiosError(404, 'SESSION_NOT_FOUND'))
    const { Wrapper } = createWrapper()
    const { result } = renderHook(
      () => useBulkDeleteCurrentUserSessionsMutation('user-1'),
      { wrapper: Wrapper },
    )
    let deletedCount: number | undefined

    await act(async () => {
      deletedCount = await result.current.mutateAsync(['s1', 's2'])
    })

    expect(deletedCount).toBe(1)
    expect(deleteCurrentUserSession).toHaveBeenCalledTimes(2)
  })

  it('does not invalidate cached queries for bulk delete without a current user', async () => {
    vi.mocked(deleteCurrentUserSession).mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () => useBulkDeleteCurrentUserSessionsMutation(null),
      { wrapper: Wrapper },
    )

    await act(() => result.current.mutateAsync(['s1']))

    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
