import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { listCurrentUserSessions } from '#/integrations/api/generated/user/user'
import { clearUserPrivateQueries } from '#/integrations/auth/user-private-queries'
import {
  currentUserSessionsListQueryOptions,
  currentUserSessionsSummaryQueryOptions,
  sessionsKeys,
  useCurrentUserSessionsList,
  useCurrentUserSessionsSummary,
} from './sessions-queries'
import type {
  Session,
  SessionListResponse,
} from '#/integrations/api/generated/model'
import type { ReactNode } from 'react'

vi.mock('#/integrations/api/generated/user/user', () => ({
  listCurrentUserSessions: vi.fn(),
}))

const session: Session = {
  id: 'session-1',
  isCurrent: true,
  createdAt: 1_700_000_000,
  lastActivityAt: 1_700_000_300,
  expiresAt: 1_700_086_400,
  ipAddress: null,
  userAgent: null,
  device: 'MacBook Pro',
  deviceType: 'desktop',
  browser: 'Chrome',
  os: 'macOS',
  location: null,
}

const response: SessionListResponse = {
  data: {
    items: [session],
    total: 23,
    page: 1,
    pageSize: 20,
    totalPages: 2,
  },
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return { queryClient, Wrapper }
}

describe('current user sessions summary query', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests the latest activity summary and unwraps response data', async () => {
    vi.mocked(listCurrentUserSessions).mockResolvedValue(response)
    const { queryClient, Wrapper } = createWrapper()

    const { result } = renderHook(
      () => useCurrentUserSessionsSummary('user-1'),
      { wrapper: Wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(listCurrentUserSessions).toHaveBeenCalledTimes(1)
    expect(listCurrentUserSessions).toHaveBeenCalledWith(
      {
        sortBy: 'lastActivityAt',
        sortOrder: 'desc',
        page: 1,
      },
      { signal: expect.any(AbortSignal) },
    )
    expect(result.current.data).toEqual(response.data)
    expect(result.current.data?.total).toBe(23)
    expect(
      queryClient.getQueryData(
        accountKeys.currentUserSessionsSummary('user-1'),
      ),
    ).toEqual(response.data)
  })

  it('uses a distinct query key per user', () => {
    const userAKey = accountKeys.currentUserSessionsSummary('user-a')
    const userBKey = accountKeys.currentUserSessionsSummary('user-b')

    expect(userAKey).not.toEqual(userBKey)
    expect(userAKey).toContain('user-a')
    expect(userBKey).toContain('user-b')
  })

  it('keeps the summary key distinct from the null-user disabled key', () => {
    expect(currentUserSessionsSummaryQueryOptions('user-1')).toMatchObject({
      queryKey: accountKeys.currentUserSessionsSummary('user-1'),
      enabled: true,
    })
    expect(currentUserSessionsSummaryQueryOptions(null)).toMatchObject({
      queryKey: accountKeys.currentUserSessionsSummary(null),
      enabled: false,
    })
  })

  it('does not fetch when userId is null', () => {
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useCurrentUserSessionsSummary(null), {
      wrapper: Wrapper,
    })

    expect(listCurrentUserSessions).not.toHaveBeenCalled()
    expect(result.current.fetchStatus).toBe('idle')
    expect(result.current.isPending).toBe(true)
  })

  it('surfaces API errors without fabricating empty data', async () => {
    vi.mocked(listCurrentUserSessions).mockRejectedValue(
      new Error('Service unavailable'),
    )
    const { Wrapper } = createWrapper()

    const { result } = renderHook(
      () => useCurrentUserSessionsSummary('user-1'),
      { wrapper: Wrapper },
    )

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.data).toBeUndefined()
    expect(result.current.error).toBeInstanceOf(Error)
  })
})

describe('current user sessions list query', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests the list with exact params and passes the AbortSignal', async () => {
    vi.mocked(listCurrentUserSessions).mockResolvedValue(response)
    const { Wrapper } = createWrapper()
    const search = {
      page: 2,
      sortBy: 'lastActivityAt',
      sortOrder: 'asc',
    } as const

    const { result } = renderHook(
      () => useCurrentUserSessionsList('user-1', search),
      { wrapper: Wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(listCurrentUserSessions).toHaveBeenCalledWith(search, {
      signal: expect.any(AbortSignal),
    })
    expect(result.current.data).toEqual(response.data)
  })

  it('uses an account-prefixed key with userId, page, sortBy and sortOrder', () => {
    const search = {
      page: 2,
      sortBy: 'lastActivityAt',
      sortOrder: 'asc',
    } as const
    const key = sessionsKeys.list('user-1', search)

    expect(key).toEqual([
      ...accountKeys.all,
      'sessions',
      'list',
      'user-1',
      { page: 2, sortBy: 'lastActivityAt', sortOrder: 'asc' },
    ])
    expect(sessionsKeys.list('user-a', search)).not.toEqual(
      sessionsKeys.list('user-b', search),
    )
    expect(sessionsKeys.list('user-1', search)).not.toEqual(
      sessionsKeys.list('user-1', { ...search, page: 1 }),
    )
    expect(sessionsKeys.list('user-1', search)).not.toEqual(
      sessionsKeys.list('user-1', { ...search, sortBy: 'createdAt' }),
    )
    expect(sessionsKeys.list('user-1', search)).not.toEqual(
      sessionsKeys.list('user-1', { ...search, sortOrder: 'desc' }),
    )
  })

  it('disables the query when userId is null', () => {
    const { Wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useCurrentUserSessionsList(null, {
          page: 1,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        }),
      { wrapper: Wrapper },
    )

    expect(listCurrentUserSessions).not.toHaveBeenCalled()
    expect(result.current.fetchStatus).toBe('idle')
    expect(result.current.isPending).toBe(true)
    expect(
      currentUserSessionsListQueryOptions(null, {
        page: 1,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      }),
    ).toMatchObject({ enabled: false })
  })

  it('surfaces list API errors without fabricating empty data', async () => {
    vi.mocked(listCurrentUserSessions).mockRejectedValue(
      new Error('Service unavailable'),
    )
    const { Wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useCurrentUserSessionsList('user-1', {
          page: 1,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        }),
      { wrapper: Wrapper },
    )

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.data).toBeUndefined()
    expect(result.current.error).toBeInstanceOf(Error)
  })

  it('is cleared by clearUserPrivateQueries together with the summary key', () => {
    const queryClient = new QueryClient()
    const listKey = sessionsKeys.list('user-1', {
      page: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    })
    const summaryKey = accountKeys.currentUserSessionsSummary('user-1')

    queryClient.setQueryData(listKey, response.data)
    queryClient.setQueryData(summaryKey, response.data)

    clearUserPrivateQueries(queryClient)

    expect(queryClient.getQueryData(listKey)).toBeUndefined()
    expect(queryClient.getQueryData(summaryKey)).toBeUndefined()
  })
})
