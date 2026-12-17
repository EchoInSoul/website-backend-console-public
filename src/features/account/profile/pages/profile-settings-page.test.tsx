import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { axiosInstance } from '#/integrations/api/axios-instance'
import {
  deleteCurrentUserAvatar,
  getCurrentUser,
  listCurrentUserSessions,
  updateCurrentUser,
  uploadCurrentUserAvatar,
} from '#/integrations/api/generated/user/user'
import { authKeys } from '#/integrations/auth/auth-keys'
import { clearSessionEstablished } from '#/integrations/auth/session-notice'
import { initI18n } from '#/integrations/i18n/i18n'
import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { ProfileSettingsPage } from './profile-settings-page'
import type {
  Session,
  SessionListResponse,
  User,
  UserResponse,
} from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/user/user', async () => {
  const { useMutation, useQuery } = await import('@tanstack/react-query')

  const mockDeleteCurrentUserAvatar = vi.fn()
  const mockGetCurrentUser = vi.fn()
  const mockListCurrentUserSessions = vi.fn()
  const mockUpdateCurrentUser = vi.fn()
  const mockUploadCurrentUserAvatar = vi.fn()

  const getGetCurrentUserQueryKey = () => ['getCurrentUser'] as const
  const getGetCurrentUserQueryOptions = (options?: { query?: object }) => ({
    queryKey: getGetCurrentUserQueryKey(),
    queryFn: () => mockGetCurrentUser(),
    ...(options?.query as object),
  })
  const getGetCsrfTokenQueryKey = () => ['getCsrfToken'] as const
  const getGetCsrfTokenQueryOptions = () => ({
    queryKey: getGetCsrfTokenQueryKey(),
    queryFn: () => Promise.resolve({ data: { csrfToken: 'test-token' } }),
  })
  const getListCurrentUserSessionsQueryKey = (params?: unknown) =>
    ['current-user-sessions', params] as const
  const getListCurrentUserSessionsQueryOptions = (
    params?: unknown,
    options?: { query?: object },
  ) => ({
    queryKey: getListCurrentUserSessionsQueryKey(params),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      mockListCurrentUserSessions(params, { signal }),
    ...(options?.query as object),
  })

  function useListCurrentUserSessions(
    params?: unknown,
    options?: { query?: object },
  ) {
    return useQuery(
      getListCurrentUserSessionsQueryOptions(params, options) as never,
    )
  }

  function useUpdateCurrentUser(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { data: never }) =>
        mockUpdateCurrentUser(variables.data),
      ...(options?.mutation as object),
    })
  }

  function useUploadCurrentUserAvatar(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { data: never }) =>
        mockUploadCurrentUserAvatar(variables.data),
      ...(options?.mutation as object),
    })
  }

  function useDeleteCurrentUserAvatar(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: () => mockDeleteCurrentUserAvatar(),
      ...(options?.mutation as object),
    })
  }

  return {
    deleteCurrentUserAvatar: mockDeleteCurrentUserAvatar,
    getCurrentUser: mockGetCurrentUser,
    getGetCsrfTokenQueryKey,
    getGetCsrfTokenQueryOptions,
    getGetCurrentUserQueryKey,
    getGetCurrentUserQueryOptions,
    getListCurrentUserSessionsQueryKey,
    getListCurrentUserSessionsQueryOptions,
    listCurrentUserSessions: mockListCurrentUserSessions,
    updateCurrentUser: mockUpdateCurrentUser,
    uploadCurrentUserAvatar: mockUploadCurrentUserAvatar,
    useDeleteCurrentUserAvatar,
    useListCurrentUserSessions,
    useUpdateCurrentUser,
    useUploadCurrentUserAvatar,
  }
})

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
  },
}))

const NOW_MS = 1_700_000_000_000
const NOW_SECONDS = NOW_MS / 1000
const CREATED_AT = NOW_SECONDS - 1_000_000

const user: User = {
  id: 'user-1',
  username: 'zhang_san',
  email: 'zhang@example.com',
  nickname: '张三',
  avatar: null,
  role: 'admin',
  status: 'active',
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
}

const userWithAvatar: User = {
  ...user,
  avatar: {
    mediaId: 'media-old',
    url: '/storage/avatars/old.png',
  },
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

function stubResizeObserver() {
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserver {
      disconnect = vi.fn()
      observe = vi.fn()
      unobserve = vi.fn()
    },
  )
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

function currentUserResponse(currentUser: User = user): UserResponse {
  return { data: { user: currentUser } }
}

function updateUserResponse(currentUser: User): UserResponse {
  return { data: { user: currentUser } }
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function renderPage() {
  const queryClient = createQueryClient()
  const view = render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <ProfileSettingsPage />
      </LocaleProvider>
    </QueryClientProvider>,
  )
  const header = view.container.querySelector('header')
  const card = view.container.querySelector(
    '[data-slot="settings-card-content"]',
  )

  if (!header || !card) {
    throw new Error('Profile header or basic info card was not rendered.')
  }

  return {
    ...view,
    queryClient,
    header,
    card: card as HTMLElement,
  }
}

function getFileInput(card: HTMLElement) {
  const input = card.querySelector<HTMLInputElement>('input[type="file"]')

  if (!input) {
    throw new Error('Avatar file input was not rendered.')
  }

  return input
}

function axiosError(status: number, code: string, details?: unknown) {
  return {
    isAxiosError: true,
    message: code,
    response: {
      status,
      data: {
        error: {
          code,
          message: code,
          ...(details === undefined ? {} : { details }),
        },
      },
    },
  }
}

describe('ProfileSettingsPage', () => {
  const originalBaseUrl = axiosInstance.defaults.baseURL
  const originalLocale = window.localStorage.getItem('console-locale')
  const originalResolvedOptions = Intl.DateTimeFormat.prototype.resolvedOptions

  beforeEach(async () => {
    vi.clearAllMocks()
    clearSessionEstablished()
    window.localStorage.setItem('console-locale', 'zh-CN')
    await initI18n('zh-CN')
    axiosInstance.defaults.baseURL = 'https://api.example.com'
    stubImage('load')
    stubResizeObserver()
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS)
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      ...originalResolvedOptions.call(new Intl.DateTimeFormat('zh-CN')),
      timeZone: 'Asia/Singapore',
    })
  })

  afterEach(() => {
    cleanup()
    clearSessionEstablished()
    if (originalLocale === null) {
      window.localStorage.removeItem('console-locale')
    } else {
      window.localStorage.setItem('console-locale', originalLocale)
    }
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('renders real basic info card values without demo placeholders', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    expect(within(card).getByText('zhang_sa…')).toBeInTheDocument()
    expect(card.querySelector('[data-slot="avatar"]')).toHaveClass(
      'select-none',
    )
    expect(within(card).getByText('管理员')).toBeInTheDocument()
    expect(within(card).getByText('2023年11月3日 16:26')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: '个人资料' }),
    ).toHaveClass('sr-only')
    expect(
      screen.getByRole('heading', { level: 2, name: '个人资料' }),
    ).toHaveClass('select-none', 'font-medium')
    expect(
      screen
        .getByRole('heading', { level: 1, name: '个人资料' })
        .closest('header'),
    ).toHaveClass('mb-14')
    expect(within(card).getByText('昵称')).toBeInTheDocument()
    expect(within(card).getByText('用户名')).toBeInTheDocument()
    expect(within(card).getByText('头像')).toBeInTheDocument()
    expect(within(card).getByText('角色')).toBeInTheDocument()
    expect(within(card).getByText('注册时间')).toBeInTheDocument()
    expect(
      within(card).queryByRole('textbox', { name: '昵称' }),
    ).not.toBeInTheDocument()
    expect(
      within(card).getByRole('button', { name: '编辑昵称' }),
    ).toBeInTheDocument()
    expect(within(card).queryByText('示例用户')).not.toBeInTheDocument()
    expect(within(card).queryByText('user_placeholder')).not.toBeInTheDocument()
    expect(within(card).queryByText('示例角色')).not.toBeInTheDocument()
    expect(within(card).queryByText('2026-01-01 09:00')).not.toBeInTheDocument()
  })

  it('truncates the username and copies the full username to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      'clipboard',
    )
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      await waitFor(() =>
        expect(within(card).getByText('zhang_sa…')).toBeInTheDocument(),
      )

      expect(within(card).queryByText('zhang_san')).not.toBeInTheDocument()
      expect(
        within(card).getByRole('button', { name: '复制用户名' }),
      ).toBeInTheDocument()

      await userEventInstance.click(
        within(card).getByRole('button', { name: '复制用户名' }),
      )

      await waitFor(() => expect(writeText).toHaveBeenCalledWith('zhang_san'))
      expect(toast.success).toHaveBeenCalledWith('用户名已复制。')
    } finally {
      if (clipboardDescriptor) {
        Object.defineProperty(navigator, 'clipboard', clipboardDescriptor)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('renders the current user and session summary in the header', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )

    expect(header.querySelector('[data-slot="avatar"]')).toHaveClass(
      'select-none',
    )
    expect(
      header.querySelector('[data-slot="settings-page-header-left-heading"]'),
    ).toHaveClass('select-none')
    expect(within(header).getByText('zhang@example.com')).toBeInTheDocument()
    expect(within(header).getByText('管理员')).toBeInTheDocument()
    const headerTitles = header.querySelectorAll(
      '[data-slot="settings-page-header-right-item-title"]',
    )
    expect(headerTitles).toHaveLength(2)
    headerTitles.forEach((title) => expect(title).toHaveClass('select-none'))
    await waitFor(() =>
      expect(within(header).getByText('23 个有效会话')).toBeInTheDocument(),
    )
    expect(within(header).getByText('2分钟前')).toBeInTheDocument()
    expect(listCurrentUserSessions).toHaveBeenCalledWith(
      {
        sortBy: 'lastActivityAt',
        sortOrder: 'desc',
        page: 1,
      },
      { signal: expect.any(AbortSignal) },
    )
    expect(within(header).queryByText('示例角色')).not.toBeInTheDocument()
    expect(within(card).getByText('张三')).toBeInTheDocument()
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
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        header.querySelector('[data-slot="avatar-image"]'),
      ).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        card.querySelector('[data-slot="avatar-image"]'),
      ).toBeInTheDocument(),
    )

    expect(header.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
      'src',
      'https://api.example.com/storage/avatars/zhang.png',
    )
    expect(card.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
      'src',
      'https://api.example.com/storage/avatars/zhang.png',
    )
  })

  it('shows the avatar fallback when no avatar is available', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('张三')).toBeInTheDocument(),
    )

    expect(
      header.querySelector('[data-slot="avatar-image"]'),
    ).not.toBeInTheDocument()
    expect(
      card.querySelector('[data-slot="avatar-image"]'),
    ).not.toBeInTheDocument()
    expect(
      header.querySelector('[data-slot="avatar-fallback"]'),
    ).toBeInTheDocument()
    expect(
      card.querySelector('[data-slot="avatar-fallback"]'),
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
    const { header, card } = renderPage()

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
    expect(
      card.querySelector('[data-slot="avatar-image"]'),
    ).not.toBeInTheDocument()
    expect(
      card.querySelector('[data-slot="avatar-fallback"]'),
    ).toBeInTheDocument()
  })

  it('shows loading placeholders while the user query is pending', () => {
    vi.mocked(getCurrentUser).mockReturnValue(
      new Promise<UserResponse>(() => {}),
    )
    const { header, card } = renderPage()

    expect(within(header).getAllByText('加载中…')).toHaveLength(3)
    expect(within(card).getAllByText('加载中…')).toHaveLength(4)
    expect(
      within(card).queryByRole('button', { name: '编辑昵称' }),
    ).not.toBeInTheDocument()
    expect(
      within(card).queryByRole('textbox', { name: '昵称' }),
    ).not.toBeInTheDocument()
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
    expect(within(card).queryByText('示例用户')).not.toBeInTheDocument()
  })

  it('shows account unavailable and keeps sessions disabled when the user query fails', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(
      new Error('Service unavailable'),
    )
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('账户信息暂不可用')).toBeInTheDocument(),
    )

    expect(within(header).getAllByText('会话信息暂不可用')).toHaveLength(2)
    expect(within(card).getAllByText('暂不可用')).toHaveLength(4)
    expect(
      within(card).queryByRole('button', { name: '编辑昵称' }),
    ).not.toBeInTheDocument()
    expect(
      within(card).queryByRole('textbox', { name: '昵称' }),
    ).not.toBeInTheDocument()
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
  })

  it('renders the unauthenticated fallback without starting sessions', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(
      axiosError(401, 'AUTH_REQUIRED'),
    )
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('未登录')).toBeInTheDocument(),
    )
    expect(within(header).getAllByText('会话信息暂不可用')).toHaveLength(2)
    expect(within(card).getAllByText('暂不可用')).toHaveLength(4)
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
  })

  it('does not offer nickname editing without a user', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(
      axiosError(401, 'AUTH_REQUIRED'),
    )
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('未登录')).toBeInTheDocument(),
    )

    expect(
      within(card).queryByRole('button', { name: '编辑昵称' }),
    ).not.toBeInTheDocument()
    expect(
      within(card).queryByRole('textbox', { name: '昵称' }),
    ).not.toBeInTheDocument()
    expect(updateCurrentUser).not.toHaveBeenCalled()
  })

  it('shows the latest nickname from a user refetch', async () => {
    vi.mocked(getCurrentUser)
      .mockResolvedValueOnce(currentUserResponse())
      .mockResolvedValueOnce(currentUserResponse({ ...user, nickname: '李四' }))
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card, queryClient } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    await act(() =>
      queryClient.invalidateQueries({ queryKey: authKeys.currentUser }),
    )

    await waitFor(() =>
      expect(within(card).getByText('李四')).toBeInTheDocument(),
    )
    expect(within(card).queryByText('张三')).not.toBeInTheDocument()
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
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(header).getByText('普通用户')).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(within(header).getByText('0 个有效会话')).toBeInTheDocument(),
    )

    expect(within(header).getByText('暂无活动记录')).toBeInTheDocument()
    expect(within(card).getByText('普通用户')).toBeInTheDocument()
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

  it('edits and saves the nickname through the edit dialog', async () => {
    const updatedUser: User = { ...user, nickname: '李四' }
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(updateCurrentUser).mockResolvedValue(
      updateUserResponse(updatedUser),
    )
    const { header, card, queryClient } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: '编辑昵称' }),
    ).toBeInTheDocument()
    const input = within(dialog).getByLabelText('昵称')
    expect(input).toHaveValue('张三')
    await userEventInstance.clear(input)
    await userEventInstance.type(input, '李四')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '保存' }),
    )

    await waitFor(() =>
      expect(updateCurrentUser).toHaveBeenCalledWith({ nickname: '李四' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    expect(within(card).getByText('李四')).toBeInTheDocument()
    expect(within(header).getByText('李四')).toBeInTheDocument()
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
    expect(toast.success).toHaveBeenCalledWith('昵称已保存。')
  })

  it('closes the nickname edit dialog without saving when cancelled', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const dialog = await screen.findByRole('dialog')
    const input = within(dialog).getByLabelText('昵称')
    await userEventInstance.clear(input)
    await userEventInstance.type(input, '李四')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '取消' }),
    )

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(updateCurrentUser).not.toHaveBeenCalled()
    expect(within(card).getByText('张三')).toBeInTheDocument()

    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const reopenedDialog = await screen.findByRole('dialog')
    expect(within(reopenedDialog).getByLabelText('昵称')).toHaveValue('张三')
  })

  it('keeps the nickname draft when user data refreshes while the dialog is open', async () => {
    vi.mocked(getCurrentUser)
      .mockResolvedValueOnce(currentUserResponse())
      .mockResolvedValueOnce(currentUserResponse({ ...user, nickname: '李四' }))
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card, queryClient } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const dialog = await screen.findByRole('dialog')
    const input = within(dialog).getByLabelText('昵称')
    await userEventInstance.clear(input)
    await userEventInstance.type(input, '王五')

    await act(() =>
      queryClient.invalidateQueries({ queryKey: authKeys.currentUser }),
    )

    await waitFor(() =>
      expect(within(card).getByText('李四')).toBeInTheDocument(),
    )
    expect(within(dialog).getByLabelText('昵称')).toHaveValue('王五')

    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '取消' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const reopenedDialog = await screen.findByRole('dialog')
    expect(within(reopenedDialog).getByLabelText('昵称')).toHaveValue('李四')
  })

  it('shows an inline error for a server nickname VALIDATION_ERROR without touching the cache', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(updateCurrentUser).mockRejectedValue(
      axiosError(400, 'VALIDATION_ERROR', [
        { field: 'nickname', code: 'CUSTOM', message: 'invalid nickname' },
      ]),
    )
    const { card, queryClient } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )
    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const dialog = await screen.findByRole('dialog')
    const input = within(dialog).getByLabelText('昵称')
    await userEventInstance.clear(input)
    await userEventInstance.type(input, '李四')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '保存' }),
    )

    expect(
      await within(dialog).findByText('昵称为 2-20 个字符'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('昵称')).toHaveValue('李四')
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(user)
    expect(toast.info).not.toHaveBeenCalled()
  })

  it('shows an inline error for a locally invalid nickname without saving', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )
    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const dialog = await screen.findByRole('dialog')
    const input = within(dialog).getByLabelText('昵称')
    await userEventInstance.clear(input)
    await userEventInstance.type(input, 'A')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '保存' }),
    )

    expect(
      await within(dialog).findByText('昵称为 2-20 个字符'),
    ).toBeInTheDocument()
    expect(updateCurrentUser).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows the edit nickname tooltip on hover', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    const editButton = within(card).getByRole('button', { name: '编辑昵称' })
    await userEventInstance.hover(editButton)

    expect(await screen.findByRole('tooltip')).toHaveTextContent('编辑昵称')
  })

  it('shows the edit nickname tooltip while the edit button is disabled', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(uploadCurrentUserAvatar).mockReturnValue(
      new Promise<UserResponse>(() => {}),
    )
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), { target: { files: [file] } })
    await waitFor(() =>
      expect(uploadCurrentUserAvatar).toHaveBeenCalledTimes(1),
    )

    const editButton = within(card).getByRole('button', { name: '编辑昵称' })
    expect(editButton).toBeDisabled()
    const tooltipTarget = editButton.parentElement

    if (!tooltipTarget) {
      throw new Error('Nickname edit tooltip target was not rendered.')
    }

    await userEventInstance.hover(tooltipTarget)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('编辑昵称')
  })

  it('uploads an avatar directly and updates the cache', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const updatedUser: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(uploadCurrentUserAvatar).mockResolvedValue(
      updateUserResponse(updatedUser),
    )
    const { card, queryClient } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), { target: { files: [file] } })

    await waitFor(() =>
      expect(uploadCurrentUserAvatar).toHaveBeenCalledWith({ file }),
    )
    expect(updateCurrentUser).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(
        card.querySelector('[data-slot="avatar-image"]'),
      ).toBeInTheDocument(),
    )

    expect(card.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
      'src',
      'https://api.example.com/storage/avatars/avatar.png',
    )
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
    expect(toast.success).toHaveBeenCalledWith('头像已更新。')
  })

  it('blocks unsupported and oversized avatar files before upload', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), {
      target: {
        files: [new File(['x'], 'avatar.txt', { type: 'text/plain' })],
      },
    })

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        '请选择 JPEG、PNG、GIF 或 WebP 图片。',
      ),
    )
    expect(uploadCurrentUserAvatar).not.toHaveBeenCalled()

    const oversized = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      'oversized.png',
      { type: 'image/png' },
    )

    fireEvent.change(getFileInput(card), {
      target: { files: [oversized] },
    })

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('图片大小不能超过 2 MiB。'),
    )
    expect(uploadCurrentUserAvatar).not.toHaveBeenCalled()
  })

  it('keeps the old avatar and cache when avatar upload fails', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(uploadCurrentUserAvatar).mockRejectedValue(
      axiosError(400, 'AVATAR_INVALID'),
    )
    const { card, queryClient } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), { target: { files: [file] } })

    await waitFor(() =>
      expect(uploadCurrentUserAvatar).toHaveBeenCalledWith({ file }),
    )
    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        '所选头像媒体不可用，请重新选择并上传有效图片。',
      ),
    )

    expect(card.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
      'src',
      'https://api.example.com/storage/avatars/old.png',
    )
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(
      userWithAvatar,
    )
  })

  it('refreshes the current user on an avatar conflict and reports it', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(getCurrentUser)
      .mockResolvedValueOnce(currentUserResponse(userWithAvatar))
      .mockResolvedValueOnce(currentUserResponse(userWithAvatar))
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(uploadCurrentUserAvatar).mockRejectedValue(
      axiosError(409, 'AVATAR_CONFLICT'),
    )
    const { card } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), { target: { files: [file] } })

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        '头像已在其他位置更新，已刷新最新资料，请确认后重试。',
      ),
    )
    expect(getCurrentUser).toHaveBeenCalledTimes(2)
  })

  it('shows the avatar edit tooltip and menu with remove disabled when there is no avatar', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    expect(
      within(card).queryByRole('button', { name: '更换头像' }),
    ).not.toBeInTheDocument()
    expect(
      within(card).queryByRole('button', { name: '移除头像' }),
    ).not.toBeInTheDocument()

    const editButton = within(card).getByRole('button', { name: '编辑头像' })
    await userEventInstance.hover(editButton)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('编辑头像')

    await userEventInstance.click(editButton)

    expect(
      await screen.findByRole('menuitem', { name: '更换头像' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: '移除头像' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('opens the avatar file picker from the change avatar menu item', async () => {
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined)
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑头像' }),
    )
    await userEventInstance.click(
      await screen.findByRole('menuitem', { name: '更换头像' }),
    )

    expect(clickSpy).toHaveBeenCalledTimes(1)
  })

  it('removes the avatar after confirmation and updates the cache', async () => {
    const updatedUser: User = { ...user, avatar: null }
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserAvatar).mockResolvedValue(undefined)
    const { card, queryClient } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )
    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑头像' }),
    )
    await userEventInstance.click(
      await screen.findByRole('menuitem', { name: '移除头像' }),
    )

    const dialog = await screen.findByRole('alertdialog')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '移除头像' }),
    )

    await waitFor(() => expect(deleteCurrentUserAvatar).toHaveBeenCalledWith())
    await waitFor(() =>
      expect(
        card.querySelector('[data-slot="avatar-image"]'),
      ).not.toBeInTheDocument(),
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
    expect(toast.success).toHaveBeenCalledWith('头像已移除。')
  })

  it('keeps the persisted avatar when removal fails', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserAvatar).mockRejectedValue(
      axiosError(503, 'DATABASE_UNAVAILABLE'),
    )
    const { card, queryClient } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )
    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑头像' }),
    )
    await userEventInstance.click(
      await screen.findByRole('menuitem', { name: '移除头像' }),
    )

    const dialog = await screen.findByRole('alertdialog')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '移除头像' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('服务暂不可用，请稍后重试。'),
    )
    expect(card.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
      'src',
      'https://api.example.com/storage/avatars/old.png',
    )
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(
      userWithAvatar,
    )
  })

  it('locks other profile writes while a nickname save is pending', async () => {
    let resolveUpdate!: (response: UserResponse) => void
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(updateCurrentUser).mockReturnValue(
      new Promise<UserResponse>((resolve) => {
        resolveUpdate = resolve
      }),
    )
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )
    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑昵称' }),
    )
    const dialog = await screen.findByRole('dialog')
    const input = within(dialog).getByLabelText('昵称')
    await userEventInstance.clear(input)
    await userEventInstance.type(input, '李四')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '保存' }),
    )

    await waitFor(() => expect(updateCurrentUser).toHaveBeenCalledTimes(1))
    expect(input).toBeDisabled()
    expect(
      within(dialog).getByRole('button', { name: '保存中…' }),
    ).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: '取消' })).toBeDisabled()

    expect(
      within(card).getByRole('button', { name: '编辑头像', hidden: true }),
    ).toBeDisabled()
    expect(getFileInput(card)).toBeDisabled()

    fireEvent.change(getFileInput(card), { target: { files: [file] } })
    expect(uploadCurrentUserAvatar).not.toHaveBeenCalled()

    await act(async () => {
      resolveUpdate(updateUserResponse({ ...userWithAvatar, nickname: '李四' }))
    })

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(within(card).getByText('李四')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: '编辑昵称' })).toBeEnabled()
  })

  it('keeps the profile write lock across avatar upload', async () => {
    let resolveUpload!: (response: UserResponse) => void
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const updatedUser: User = {
      ...userWithAvatar,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(uploadCurrentUserAvatar).mockReturnValue(
      new Promise<UserResponse>((resolve) => {
        resolveUpload = resolve
      }),
    )
    const { card } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), { target: { files: [file] } })

    await waitFor(() =>
      expect(uploadCurrentUserAvatar).toHaveBeenCalledTimes(1),
    )
    expect(
      within(card).getByRole('button', { name: '编辑昵称', hidden: true }),
    ).toBeDisabled()
    expect(
      within(card).getByRole('button', { name: '编辑头像' }),
    ).toBeDisabled()
    expect(getFileInput(card)).toBeDisabled()

    await act(async () => {
      resolveUpload(updateUserResponse(updatedUser))
    })
    await waitFor(() =>
      expect(card.querySelector('[data-slot="avatar-image"]')).toHaveAttribute(
        'src',
        'https://api.example.com/storage/avatars/avatar.png',
      ),
    )
    await waitFor(() =>
      expect(
        within(card).getByRole('button', { name: '编辑昵称' }),
      ).toBeEnabled(),
    )
  })

  it('locks other profile writes while avatar removal is pending', async () => {
    let resolveDelete!: () => void
    vi.mocked(getCurrentUser).mockResolvedValue(
      currentUserResponse(userWithAvatar),
    )
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserAvatar).mockReturnValue(
      new Promise<void>((resolve) => {
        resolveDelete = resolve
      }),
    )
    const { card } = renderPage()
    const userEventInstance = userEvent.setup()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )
    await userEventInstance.click(
      within(card).getByRole('button', { name: '编辑头像' }),
    )
    await userEventInstance.click(
      await screen.findByRole('menuitem', { name: '移除头像' }),
    )

    const dialog = await screen.findByRole('alertdialog')
    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '移除头像' }),
    )

    await waitFor(() => expect(deleteCurrentUserAvatar).toHaveBeenCalledWith())
    expect(
      within(card).getByRole('button', { name: '编辑昵称', hidden: true }),
    ).toBeDisabled()
    expect(
      within(card).getByRole('button', { name: '编辑头像', hidden: true }),
    ).toBeDisabled()
    expect(getFileInput(card)).toBeDisabled()

    await act(async () => {
      resolveDelete()
    })

    await waitFor(() =>
      expect(
        within(card).getByRole('button', { name: '编辑昵称' }),
      ).toBeEnabled(),
    )
  })

  it('allows an avatar file exactly at the 2 MiB frontend limit', async () => {
    const file = new File(
      [new Uint8Array(2 * 1024 * 1024)],
      'exact-limit.png',
      { type: 'image/png' },
    )
    const updatedUser: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(uploadCurrentUserAvatar).mockResolvedValue(
      updateUserResponse(updatedUser),
    )
    const { card } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('张三')).toBeInTheDocument(),
    )

    fireEvent.change(getFileInput(card), { target: { files: [file] } })

    await waitFor(() =>
      expect(uploadCurrentUserAvatar).toHaveBeenCalledWith({ file }),
    )
  })

  it('renders the profile page in English without mixed-language card text', async () => {
    window.localStorage.setItem('console-locale', 'en')
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const { header, card } = renderPage()

    await waitFor(() =>
      expect(within(card).getByText('zhang_sa…')).toBeInTheDocument(),
    )
    await within(header).findByText('23 valid sessions')

    expect(screen.getByText('Basic information')).toBeInTheDocument()
    expect(within(card).getByText('Nickname')).toBeInTheDocument()
    expect(within(card).getByText('Username')).toBeInTheDocument()
    expect(within(card).getByText('Avatar')).toBeInTheDocument()
    expect(within(card).getByText('Role')).toBeInTheDocument()
    expect(within(card).getByText('Registration time')).toBeInTheDocument()
    expect(within(card).getByText('Administrator')).toBeInTheDocument()
    expect(within(header).getByText('Login sessions')).toBeInTheDocument()
    expect(within(header).getByText('Recent activity')).toBeInTheDocument()
    expect(within(header).getByText('23 valid sessions')).toBeInTheDocument()
    expect(within(header).getByText('2 minutes ago')).toBeInTheDocument()
  })
})
