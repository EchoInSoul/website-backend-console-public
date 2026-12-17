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
import { accountKeys } from '#/integrations/account/account-keys'
import {
  deleteCurrentUserSession,
  getCurrentUser,
  listCurrentUserSessions,
} from '#/integrations/api/generated/user/user'
import { initI18n } from '#/integrations/i18n/i18n'
import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { useLocale } from '#/integrations/i18n/use-locale'
import { sessionsKeys } from '../api/sessions-queries'
import { AccountSessionsPage } from './account-sessions-page'
import type { AccountSessionsPageProps } from './account-sessions-page'
import type {
  Session,
  SessionListResponse,
  User,
  UserResponse,
} from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/user/user', async () => {
  const { useMutation, useQuery } = await import('@tanstack/react-query')

  const mockDeleteCurrentUserSession = vi.fn()
  const mockGetCurrentUser = vi.fn()
  const mockListCurrentUserSessions = vi.fn()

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
  const getDeleteCurrentUserSessionMutationKey = () =>
    ['deleteCurrentUserSession'] as const

  function useListCurrentUserSessions(
    params?: unknown,
    options?: { query?: object },
  ) {
    return useQuery(
      getListCurrentUserSessionsQueryOptions(params, options) as never,
    )
  }

  function useDeleteCurrentUserSession(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { sessionId: string }) =>
        mockDeleteCurrentUserSession(variables.sessionId),
      ...(options?.mutation as object),
    })
  }

  return {
    deleteCurrentUserSession: mockDeleteCurrentUserSession,
    getCurrentUser: mockGetCurrentUser,
    getDeleteCurrentUserSessionMutationKey,
    getGetCsrfTokenQueryKey,
    getGetCsrfTokenQueryOptions,
    getGetCurrentUserQueryKey,
    getGetCurrentUserQueryOptions,
    getListCurrentUserSessionsQueryKey,
    getListCurrentUserSessionsQueryOptions,
    listCurrentUserSessions: mockListCurrentUserSessions,
    useDeleteCurrentUserSession,
    useListCurrentUserSessions,
  }
})

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
  },
}))

const NOW_SECONDS = 1_700_000_000

const user: User = {
  id: 'user-1',
  username: 'test_user',
  email: 'test@example.com',
  nickname: 'Test User',
  avatar: null,
  role: 'admin',
  status: 'active',
  createdAt: NOW_SECONDS,
  updatedAt: NOW_SECONDS,
}

const currentSession: Session = {
  id: 'session-current',
  isCurrent: true,
  createdAt: NOW_SECONDS,
  lastActivityAt: NOW_SECONDS + 300,
  expiresAt: NOW_SECONDS + 86_400,
  ipAddress: null,
  userAgent: 'Mozilla/5.0 (Macintosh) Chrome/131.0',
  device: 'MacBook Pro',
  deviceType: 'desktop',
  browser: 'Chrome',
  os: 'macOS',
  location: null,
}

const remoteSession: Session = {
  id: 'session-remote',
  isCurrent: false,
  createdAt: NOW_SECONDS + 10_000,
  lastActivityAt: NOW_SECONDS + 20_000,
  expiresAt: NOW_SECONDS + 86_400 + 20_000,
  ipAddress: '203.0.113.42',
  userAgent: 'Mozilla/5.0 (iPhone) Safari/18.0',
  device: 'iPhone 15',
  deviceType: 'mobile',
  browser: 'Safari',
  os: 'iOS',
  location: null,
}

function currentUserResponse(currentUser: User = user): UserResponse {
  return { data: { user: currentUser } }
}

function sessionsResponse(
  overrides: Partial<SessionListResponse['data']> = {},
): SessionListResponse {
  return {
    data: {
      items: [currentSession, remoteSession],
      total: 2,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      ...overrides,
    },
  }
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

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

function LocaleToggle() {
  const { setLocale } = useLocale()

  return (
    <button
      type="button"
      onClick={() => {
        void setLocale('en')
      }}
    >
      switch-locale
    </button>
  )
}

function renderPage(props: Partial<AccountSessionsPageProps> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
  const onPageChange = props.onPageChange ?? vi.fn()
  const onSortChange = props.onSortChange ?? vi.fn()
  const view = render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <LocaleToggle />
        <AccountSessionsPage
          page={1}
          sortBy="createdAt"
          sortOrder="desc"
          {...props}
          onPageChange={onPageChange}
          onSortChange={onSortChange}
        />
      </LocaleProvider>
    </QueryClientProvider>,
  )

  return { ...view, queryClient, onPageChange, onSortChange }
}

describe('AccountSessionsPage', () => {
  const originalLocale = window.localStorage.getItem('console-locale')
  const originalResolvedOptions = Intl.DateTimeFormat.prototype.resolvedOptions

  beforeEach(async () => {
    vi.clearAllMocks()
    window.localStorage.setItem('console-locale', 'zh-CN')
    await initI18n('zh-CN')
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      ...originalResolvedOptions.call(new Intl.DateTimeFormat('zh-CN')),
      timeZone: 'Asia/Singapore',
    })
  })

  afterEach(() => {
    cleanup()
    if (originalLocale === null) {
      window.localStorage.removeItem('console-locale')
    } else {
      window.localStorage.setItem('console-locale', originalLocale)
    }
    vi.restoreAllMocks()
  })

  it('shows a loading state while the current user and sessions are loading', () => {
    vi.mocked(getCurrentUser).mockReturnValue(new Promise(() => undefined))

    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: '会话管理' }),
    ).toHaveClass('select-none')
    expect(
      screen
        .getByRole('heading', { level: 1, name: '会话管理' })
        .closest('header'),
    ).toHaveClass('mb-8')
    expect(
      screen.getByRole('heading', { level: 1, name: '会话管理' }).parentElement,
    ).toHaveClass('space-y-1')
    expect(
      screen.getByText('查看并管理已登录此账户的设备。'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('会话加载中…')
    expect(listCurrentUserSessions).not.toHaveBeenCalled()
  })

  it('renders server sessions, metadata, IP addresses and hides unsupported controls', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({
        total: 23,
        page: 2,
        totalPages: 2,
      }),
    )

    renderPage({ page: 2, sortBy: 'lastActivityAt', sortOrder: 'asc' })

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()
    expect(screen.getByText('iPhone 15')).toBeInTheDocument()
    expect(screen.queryByText('Chrome · macOS')).not.toBeInTheDocument()
    expect(screen.queryByText('Safari · iOS')).not.toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: '操作系统' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: '类型' })).toBeNull()
    expect(screen.getByText('macOS')).toBeInTheDocument()
    expect(screen.getByText('iOS')).toBeInTheDocument()
    expect(screen.getByText('203.0.113.42')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.getByText(/当前设备/)).toBeInTheDocument()
    expect(screen.getAllByText('2023年11月15日 06:13').length).toBeGreaterThan(
      0,
    )
    expect(screen.getByText('第 2 / 2 页，共 23 个会话')).toBeInTheDocument()

    expect(listCurrentUserSessions).toHaveBeenCalledWith(
      { page: 2, sortBy: 'lastActivityAt', sortOrder: 'asc' },
      { signal: expect.any(AbortSignal) },
    )

    expect(screen.getByRole('button', { name: '视图' })).toBeInTheDocument()
    expect(
      screen.queryByRole('searchbox', { name: '搜索会话' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: '选择 MacBook Pro' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: '选择 iPhone 15' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: '状态' })).toBeNull()
    expect(screen.queryByText('活跃')).not.toBeInTheDocument()
    expect(screen.queryByText('过期')).not.toBeInTheDocument()
    expect(screen.queryByText('北京，中国')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '打开 MacBook Pro 的会话菜单' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    ).toBeInTheDocument()
  })

  it('shows session detail and a disabled exit action in the current session menu', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    renderPage()
    const userEventInstance = userEvent.setup()

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('button', { name: '打开 MacBook Pro 的会话菜单' }),
    )

    expect(
      await screen.findByRole('menuitem', { name: '查看详细' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: '退出当前设备' }),
    ).toHaveAttribute('aria-disabled', 'true')
    expect(
      screen.queryByRole('menuitem', { name: '撤销会话' }),
    ).not.toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('menuitem', { name: '查看详细' }),
    )

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: '会话详情' }),
    ).toBeInTheDocument()
    expect(within(dialog).getAllByText('MacBook Pro').length).toBeGreaterThan(0)
    expect(within(dialog).getByText('Chrome')).toBeInTheDocument()
    expect(within(dialog).getByText('macOS')).toBeInTheDocument()
    expect(
      within(dialog).getByText(/当前设备/).parentElement,
    ).toHaveTextContent('Chrome · macOS · 当前设备')

    await userEventInstance.click(
      within(dialog).getByRole('button', { name: 'Close' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('shows a remote session detail sheet when view details is selected', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    renderPage()
    const userEventInstance = userEvent.setup()

    expect(await screen.findByText('iPhone 15')).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    expect(
      await screen.findByRole('menuitem', { name: '撤销会话' }),
    ).toBeInTheDocument()
    await userEventInstance.click(
      screen.getByRole('menuitem', { name: '查看详细' }),
    )

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: '会话详情' }),
    ).toBeInTheDocument()
    expect(within(dialog).getAllByText('iPhone 15').length).toBeGreaterThan(0)
    expect(within(dialog).getByText('Safari')).toBeInTheDocument()
    expect(within(dialog).getByText('iOS')).toBeInTheDocument()
    expect(within(dialog).getByText('203.0.113.42')).toBeInTheDocument()
    expect(within(dialog).getByText('最后活跃时间')).toBeInTheDocument()
    expect(within(dialog).getByText('创建时间')).toBeInTheDocument()
    expect(within(dialog).getByText('过期时间')).toBeInTheDocument()
  })

  it('shows bulk actions for selected sessions and clears the selection', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    renderPage()
    const userEventInstance = userEvent.setup()

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('checkbox', { name: '选择 iPhone 15' }),
    )

    expect(
      screen.getByRole('toolbar', { name: '已选择 1 个会话，可执行操作' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '撤销会话' })).toBeEnabled()

    await userEventInstance.click(
      screen.getByRole('button', { name: '清空选择' }),
    )

    expect(
      screen.queryByRole('toolbar', { name: /已选择/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: '选择 iPhone 15' }),
    ).not.toBeChecked()
  })

  it('keeps bulk revoke disabled when only the current session is selected', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    renderPage()
    const userEventInstance = userEvent.setup()

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('checkbox', { name: '选择 MacBook Pro' }),
    )

    expect(
      screen.getByRole('toolbar', { name: '已选择 1 个会话，可执行操作' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '撤销会话' })).toBeDisabled()
  })

  it('revokes only non-current selected sessions through the current-user session endpoint', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserSession).mockResolvedValue(undefined)
    renderPage()
    const userEventInstance = userEvent.setup()

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('checkbox', { name: '选择全部会话' }),
    )

    expect(
      screen.getByRole('checkbox', { name: '选择 MacBook Pro' }),
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: '选择 iPhone 15' }),
    ).toBeChecked()
    expect(
      screen.getByRole('toolbar', { name: '已选择 2 个会话，可执行操作' }),
    ).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('button', { name: '撤销会话' }),
    )

    const dialog = await screen.findByRole('alertdialog')

    expect(
      within(dialog).getByText(
        '确定撤销所选的 1 个会话吗？这些设备需要重新登录。',
      ),
    ).toBeInTheDocument()

    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '撤销' }),
    )

    await waitFor(() =>
      expect(deleteCurrentUserSession).toHaveBeenCalledWith('session-remote'),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('已撤销 1 个会话。'),
    )
    expect(
      screen.queryByRole('toolbar', { name: /已选择/ }),
    ).not.toBeInTheDocument()
  })

  it('reports zero revoked sessions when a selected session is already gone', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserSession).mockRejectedValue(
      axiosError(404, 'SESSION_NOT_FOUND'),
    )
    renderPage()
    const userEventInstance = userEvent.setup()

    expect(await screen.findByText('iPhone 15')).toBeInTheDocument()

    await userEventInstance.click(
      screen.getByRole('checkbox', { name: '选择 iPhone 15' }),
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: '撤销会话' }),
    )

    const dialog = await screen.findByRole('alertdialog')

    await userEventInstance.click(
      within(dialog).getByRole('button', { name: '撤销' }),
    )

    await waitFor(() =>
      expect(deleteCurrentUserSession).toHaveBeenCalledWith('session-remote'),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('已撤销 0 个会话。'),
    )
  })

  it('shows an empty state and hides pagination when total is zero', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({ items: [], total: 0, page: 1, totalPages: 0 }),
    )

    const { container } = renderPage()

    expect(await screen.findByText('没有找到会话。')).toBeInTheDocument()
    expect(screen.getByText('没有找到会话。')).toHaveAttribute('colspan', '7')
    expect(
      container.querySelector('[data-slot="data-table-pagination"]'),
    ).toBeNull()
  })

  it('corrects an out-of-range page and does not show the empty state', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({ items: [], total: 23, page: 3, totalPages: 2 }),
    )
    const onPageChange = vi.fn()

    renderPage({ page: 3, onPageChange })

    await waitFor(() => expect(onPageChange).toHaveBeenCalledWith(2))
    expect(screen.queryByText('没有找到会话。')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('会话加载中…')
  })

  it('does not trigger navigation when the list is genuinely empty', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({ items: [], total: 0, page: 2, totalPages: 0 }),
    )
    const onPageChange = vi.fn()

    renderPage({ page: 2, onPageChange })

    expect(await screen.findByText('没有找到会话。')).toBeInTheDocument()
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('falls back to page 1 on PAGINATION_OUT_OF_RANGE', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockRejectedValue(
      axiosError(400, 'PAGINATION_OUT_OF_RANGE'),
    )
    const onPageChange = vi.fn()

    renderPage({ page: 5, onPageChange })

    await waitFor(() => expect(onPageChange).toHaveBeenCalledWith(1))
    expect(screen.queryByText('会话列表加载失败')).not.toBeInTheDocument()
  })

  it('shows a load error and retries the list query', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions)
      .mockRejectedValueOnce(axiosError(503, 'DATABASE_UNAVAILABLE'))
      .mockResolvedValueOnce(sessionsResponse())
    const userEventSetup = userEvent.setup()

    renderPage()

    expect(await screen.findByText('会话列表加载失败')).toBeInTheDocument()
    expect(screen.getByText('服务暂不可用，请稍后重试。')).toBeInTheDocument()

    await userEventSetup.click(screen.getByRole('button', { name: '重试' }))

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()
    expect(listCurrentUserSessions).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['RATE_LIMITED', 429, '请求过于频繁，请稍后再试。'],
    ['CSRF_TOKEN_INVALID', 403, '安全校验失败，请刷新页面后重试。'],
    ['UNKNOWN', 500, '请求失败，请稍后重试。'],
  ])(
    'maps %s list errors to a readable message',
    async (code, status, expectedMessage) => {
      vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
      vi.mocked(listCurrentUserSessions).mockRejectedValue(
        axiosError(status, code),
      )

      renderPage()

      expect(await screen.findByText(expectedMessage)).toBeInTheDocument()
    },
  )

  it('does not render list error or empty state for AUTH_REQUIRED', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockRejectedValue(
      axiosError(401, 'AUTH_REQUIRED'),
    )

    renderPage()

    await waitFor(() => expect(listCurrentUserSessions).toHaveBeenCalled())
    expect(screen.queryByText('会话列表加载失败')).not.toBeInTheDocument()
    expect(screen.queryByText('没有找到会话。')).not.toBeInTheDocument()
    expect(toast.info).not.toHaveBeenCalled()
  })

  it('updates sorting and pagination through the route callbacks', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({ total: 23, page: 1, totalPages: 2 }),
    )
    const onSortChange = vi.fn()
    const onPageChange = vi.fn()
    const userEventSetup = userEvent.setup()

    renderPage({ onSortChange, onPageChange })

    await screen.findByText('MacBook Pro')
    await userEventSetup.click(screen.getByRole('button', { name: '最后活跃' }))
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '升序' }),
    )

    expect(onSortChange).toHaveBeenCalledWith('lastActivityAt', 'asc')

    await userEventSetup.click(screen.getByRole('button', { name: '下一页' }))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('returns to page 1 when resetting default sorting on another page', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(
      sessionsResponse({ total: 23, page: 2, totalPages: 2 }),
    )
    const onSortChange = vi.fn()
    const onPageChange = vi.fn()
    const userEventSetup = userEvent.setup()

    renderPage({
      page: 2,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      onSortChange,
      onPageChange,
    })

    await screen.findByText('MacBook Pro')
    await userEventSetup.click(screen.getByRole('button', { name: '创建时间' }))
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '重置排序' }),
    )

    expect(onPageChange).toHaveBeenCalledWith(1)
    expect(onSortChange).not.toHaveBeenCalled()
  })

  it('shows ipAddress by default and toggles ipAddress and expiresAt visibility', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const userEventSetup = userEvent.setup()

    renderPage()
    await screen.findByText('MacBook Pro')

    expect(
      screen.getByRole('columnheader', { name: 'IP 地址' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('columnheader', { name: '过期时间' }),
    ).not.toBeInTheDocument()

    await userEventSetup.click(screen.getByRole('button', { name: '视图' }))
    const ipOption = screen.getByRole('menuitemcheckbox', { name: 'IP 地址' })
    const expiresOption = screen.getByRole('menuitemcheckbox', {
      name: '过期时间',
    })
    expect(ipOption).toBeChecked()
    expect(expiresOption).not.toBeChecked()
    expect(
      screen.queryByRole('menuitemcheckbox', { name: '设备' }),
    ).not.toBeInTheDocument()

    await userEventSetup.click(ipOption)
    expect(
      screen.queryByRole('columnheader', { name: 'IP 地址' }),
    ).not.toBeInTheDocument()

    await userEventSetup.click(screen.getByRole('button', { name: '视图' }))
    await userEventSetup.click(
      await screen.findByRole('menuitemcheckbox', { name: '过期时间' }),
    )
    expect(
      screen.getByRole('columnheader', { name: '过期时间' }),
    ).toBeInTheDocument()
  })

  it('opens the revoke dialog for a non-current session and succeeds', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserSession).mockResolvedValue(undefined)
    const userEventSetup = userEvent.setup()

    renderPage()
    await screen.findByText('iPhone 15')

    await userEventSetup.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '撤销会话' }),
    )

    const dialog = await screen.findByRole('alertdialog')

    expect(
      within(dialog).getByText(
        '确定撤销 iPhone 15 上的会话吗？该设备需要重新登录。',
      ),
    ).toBeInTheDocument()

    await userEventSetup.click(
      within(dialog).getByRole('button', { name: '撤销' }),
    )

    await waitFor(() =>
      expect(deleteCurrentUserSession).toHaveBeenCalledWith('session-remote'),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('会话已撤销。'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
  })

  it('prevents rapid duplicate DELETE requests while confirming', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const deletion = deferred<void>()
    vi.mocked(deleteCurrentUserSession).mockReturnValue(deletion.promise)
    const userEventSetup = userEvent.setup()

    renderPage()
    await screen.findByText('iPhone 15')

    await userEventSetup.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '撤销会话' }),
    )

    const dialog = await screen.findByRole('alertdialog')
    const confirmButton = within(dialog).getByRole('button', { name: '撤销' })

    fireEvent.click(confirmButton)
    fireEvent.click(confirmButton)

    await waitFor(() =>
      expect(deleteCurrentUserSession).toHaveBeenCalledTimes(1),
    )

    await act(async () => {
      deletion.resolve()
    })

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
  })

  it('keeps the dialog open on retryable errors and allows retrying', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserSession)
      .mockRejectedValueOnce(axiosError(503, 'DATABASE_UNAVAILABLE'))
      .mockResolvedValueOnce(undefined)
    const userEventSetup = userEvent.setup()

    renderPage()
    await screen.findByText('iPhone 15')

    await userEventSetup.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '撤销会话' }),
    )

    const dialog = await screen.findByRole('alertdialog')
    await userEventSetup.click(
      within(dialog).getByRole('button', { name: '撤销' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('服务暂不可用，请稍后重试。'),
    )
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()

    await userEventSetup.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: '撤销',
      }),
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('会话已撤销。'),
    )
    expect(deleteCurrentUserSession).toHaveBeenCalledTimes(2)
  })

  it('closes and invalidates caches when DELETE returns SESSION_NOT_FOUND', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserSession).mockRejectedValue(
      axiosError(404, 'SESSION_NOT_FOUND'),
    )
    const userEventSetup = userEvent.setup()
    const { queryClient } = renderPage()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await screen.findByText('iPhone 15')
    await userEventSetup.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '撤销会话' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    await userEventSetup.click(
      within(dialog).getByRole('button', { name: '撤销' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('该会话已不存在或不可用。'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: sessionsKeys.lists('user-1'),
      })
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: accountKeys.currentUserSessionsSummary('user-1'),
      })
    })
  })

  it('surfaces the final CSRF failure instead of swallowing it', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    vi.mocked(deleteCurrentUserSession).mockRejectedValue(
      axiosError(403, 'CSRF_TOKEN_INVALID'),
    )
    const userEventSetup = userEvent.setup()

    renderPage()
    await screen.findByText('iPhone 15')
    await userEventSetup.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '撤销会话' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    await userEventSetup.click(
      within(dialog).getByRole('button', { name: '撤销' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        '安全校验失败，请刷新页面后重试。',
      ),
    )
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('renders in English and updates when the locale changes', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
    vi.mocked(listCurrentUserSessions).mockResolvedValue(sessionsResponse())
    const userEventSetup = userEvent.setup()

    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: '会话管理' }),
    ).toBeInTheDocument()
    await screen.findByText('MacBook Pro')

    await userEventSetup.click(
      screen.getByRole('button', { name: 'switch-locale' }),
    )

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Session management',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('View and manage devices signed in to this account.'),
    ).toBeInTheDocument()
    expect(screen.getByText('IP address')).toBeInTheDocument()
    expect(screen.getByText(/Current device/)).toBeInTheDocument()
    expect(screen.getAllByText('Nov 15, 2023, 6:13 AM').length).toBeGreaterThan(
      0,
    )
    expect(screen.getByText('Page 1 of 1, total: 2')).toBeInTheDocument()
  })
})
