import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getAdminUser,
  listAdminUsers,
} from '#/integrations/api/generated/admin/admin'
import { customInstance } from '#/integrations/api/orval-mutator'
import {
  adminUserDetailQueryOptions,
  adminUsersKeys,
  adminUsersListQueryOptions,
  useAdminUserDetail,
  useAdminUsersList,
} from './users-queries'
import type * as GeneratedAdminApi from '#/integrations/api/generated/admin/admin'
import type { ReactNode } from 'react'
import type {
  User,
  UserDataResponse,
  UserListResponse,
} from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/orval-mutator', () => ({ customInstance: vi.fn() }))

vi.mock('#/integrations/api/generated/admin/admin', async (importOriginal) => {
  const actual = await importOriginal<typeof GeneratedAdminApi>()

  return {
    ...actual,
    getAdminUser: vi.fn(),
    listAdminUsers: vi.fn(),
  }
})

const user: User = {
  id: 'user-2',
  username: 'neo',
  email: 'neo@example.com',
  nickname: 'Neo',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_100,
}

const listResponse: UserListResponse = {
  data: {
    items: [user],
    total: 23,
    page: 1,
    pageSize: 20,
    totalPages: 2,
  },
}

const detailResponse: UserDataResponse = {
  data: user,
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

describe('admin users list query', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(customInstance).mockImplementation(async (config) => {
      if (config.url === '/api/v1/admin/users' && config.method === 'GET')
        return vi.mocked(listAdminUsers)(
          config.params,
          undefined,
          config.signal as AbortSignal | undefined,
        )
      const match = config.url?.match(/^\/api\/v1\/admin\/users\/([^/]+)$/)
      if (match && config.method === 'GET')
        return vi.mocked(getAdminUser)(
          match[1],
          undefined,
          config.signal as AbortSignal | undefined,
        )
      throw new Error(
        'Unmocked generated request: ' + config.method + ' ' + config.url,
      )
    })
  })

  it('passes normalized params and AbortSignal and unwraps response data', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse)
    const { Wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useAdminUsersList({
          page: 2,
          search: '  neo  ',
          status: 'banned',
        }),
      { wrapper: Wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(listAdminUsers).toHaveBeenCalledWith(
      {
        page: 2,
        pageSize: 20,
        search: 'neo',
        status: 'banned',
      },
      undefined,
      expect.any(AbortSignal),
    )
    expect(result.current.data).toEqual(listResponse.data)
  })

  it('normalizes query keys and keeps different searches isolated', () => {
    expect(adminUsersKeys.list({ page: 1, search: '  neo  ' })).toEqual(
      adminUsersKeys.list({ page: 1, search: 'neo' }),
    )
    expect(adminUsersKeys.list({ page: 1, search: '   ' })).toEqual(
      adminUsersKeys.list({ page: 1 }),
    )
    expect(adminUsersKeys.list({ page: 1 })).not.toEqual(
      adminUsersKeys.list({ page: 2 }),
    )
    expect(adminUsersKeys.list({ page: 1 })).not.toEqual(
      adminUsersKeys.list({ page: 1, status: 'disabled' }),
    )
    expect(adminUsersKeys.list({ page: 1 })).not.toEqual(
      adminUsersKeys.list({ page: 1, search: 'neo' }),
    )
    expect(adminUsersKeys.list({ page: 1 })).toEqual([
      ...adminUsersKeys.lists(),
      { page: 1, pageSize: 20 },
    ])
    expect(adminUsersListQueryOptions({ page: 0 })).toMatchObject({
      queryKey: adminUsersKeys.list({ page: 1 }),
    })
  })

  it('surfaces list errors without fabricating empty data', async () => {
    vi.mocked(listAdminUsers).mockRejectedValue(
      new Error('Service unavailable'),
    )
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAdminUsersList({ page: 1 }), {
      wrapper: Wrapper,
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
  })
})

describe('admin user detail query', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(customInstance).mockImplementation(async (config) => {
      if (config.url === '/api/v1/admin/users' && config.method === 'GET')
        return vi.mocked(listAdminUsers)(
          config.params,
          undefined,
          config.signal as AbortSignal | undefined,
        )
      const match = config.url?.match(/^\/api\/v1\/admin\/users\/([^/]+)$/)
      if (match && config.method === 'GET')
        return vi.mocked(getAdminUser)(
          match[1],
          undefined,
          config.signal as AbortSignal | undefined,
        )
      throw new Error(
        'Unmocked generated request: ' + config.method + ' ' + config.url,
      )
    })
  })

  it('uses a userId-scoped key, passes AbortSignal and unwraps data', async () => {
    vi.mocked(getAdminUser).mockResolvedValue(detailResponse)
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAdminUserDetail(user.id), {
      wrapper: Wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(getAdminUser).toHaveBeenCalledWith(
      user.id,
      undefined,
      expect.any(AbortSignal),
    )
    expect(adminUsersKeys.detail('user-a')).not.toEqual(
      adminUsersKeys.detail('user-b'),
    )
    expect(result.current.data).toEqual(user)
  })

  it('does not fetch when userId is null', () => {
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAdminUserDetail(null), {
      wrapper: Wrapper,
    })

    expect(getAdminUser).not.toHaveBeenCalled()
    expect(result.current.fetchStatus).toBe('idle')
    expect(adminUserDetailQueryOptions(null)).toMatchObject({
      enabled: false,
    })
    expect(adminUserDetailQueryOptions('')).toMatchObject({
      enabled: false,
    })
    expect(adminUserDetailQueryOptions('   ')).toMatchObject({
      enabled: false,
    })
  })

  it('surfaces detail errors', async () => {
    vi.mocked(getAdminUser).mockRejectedValue(new Error('Not found'))
    const { Wrapper } = createWrapper()

    const { result } = renderHook(() => useAdminUserDetail(user.id), {
      wrapper: Wrapper,
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
  })
})
