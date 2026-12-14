import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { deleteCurrentUserSession } from '#/integrations/api/generated/user/user'
import { sessionsKeys } from './sessions-queries'
import { useDeleteCurrentUserSessionMutation } from './sessions-mutations'
import type { ReactNode } from 'react'

vi.mock('#/integrations/api/generated/user/user', () => ({
  deleteCurrentUserSession: vi.fn(),
}))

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
})
