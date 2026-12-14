import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import {
  getCurrentUser,
  listCurrentUserSessions,
} from '#/integrations/api/generated/user/user'
import { authKeys } from '#/integrations/auth/auth-keys'
import { clearSessionEstablished } from '#/integrations/auth/session-notice'
import { ProfileSettingsPage } from './profile-settings-page'
import type {
  Session,
  SessionListResponse,
  User,
  UserResponse,
} from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/user/user', () => ({
  getCurrentUser: vi.fn(),
  listCurrentUserSessions: vi.fn(),
}))

const NOW_MS = 1_700_000_000_000
const NOW_SECONDS = NOW_MS / 1000

const user: User = {
  id: 'user-1',
  username: 'zhang_san',
  email: 'zhang@example.com',
  nickname: '张三',
  avatar: null,
  role: 'admin',
  status: 'active',
  createdAt: NOW_SECONDS - 1_000_000,
  updatedAt: NOW_SECONDS - 1_000_000,
}

const session: Session = {
  id: 'session-1',
  isCurrent: true,
  createdAt: NOW_SECONDS - 3600,
  lastActivityAt: NOW_SECONDS - 120,
  expiresAt: NOW_SECONDS + 3600,
  ipAddress: null,
  userAgent: null,
  device: 'MacBook Pro',
  deviceType: 'desktop',
  browser: 'Chrome',
  os: 'macOS',
  location: null,
}

type ImageMode = 'load' | 'error'

let imageMode: ImageMode = 'load'

class MockImage {
  complete = true
  crossOrigin: string | null = null
  naturalWidth = imageMode === 'load' ? 1 : 0
  referrerPolicy = ''

  addEventListener() {}
  removeEventListener() {}
  set src(_value: string) {}
}

function stubImage(mode: ImageMode) {
  imageMode = mode
  vi.stubGlobal('Image', MockImage)
}

function sessionsResponse(
  overrides: Partial<SessionListResponse['data']> = {},
): SessionListResponse {
  return {
    data: {
      items: [session],
      total: 23,
      page: 1,
      pageSize: 20,
      totalPages: 2,
      ...overrides,
    },
  }
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage() {
  const queryClient = createQueryClient()
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ProfileSettingsPage />
    </QueryClientProvider>,
  )
  const header = view.container.querySelector('header')

  if (!header) {
    throw new Error('Profile header was not rendered.')
  }

  return { ...view, queryClient, header }
}

function currentUserResponse(currentUser: User = user): UserResponse {
  return { data: { user: currentUser } }
}

describe('ProfileSettingsPage', () => {
  const originalBaseUrl = axiosInstance.defaults.baseURL

  beforeEach(() => {
    vi.clearAllMocks()
    clearSessionEstablished()
    axiosInstance.defaults.baseURL = 'https://api.example.com'
    stubImage('load')
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS)
  })

  afterEach(() => {
    cleanup()
    clearSessionEstablished()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('renders the current user and session summary in the header', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )

    expect(within(header).getByText('zhang@example.com')).toBeInTheDocument()
    expect(within(header).getByText('管理员')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(header).getByText('23 个有效会话')).toBeInTheDocument(),
    )
    expect(within(header).getByText('2分钟前')).toBeInTheDocument()
    expect(listCurrentUserSessions).toHaveBeenCalledWith({
      sortBy: 'lastActivityAt',
      sortOrder: 'desc',
      page: 1,
    })

    expect(within(header).queryByText('示例角色')).not.toBeInTheDocument()
    expect(screen.getByText('示例角色')).toBeInTheDocument()
  })

  it('resolves a root-relative avatar URL against the API origin', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse({
        ...user,
        avatar: {
          mediaId: 'media-1',
          url: ' /storage/avatars/zhang.png ',
        },
      }),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        header.querySelector('[data-slot="avatar-image"]'),
      ).toBeInTheDocument(),
    )

    expect(header.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
      'src',
      'https://api.example.com/storage/avatars/zhang.png',
    )
    expect(
      header.querySelector('[data-slot="avatar-fallback"]'),
    ).not.toBeInTheDocument()
  })

  it('shows the avatar fallback when no avatar is available', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )

    expect(
      header.querySelector('[data-slot="avatar-image"]'),
    ).not.toBeInTheDocument()
    expect(
      header.querySelector('[data-slot="avatar-fallback"]'),
    ).toBeInTheDocument()
  })

  it('falls back when the avatar image fails to load', async () => {
    stubImage('error')
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse({
        ...user,
        avatar: {
          mediaId: 'media-1',
          url: '/storage/avatars/zhang.png',
        },
      }),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        header.querySelector('[data-slot="avatar-image"]'),
      ).not.toBeInTheDocument(),
    )

    expect(
      header.querySelector('[data-slot="avatar-fallback"]'),
    ).toBeInTheDocument()
  })

  it('shows a loading placeholder and keeps sessions disabled while the user is pending', () => {
    vi.mocked(getCurrentUser).mockReturnValue(
      new Promise<UserResponse>(() => {}),
    )
    const { header } = renderPage()

    expect(within(header).getAllByText('加载中…')).toHaveLength(3)
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
  })

  it('shows account unavailable and keeps sessions disabled when the user query fails', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(
      new Error('Service unavailable'),
    )
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('账户信息暂不可用')).toBeInTheDocument(),
    )

    expect(within(header).getAllByText('会话信息暂不可用')).toHaveLength(2)
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
  })

  it('renders the unauthenticated fallback without starting sessions', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue({
      isAxiosError: true,
      message: 'Authentication required',
      response: {
        status: 401,
        data: {
          error: {
            code: 'AUTH_REQUIRED',
            message: 'Authentication required',
          },
        },
      },
    })
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('未登录')).toBeInTheDocument(),
    )
    expect(within(header).getAllByText('会话信息暂不可用')).toHaveLength(2)
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
  })

  it('does not start sessions when a later user refetch fails with cached data', async () => {
    vi.mocked(getCurrentUser).mockResolvedValueOnce(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header, queryClient } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('23 个有效会话')).toBeInTheDocument(),
    )
    expect(listCurrentUserSessions).toHaveBeenCalledTimes(1)

    vi.mocked(getCurrentUser).mockRejectedValueOnce(
      new Error('Service unavailable'),
    )

    await act(() =>
      queryClient.invalidateQueries({ queryKey: authKeys.currentUser }),
    )

    await waitFor(() =>
      expect(within(header).getByText('账户信息暂不可用')).toBeInTheDocument(),
    )

    expect(within(header).getAllByText('会话信息暂不可用')).toHaveLength(2)
    expect(listCurrentUserSessions).toHaveBeenCalledTimes(1)
  })

  it('shows loading placeholders while sessions are pending', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockReturnValue(
      new Promise<SessionListResponse>(() => {}),
    )
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )

    expect(within(header).getAllByText('加载中…')).toHaveLength(2)
  })

  it('renders zero sessions and no recent activity', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse({ ...user, role: 'user' }),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({ items: [], total: 0, totalPages: 0 }),
    )
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('普通用户')).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(within(header).getByText('0 个有效会话')).toBeInTheDocument(),
    )

    expect(within(header).getByText('暂无活动记录')).toBeInTheDocument()
  })

  it('keeps the left user info when sessions fail', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockRejectedValue(
      new Error('Service unavailable'),
    )
    const { header } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(within(header).getAllByText('会话信息暂不可用')).toHaveLength(2),
    )

    expect(within(header).queryByText('2分钟前')).not.toBeInTheDocument()
  })
})
