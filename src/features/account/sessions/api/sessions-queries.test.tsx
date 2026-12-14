import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accountKeys } from '#/integrations/account/account-keys'
import { listCurrentUserSessions } from '#/integrations/api/generated/user/user'
import {
  currentUserSessionsSummaryQueryOptions,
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
    expect(listCurrentUserSessions).toHaveBeenCalledWith({
      sortBy: 'lastActivityAt',
      sortOrder: 'desc',
      page: 1,
    })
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
