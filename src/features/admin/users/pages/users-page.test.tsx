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
import {
  bulkDeleteAdminUsers,
  bulkUpdateAdminUserStatus,
  createAdminUser,
  deleteAdminUser,
  deleteAdminUserAvatar,
  getAdminUser,
  listAdminUsers,
  resetAdminUserPassword,
  updateAdminUserProfile,
  updateAdminUserStatus,
  uploadAdminUserAvatar,
} from '#/integrations/api/generated/admin/admin'
import { currentUserQueryOptions } from '#/features/auth'
import { initI18n } from '#/integrations/i18n/i18n'
import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { useLocale } from '#/integrations/i18n/use-locale'
import { UsersPage } from './users-page'
import type { UsersPageProps } from './users-page'
import type {
  User,
  UserDataResponse,
  UserListResponse,
} from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/admin/admin', async () => {
  const { useMutation, useQuery } = await import('@tanstack/react-query')

  const mockBulkDeleteAdminUsers = vi.fn()
  const mockBulkUpdateAdminUserStatus = vi.fn()
  const mockCreateAdminUser = vi.fn()
  const mockDeleteAdminUser = vi.fn()
  const mockDeleteAdminUserAvatar = vi.fn()
  const mockGetAdminUser = vi.fn()
  const mockListAdminUsers = vi.fn()
  const mockResetAdminUserPassword = vi.fn()
  const mockUpdateAdminUserProfile = vi.fn()
  const mockUpdateAdminUserStatus = vi.fn()
  const mockUploadAdminUserAvatar = vi.fn()

  const getListAdminUsersQueryKey = (params?: unknown) =>
    ['admin-users-list', params] as const
  const getListAdminUsersQueryOptions = (
    params?: unknown,
    options?: { query?: object },
  ) => ({
    queryKey: getListAdminUsersQueryKey(params),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      mockListAdminUsers(params, { signal }),
    ...(options?.query as object),
  })
  const getGetAdminUserQueryKey = (id: string) =>
    ['admin-users-detail', id] as const
  const getGetAdminUserQueryOptions = (
    id: string,
    options?: { query?: object },
  ) => ({
    queryKey: getGetAdminUserQueryKey(id),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      mockGetAdminUser(id, { signal }),
    ...(options?.query as object),
  })

  function useListAdminUsers(params?: unknown, options?: { query?: object }) {
    return useQuery(getListAdminUsersQueryOptions(params, options) as never)
  }

  function useGetAdminUser(id: string, options?: { query?: object }) {
    return useQuery(getGetAdminUserQueryOptions(id, options) as never)
  }

  function useCreateAdminUser(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { data: never }) =>
        mockCreateAdminUser(variables.data),
      ...(options?.mutation as object),
    })
  }

  function useUpdateAdminUserProfile(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { id: string; data: never }) =>
        mockUpdateAdminUserProfile(variables.id, variables.data),
      ...(options?.mutation as object),
    })
  }

  function useUpdateAdminUserStatus(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { id: string; data: never }) =>
        mockUpdateAdminUserStatus(variables.id, variables.data),
      ...(options?.mutation as object),
    })
  }

  function useResetAdminUserPassword(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { id: string; data: never }) =>
        mockResetAdminUserPassword(variables.id, variables.data),
      ...(options?.mutation as object),
    })
  }

  function useDeleteAdminUser(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { id: string }) =>
        mockDeleteAdminUser(variables.id),
      ...(options?.mutation as object),
    })
  }

  function useUploadAdminUserAvatar(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { id: string; data: never }) =>
        mockUploadAdminUserAvatar(variables.id, variables.data),
      ...(options?.mutation as object),
    })
  }

  function useDeleteAdminUserAvatar(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { id: string }) =>
        mockDeleteAdminUserAvatar(variables.id),
      ...(options?.mutation as object),
    })
  }

  function useBulkUpdateAdminUserStatus(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { data: never }) =>
        mockBulkUpdateAdminUserStatus(variables.data),
      ...(options?.mutation as object),
    })
  }

  function useBulkDeleteAdminUsers(options?: { mutation?: object }) {
    return useMutation({
      mutationFn: (variables: { data: never }) =>
        mockBulkDeleteAdminUsers(variables.data),
      ...(options?.mutation as object),
    })
  }

  return {
    bulkDeleteAdminUsers: mockBulkDeleteAdminUsers,
    bulkUpdateAdminUserStatus: mockBulkUpdateAdminUserStatus,
    createAdminUser: mockCreateAdminUser,
    deleteAdminUser: mockDeleteAdminUser,
    deleteAdminUserAvatar: mockDeleteAdminUserAvatar,
    getAdminUser: mockGetAdminUser,
    getGetAdminUserQueryKey,
    getGetAdminUserQueryOptions,
    getListAdminUsersQueryKey,
    getListAdminUsersQueryOptions,
    listAdminUsers: mockListAdminUsers,
    resetAdminUserPassword: mockResetAdminUserPassword,
    updateAdminUserProfile: mockUpdateAdminUserProfile,
    updateAdminUserStatus: mockUpdateAdminUserStatus,
    uploadAdminUserAvatar: mockUploadAdminUserAvatar,
    useBulkDeleteAdminUsers,
    useBulkUpdateAdminUserStatus,
    useCreateAdminUser,
    useDeleteAdminUser,
    useDeleteAdminUserAvatar,
    useGetAdminUser,
    useListAdminUsers,
    useResetAdminUserPassword,
    useUpdateAdminUserProfile,
    useUpdateAdminUserStatus,
    useUploadAdminUserAvatar,
  }
})

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
  },
}))

const NOW_SECONDS = 1_700_000_000

const adminUser: User = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@example.com',
  nickname: 'Admin',
  avatar: null,
  role: 'admin',
  status: 'active',
  createdAt: NOW_SECONDS,
  updatedAt: NOW_SECONDS,
}

const regularUser: User = {
  id: 'user-2',
  username: 'neo',
  email: 'neo@example.com',
  nickname: 'Neo',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: NOW_SECONDS,
  updatedAt: NOW_SECONDS,
}

const currentAdmin: User = {
  ...adminUser,
  id: 'current-admin',
  username: 'current_admin',
  email: 'current-admin@example.com',
  nickname: 'Current Admin',
}

function listResponse(
  overrides: Partial<UserListResponse['data']> = {},
): UserListResponse {
  return {
    data: {
      items: [adminUser, regularUser],
      total: 2,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      ...overrides,
    },
  }
}

function userResponse(user: User = regularUser): UserDataResponse {
  return { data: user }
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

function renderPage(
  props: Partial<UsersPageProps> = {},
  currentUser: User = currentAdmin,
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
  queryClient.setQueryData(currentUserQueryOptions.queryKey, currentUser)
  const onPageChange = props.onPageChange ?? vi.fn()
  const onSearchChange = props.onSearchChange ?? vi.fn()
  const onStatusChange = props.onStatusChange ?? vi.fn()
  const renderTree = (nextProps: Partial<UsersPageProps>) => (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <LocaleToggle />
        <UsersPage
          page={1}
          {...nextProps}
          onPageChange={nextProps.onPageChange ?? onPageChange}
          onSearchChange={nextProps.onSearchChange ?? onSearchChange}
          onStatusChange={nextProps.onStatusChange ?? onStatusChange}
        />
      </LocaleProvider>
    </QueryClientProvider>
  )
  const view = render(renderTree(props))

  return {
    ...view,
    queryClient,
    onPageChange,
    onSearchChange,
    onStatusChange,
    rerenderPage: (nextProps: Partial<UsersPageProps>) =>
      view.rerender(renderTree(nextProps)),
  }
}

async function openUserMenu(name: string) {
  const user = userEvent.setup()
  await user.click(
    await screen.findByRole('button', {
      name: `打开 ${name} 的用户操作菜单`,
    }),
  )
  return user
}

describe('UsersPage', () => {
  const originalLocale = window.localStorage.getItem('console-locale')
  const originalScrollIntoView = HTMLElement.prototype.scrollIntoView

  beforeEach(async () => {
    vi.clearAllMocks()
    window.localStorage.setItem('console-locale', 'zh-CN')
    await initI18n('zh-CN')
    HTMLElement.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    cleanup()
    if (originalLocale === null) {
      window.localStorage.removeItem('console-locale')
    } else {
      window.localStorage.setItem('console-locale', originalLocale)
    }
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView
  })

  it('shows a loading state while requesting the first page', () => {
    vi.mocked(listAdminUsers).mockReturnValue(new Promise(() => undefined))

    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: '用户管理' }),
    ).toBeInTheDocument()
    expect(screen.getByText('查看并管理控制台用户。')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('用户加载中…')
    expect(listAdminUsers).toHaveBeenCalledWith(
      { page: 1, pageSize: 20 },
      { signal: expect.any(AbortSignal) },
    )
  })

  it('renders server users and exposes the full action menu', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())

    renderPage()

    expect(await screen.findByText('admin@example.com')).toBeInTheDocument()
    expect(screen.getByText('neo@example.com')).toBeInTheDocument()
    expect(screen.getByText('@admin')).toBeInTheDocument()
    expect(screen.getByText('@neo')).toBeInTheDocument()
    expect(screen.getByText('第 1 / 1 页，共 2 个用户')).toBeInTheDocument()
    expect(screen.queryByText('AD')).not.toBeInTheDocument()
    expect(screen.queryByText('NE')).not.toBeInTheDocument()

    const avatarFallbacks = document.querySelectorAll(
      '[data-slot="avatar-fallback"]',
    )
    expect(avatarFallbacks).toHaveLength(2)
    for (const fallback of avatarFallbacks) {
      expect(fallback.querySelector('svg')).not.toBeNull()
      expect(fallback).not.toHaveTextContent('Admin')
      expect(fallback).not.toHaveTextContent('Neo')
    }

    const actionNames = [
      '查看详情',
      '编辑资料',
      '重置密码',
      '更改状态',
      '删除账户',
    ]

    await openUserMenu('Admin')
    for (const actionName of actionNames) {
      expect(
        screen.getByRole('menuitem', { name: actionName }),
      ).toBeInTheDocument()
    }
    expect(
      screen.queryByRole('menuitem', { name: '更改角色' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: '查看详情' }),
    ).not.toHaveAttribute('aria-disabled', 'true')
    for (const actionName of actionNames.filter(
      (candidate) => candidate !== '查看详情',
    )) {
      expect(
        screen.getByRole('menuitem', { name: actionName }),
      ).toHaveAttribute('aria-disabled', 'true')
    }
    await userEvent.setup().keyboard('{Escape}')

    await openUserMenu('Neo')
    for (const actionName of actionNames) {
      const item = screen.getByRole('menuitem', { name: actionName })
      expect(item).toBeInTheDocument()
      expect(item).not.toHaveAttribute('aria-disabled', 'true')
    }
    expect(
      screen.queryByRole('menuitem', { name: '设为普通用户' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: '设为管理员' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: '设为正常' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: '封禁账号' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: '停用账号' }),
    ).not.toBeInTheDocument()
  })

  it('disables non-view actions for the current admin account', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(
      listResponse({ items: [adminUser], total: 1 }),
    )

    renderPage({}, adminUser)
    await screen.findByText('admin@example.com')
    await openUserMenu('Admin')

    expect(
      screen.getByRole('menuitem', { name: '查看详情' }),
    ).not.toHaveAttribute('aria-disabled', 'true')
    for (const name of ['编辑资料', '重置密码', '更改状态', '删除账户']) {
      expect(screen.getByRole('menuitem', { name })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    }
  })

  it('shows an empty state and hides pagination when total is zero', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(
      listResponse({ items: [], total: 0, page: 1, totalPages: 0 }),
    )

    const { container } = renderPage()

    expect(await screen.findByText('没有找到用户。')).toBeInTheDocument()
    expect(screen.getByText('没有找到用户。')).toHaveAttribute('colspan', '7')
    expect(
      container.querySelector('[data-slot="data-table-pagination"]'),
    ).toBeNull()
  })

  it('corrects an out-of-range page and does not show the empty state', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(
      listResponse({
        items: [],
        total: 23,
        page: 3,
        totalPages: 2,
      }),
    )
    const onPageChange = vi.fn()

    renderPage({ page: 3, onPageChange })

    await waitFor(() => expect(onPageChange).toHaveBeenCalledWith(2))
    expect(screen.queryByText('没有找到用户。')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('用户加载中…')
  })

  it('does not navigate when the list is genuinely empty', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(
      listResponse({ items: [], total: 0, page: 2, totalPages: 0 }),
    )
    const onPageChange = vi.fn()

    renderPage({ page: 2, onPageChange })

    expect(await screen.findByText('没有找到用户。')).toBeInTheDocument()
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('falls back to page 1 on PAGINATION_OUT_OF_RANGE', async () => {
    vi.mocked(listAdminUsers).mockRejectedValue(
      axiosError(400, 'PAGINATION_OUT_OF_RANGE'),
    )
    const onPageChange = vi.fn()

    renderPage({ page: 5, onPageChange })

    await waitFor(() => expect(onPageChange).toHaveBeenCalledWith(1))
    expect(screen.queryByText('用户列表加载失败')).not.toBeInTheDocument()
  })

  it.each([
    ['AUTH_REQUIRED', 401],
    ['ROLE_FORBIDDEN', 403],
  ])(
    'defers %s list failures to global auth handling without an error state',
    async (code, status) => {
      vi.mocked(listAdminUsers).mockRejectedValue(axiosError(status, code))

      renderPage()

      await waitFor(() => expect(listAdminUsers).toHaveBeenCalled())
      expect(screen.queryByText('用户列表加载失败')).not.toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('用户加载中…')
      expect(toast.info).not.toHaveBeenCalled()
    },
  )

  it('shows a load error and retries the list query', async () => {
    vi.mocked(listAdminUsers)
      .mockRejectedValueOnce(axiosError(503, 'DATABASE_UNAVAILABLE'))
      .mockResolvedValueOnce(listResponse())
    const user = userEvent.setup()

    renderPage()

    expect(await screen.findByText('用户列表加载失败')).toBeInTheDocument()
    expect(screen.getByText('服务暂不可用，请稍后重试。')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '重试' }))

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    expect(listAdminUsers).toHaveBeenCalledTimes(2)
  })

  it('forwards debounced search, status filter and pagination changes', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(
      listResponse({ total: 23, totalPages: 2 }),
    )
    const onSearchChange = vi.fn()
    const onStatusChange = vi.fn()
    const onPageChange = vi.fn()
    const user = userEvent.setup()

    renderPage({ onSearchChange, onStatusChange, onPageChange })
    await screen.findByText('neo@example.com')

    await user.type(screen.getByRole('searchbox', { name: '搜索用户' }), 'neo')

    await waitFor(() => expect(onSearchChange).toHaveBeenCalledWith('neo'), {
      timeout: 1000,
    })

    await user.click(screen.getByRole('combobox', { name: '状态筛选' }))
    await user.click(await screen.findByRole('option', { name: '封禁' }))
    expect(onStatusChange).toHaveBeenCalledWith('banned')

    await user.click(screen.getByRole('button', { name: '下一页' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('opens the sheet side drawer with user details', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(getAdminUser).mockResolvedValue(userResponse(adminUser))
    const detail = deferred<UserDataResponse>()
    vi.mocked(getAdminUser).mockReturnValue(detail.promise)
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('admin@example.com')

    await user.click(
      screen.getByRole('button', {
        name: '打开 Admin 的用户操作菜单',
      }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '查看详情' }))

    const sheet = await screen.findByRole('dialog')
    expect(
      within(sheet).getByRole('heading', { name: '用户详情' }),
    ).toBeInTheDocument()
    expect(within(sheet).getByRole('status')).toHaveTextContent(
      '用户详情加载中…',
    )

    await act(async () => {
      detail.resolve(userResponse(adminUser))
    })

    expect(
      await within(sheet).findByText('admin@example.com'),
    ).toBeInTheDocument()
    expect(within(sheet).getByText('@admin')).toBeInTheDocument()
    expect(within(sheet).queryByText('AD')).not.toBeInTheDocument()
    const sheetAvatarFallback = sheet.querySelector(
      '[data-slot="avatar-fallback"]',
    )
    expect(sheetAvatarFallback?.querySelector('svg')).not.toBeNull()
    expect(within(sheet).getAllByText('管理员').length).toBeGreaterThan(0)
    expect(within(sheet).getAllByText('正常').length).toBeGreaterThan(0)
    expect(
      within(sheet).queryByRole('button', { name: '更换头像' }),
    ).not.toBeInTheDocument()
    expect(
      within(sheet).queryByRole('button', { name: '移除头像' }),
    ).not.toBeInTheDocument()
    expect(getAdminUser).toHaveBeenCalledWith(adminUser.id, {
      signal: expect.any(AbortSignal),
    })

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('shows detail errors and retries the detail query', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(getAdminUser)
      .mockRejectedValueOnce(axiosError(503, 'DATABASE_UNAVAILABLE'))
      .mockResolvedValueOnce(userResponse(regularUser))
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '查看详情' }))

    const sheet = await screen.findByRole('dialog')
    expect(
      await within(sheet).findByText('用户详情加载失败'),
    ).toBeInTheDocument()
    expect(
      within(sheet).getByText('服务暂不可用，请稍后重试。'),
    ).toBeInTheDocument()

    await user.click(within(sheet).getByRole('button', { name: '重试' }))

    expect(
      await within(sheet).findByText('neo@example.com'),
    ).toBeInTheDocument()
    expect(getAdminUser).toHaveBeenCalledTimes(2)
  })

  it('uploads and removes another user avatar from the detail sheet', async () => {
    const avatarUser: User = {
      ...regularUser,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/neo.png' },
    }
    const updatedUser: User = {
      ...avatarUser,
      avatar: { mediaId: 'media-2', url: '/storage/avatars/neo-new.png' },
    }
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(getAdminUser).mockResolvedValue(userResponse(avatarUser))
    vi.mocked(uploadAdminUserAvatar).mockResolvedValue(
      userResponse(updatedUser),
    )
    vi.mocked(deleteAdminUserAvatar).mockResolvedValue(undefined)
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '查看详情' }))

    const sheet = await screen.findByRole('dialog')
    await within(sheet).findByText('neo@example.com')

    fireEvent.change(within(sheet).getByLabelText('选择头像文件'), {
      target: { files: [file] },
    })

    await waitFor(() =>
      expect(uploadAdminUserAvatar).toHaveBeenCalledWith(regularUser.id, {
        file,
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('头像已更新。'),
    )

    await user.click(within(sheet).getByRole('button', { name: '移除头像' }))
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(
      within(confirmation).getByRole('button', { name: '移除头像' }),
    )

    await waitFor(() =>
      expect(deleteAdminUserAvatar).toHaveBeenCalledWith(regularUser.id),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('头像已移除。'),
    )
  })

  it('validates admin avatar files before upload', async () => {
    const avatarUser: User = {
      ...regularUser,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/neo.png' },
    }
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(getAdminUser).mockResolvedValue(userResponse(avatarUser))
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '查看详情' }))
    const sheet = await screen.findByRole('dialog')
    await within(sheet).findByText('neo@example.com')
    const fileInput = within(sheet).getByLabelText('选择头像文件')

    fireEvent.change(fileInput, {
      target: {
        files: [new File(['x'], 'avatar.txt', { type: 'text/plain' })],
      },
    })
    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        '请选择 JPEG、PNG、GIF 或 WebP 图片。',
      ),
    )

    const oversized = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      'oversized.png',
      { type: 'image/png' },
    )
    fireEvent.change(fileInput, { target: { files: [oversized] } })
    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('图片大小不能超过 2 MiB。'),
    )
    expect(uploadAdminUserAvatar).not.toHaveBeenCalled()
  })

  it('hides avatar actions for the current user in the detail sheet', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(
      listResponse({ items: [currentAdmin], total: 1 }),
    )
    vi.mocked(getAdminUser).mockResolvedValue(userResponse(currentAdmin))
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('current-admin@example.com')
    await user.click(
      screen.getByRole('button', {
        name: '打开 Current Admin 的用户操作菜单',
      }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '查看详情' }))
    const sheet = await screen.findByRole('dialog')
    await within(sheet).findByText('current-admin@example.com')

    expect(
      within(sheet).queryByRole('button', { name: '更换头像' }),
    ).not.toBeInTheDocument()
    expect(
      within(sheet).queryByRole('button', { name: '移除头像' }),
    ).not.toBeInTheDocument()
  })

  it('creates a user with initial status', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(createAdminUser).mockResolvedValue(userResponse(regularUser))
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('button', { name: '创建用户' }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: '创建用户' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('combobox', { name: '初始状态' }),
    ).toHaveTextContent('正常')
    expect(
      within(dialog).queryByRole('combobox', { name: '角色' }),
    ).not.toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('邮箱'), 'new@example.com')
    await user.type(within(dialog).getByLabelText('昵称'), 'New User')
    await user.type(within(dialog).getByLabelText('密码'), 'Abcdefg!')
    await user.click(within(dialog).getByRole('combobox', { name: '初始状态' }))
    await user.click(await screen.findByRole('option', { name: '停用' }))

    await user.click(within(dialog).getByRole('button', { name: '创建用户' }))

    await waitFor(() =>
      expect(createAdminUser).toHaveBeenCalledWith({
        email: 'new@example.com',
        nickname: 'New User',
        password: 'Abcdefg!',
        status: 'disabled',
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('用户已创建。'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('validates the create form before calling the API', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('button', { name: '创建用户' }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '创建用户' }))

    expect(await within(dialog).findByText('请填写邮箱。')).toBeInTheDocument()
    expect(within(dialog).getByText('请填写昵称。')).toBeInTheDocument()
    expect(within(dialog).getByText('请填写密码。')).toBeInTheDocument()
    expect(createAdminUser).not.toHaveBeenCalled()
  })

  it('maps EMAIL_TAKEN to the email field and keeps create values', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(createAdminUser).mockRejectedValue(axiosError(409, 'EMAIL_TAKEN'))
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('button', { name: '创建用户' }))
    const dialog = await screen.findByRole('dialog')

    const emailInput = within(dialog).getByLabelText('邮箱')
    await user.type(emailInput, 'taken@example.com')
    await user.type(within(dialog).getByLabelText('昵称'), 'Neo')
    await user.type(within(dialog).getByLabelText('密码'), 'Abcdefg!')
    await user.click(within(dialog).getByRole('button', { name: '创建用户' }))

    expect(
      await within(dialog).findByText('该邮箱已被使用。'),
    ).toBeInTheDocument()
    expect(emailInput).toHaveValue('taken@example.com')
    expect(within(dialog).getByLabelText('昵称')).toHaveValue('Neo')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('maps server validation details to fields and does not toast', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(createAdminUser).mockRejectedValue(
      axiosError(400, 'VALIDATION_ERROR', [
        { field: 'nickname', code: 'TOO_SMALL', message: 'bad' },
      ]),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('button', { name: '创建用户' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('邮箱'), 'new@example.com')
    await user.type(within(dialog).getByLabelText('昵称'), 'Neo')
    await user.type(within(dialog).getByLabelText('密码'), 'Abcdefg!')
    await user.click(within(dialog).getByRole('button', { name: '创建用户' }))

    expect(
      await within(dialog).findByText('昵称为 2-20 个字符。'),
    ).toBeInTheDocument()
    expect(toast.info).not.toHaveBeenCalled()
  })

  it('defers ROLE_FORBIDDEN mutation errors to global handling', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(createAdminUser).mockRejectedValue(
      axiosError(403, 'ROLE_FORBIDDEN'),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('button', { name: '创建用户' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('邮箱'), 'new@example.com')
    await user.type(within(dialog).getByLabelText('昵称'), 'Neo')
    await user.type(within(dialog).getByLabelText('密码'), 'Abcdefg!')
    await user.click(within(dialog).getByRole('button', { name: '创建用户' }))

    await waitFor(() => expect(createAdminUser).toHaveBeenCalled())
    expect(toast.info).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('prevents rapid duplicate create submissions', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    const creation = deferred<UserDataResponse>()
    vi.mocked(createAdminUser).mockReturnValue(creation.promise)
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('button', { name: '创建用户' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('邮箱'), 'new@example.com')
    await user.type(within(dialog).getByLabelText('昵称'), 'Neo')
    await user.type(within(dialog).getByLabelText('密码'), 'Abcdefg!')

    const submitButton = within(dialog).getByRole('button', {
      name: '创建用户',
    })
    fireEvent.click(submitButton)
    fireEvent.click(submitButton)

    await waitFor(() => expect(createAdminUser).toHaveBeenCalledTimes(1))

    await act(async () => {
      creation.resolve(userResponse(regularUser))
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('edits only changed profile fields for a regular user', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(updateAdminUserProfile).mockResolvedValue(
      userResponse({ ...regularUser, nickname: 'Neo Updated' }),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '编辑资料' }))

    const dialog = await screen.findByRole('dialog')
    const saveButton = within(dialog).getByRole('button', {
      name: '保存更改',
    })
    expect(within(dialog).getByLabelText('昵称')).toHaveValue('Neo')
    expect(within(dialog).getByLabelText('邮箱')).toHaveValue('neo@example.com')
    expect(saveButton).toBeDisabled()

    await user.clear(within(dialog).getByLabelText('昵称'))
    await user.type(within(dialog).getByLabelText('昵称'), 'Neo Updated')
    expect(saveButton).toBeEnabled()
    await user.click(saveButton)

    await waitFor(() =>
      expect(updateAdminUserProfile).toHaveBeenCalledWith(regularUser.id, {
        nickname: 'Neo Updated',
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('用户资料已更新。'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('shows the session notice only for an actual email change', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(updateAdminUserProfile).mockResolvedValue(
      userResponse({ ...regularUser, email: 'new@example.com' }),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '编辑资料' }))

    const dialog = await screen.findByRole('dialog')
    const emailInput = within(dialog).getByLabelText('邮箱')
    const saveButton = within(dialog).getByRole('button', {
      name: '保存更改',
    })
    await user.clear(emailInput)
    await user.type(emailInput, 'NEO@EXAMPLE.COM')
    expect(
      within(dialog).queryByText(
        '邮箱变更后，该用户的全部现有会话将被撤销，需要重新登录。',
      ),
    ).not.toBeInTheDocument()
    expect(saveButton).toBeDisabled()

    await user.clear(emailInput)
    await user.type(emailInput, 'new@example.com')
    expect(
      within(dialog).getByText(
        '邮箱变更后，该用户的全部现有会话将被撤销，需要重新登录。',
      ),
    ).toBeInTheDocument()
    expect(saveButton).toBeEnabled()

    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    await waitFor(() =>
      expect(updateAdminUserProfile).toHaveBeenCalledWith(regularUser.id, {
        email: 'new@example.com',
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        '用户资料已更新，目标用户的全部会话已撤销。',
      ),
    )
  })

  it('maps EMAIL_TAKEN to the edit email field', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(updateAdminUserProfile).mockRejectedValue(
      axiosError(409, 'EMAIL_TAKEN'),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '编辑资料' }))
    const dialog = await screen.findByRole('dialog')
    const emailInput = within(dialog).getByLabelText('邮箱')
    await user.clear(emailInput)
    await user.type(emailInput, 'taken@example.com')
    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    expect(
      await within(dialog).findByText('该邮箱已被使用。'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('resets a regular user password with confirmation only', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(resetAdminUserPassword).mockResolvedValue(undefined)
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '重置密码' }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByText(/该用户的全部会话将被撤销/),
    ).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('新密码'), 'Abcdefg!')
    await user.type(within(dialog).getByLabelText('确认新密码'), 'Different1!')
    await user.click(within(dialog).getByRole('button', { name: '重置密码' }))

    expect(
      await within(dialog).findByText('两次输入的密码不一致。'),
    ).toBeInTheDocument()
    expect(resetAdminUserPassword).not.toHaveBeenCalled()

    await user.clear(within(dialog).getByLabelText('确认新密码'))
    await user.type(within(dialog).getByLabelText('确认新密码'), 'Abcdefg!')
    await user.click(within(dialog).getByRole('button', { name: '重置密码' }))

    await waitFor(() =>
      expect(resetAdminUserPassword).toHaveBeenCalledWith(regularUser.id, {
        newPassword: 'Abcdefg!',
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        '密码已重置，目标用户的全部会话已撤销。',
      ),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('updates status through the status dialog and supports cancelling', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(updateAdminUserStatus).mockResolvedValue(
      userResponse({ ...regularUser, status: 'banned' }),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '更改状态' }))

    let dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: '更改状态' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('combobox', { name: '状态' }),
    ).toHaveTextContent('正常')
    expect(within(dialog).getByRole('button', { name: '确定' })).toBeDisabled()

    await user.click(within(dialog).getByRole('combobox', { name: '状态' }))
    await user.click(await screen.findByRole('option', { name: '封禁' }))
    expect(
      within(dialog).getByText(/该用户的全部会话将被撤销/),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '确定' })).toBeEnabled()
    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(updateAdminUserStatus).not.toHaveBeenCalled()

    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '更改状态' }))
    dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('combobox', { name: '状态' }))
    await user.click(await screen.findByRole('option', { name: '封禁' }))
    await user.click(within(dialog).getByRole('button', { name: '确定' }))

    await waitFor(() =>
      expect(updateAdminUserStatus).toHaveBeenCalledWith(regularUser.id, {
        status: 'banned',
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('用户状态已更新为封禁。'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('keeps the status dialog open and reports retryable failures', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(updateAdminUserStatus).mockRejectedValue(
      axiosError(503, 'DATABASE_UNAVAILABLE'),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '更改状态' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('combobox', { name: '状态' }))
    await user.click(await screen.findByRole('option', { name: '停用' }))
    await user.click(within(dialog).getByRole('button', { name: '确定' }))

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('服务暂不可用，请稍后重试。'),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('confirms deleting a regular user account', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(deleteAdminUser).mockResolvedValue(undefined)
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '删除账户' }))

    let confirmation = await screen.findByRole('alertdialog')
    expect(
      within(confirmation).getByText(
        '确定删除 Neo 的账户吗？该用户的全部会话将被删除，且此操作不可恢复。',
      ),
    ).toBeInTheDocument()
    await user.click(within(confirmation).getByRole('button', { name: '取消' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(deleteAdminUser).not.toHaveBeenCalled()

    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '删除账户' }))
    confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: '删除' }))

    await waitFor(() =>
      expect(deleteAdminUser).toHaveBeenCalledWith(regularUser.id),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('账户已删除。'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
  })

  it('keeps the delete dialog open on retryable failures', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(deleteAdminUser).mockRejectedValue(
      axiosError(503, 'DATABASE_UNAVAILABLE'),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(
      screen.getByRole('button', { name: '打开 Neo 的用户操作菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: '删除账户' }))
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: '删除' }))

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('服务暂不可用，请稍后重试。'),
    )
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('selects only regular users and supports bulk status changes', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(bulkUpdateAdminUserStatus).mockResolvedValue({
      data: { updatedCount: 1 },
    })
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')

    expect(screen.getByRole('checkbox', { name: '选择 Admin' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: '选择 Neo' })).toBeEnabled()

    await user.click(screen.getByRole('checkbox', { name: '选择全部用户' }))

    expect(
      screen.getByRole('checkbox', { name: '选择 Admin' }),
    ).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: '选择 Neo' })).toBeChecked()
    expect(
      screen.getByRole('toolbar', { name: '已选择 1 个用户，可执行操作' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '修改状态' }))
    await user.click(await screen.findByRole('menuitem', { name: '封禁账号' }))

    const confirmation = await screen.findByRole('alertdialog')
    expect(
      within(confirmation).getByRole('heading', { name: '修改用户状态' }),
    ).toBeInTheDocument()
    expect(
      within(confirmation).getByText(
        '确定封禁所选的 1 个用户吗？这些用户的全部会话将被撤销，且无法继续登录。',
      ),
    ).toBeInTheDocument()
    await user.click(
      within(confirmation).getByRole('button', { name: '封禁账号' }),
    )

    await waitFor(() =>
      expect(bulkUpdateAdminUserStatus).toHaveBeenCalledWith({
        ids: [regularUser.id],
        status: 'banned',
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        '已更新 1 个用户的状态为封禁。',
      ),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('toolbar', { name: /已选择/ }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('checkbox', { name: '选择 Neo' })).not.toBeChecked()
  })

  it('supports bulk deleting selected regular users', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    vi.mocked(bulkDeleteAdminUsers).mockResolvedValue({
      data: { deletedCount: 1 },
    })
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('checkbox', { name: '选择 Neo' }))
    await user.click(screen.getByRole('button', { name: '删除' }))

    const confirmation = await screen.findByRole('alertdialog')
    expect(
      within(confirmation).getByRole('heading', { name: '删除用户' }),
    ).toBeInTheDocument()
    expect(
      within(confirmation).getByText(
        '确定删除所选的 1 个用户吗？这些用户的全部会话将被删除，且此操作不可恢复。',
      ),
    ).toBeInTheDocument()
    await user.click(within(confirmation).getByRole('button', { name: '删除' }))

    await waitFor(() =>
      expect(bulkDeleteAdminUsers).toHaveBeenCalledWith({
        ids: [regularUser.id],
      }),
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('已删除 1 个用户。'),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('toolbar', { name: /已选择/ }),
      ).not.toBeInTheDocument(),
    )
  })

  it('hides updatedAt by default and toggles it from the column view menu', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    const user = userEvent.setup()

    renderPage()
    await screen.findByText('neo@example.com')

    expect(
      screen.queryByRole('columnheader', { name: '更新时间' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '视图' }))
    const updatedAtOption = screen.getByRole('menuitemcheckbox', {
      name: '更新时间',
    })
    expect(updatedAtOption).not.toBeChecked()
    expect(
      screen.queryByRole('menuitemcheckbox', { name: '邮箱' }),
    ).not.toBeInTheDocument()

    await user.click(updatedAtOption)

    expect(
      screen.getByRole('columnheader', { name: '更新时间' }),
    ).toBeInTheDocument()
  })

  it('clears selection when query conditions change', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    const user = userEvent.setup()
    const view = renderPage()

    await screen.findByText('neo@example.com')
    await user.click(screen.getByRole('checkbox', { name: '选择 Neo' }))
    expect(
      screen.getByRole('toolbar', { name: '已选择 1 个用户，可执行操作' }),
    ).toBeInTheDocument()

    view.rerenderPage({ status: 'banned' })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    expect(
      screen.queryByRole('toolbar', { name: /已选择/ }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: '选择 Neo' })).not.toBeChecked()
  })

  it('renders in English and updates when the locale changes', async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(listResponse())
    const user = userEvent.setup()

    renderPage()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: '用户管理',
      }),
    ).toBeInTheDocument()
    await screen.findByText('neo@example.com')

    await user.click(screen.getByRole('button', { name: 'switch-locale' }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'User Management',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('View and manage console users.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Email')).toBeInTheDocument()
    expect(screen.getByText('Regular user')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 1, total: 2')).toBeInTheDocument()
  })
})
