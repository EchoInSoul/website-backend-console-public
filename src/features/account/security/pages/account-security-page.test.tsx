import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { currentUserQueryOptions } from '#/features/auth'
import { getCurrentUser } from '#/integrations/api/generated/user/user'
import { initI18n } from '#/integrations/i18n/i18n'
import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { AccountSecurityPage } from './account-security-page'
import type * as GeneratedUserApi from '#/integrations/api/generated/user/user'
import type { User, UserResponse } from '#/integrations/api/generated/model'

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
  },
}))

vi.mock('#/integrations/api/generated/user/user', async (importOriginal) => {
  const actual = await importOriginal<typeof GeneratedUserApi>()

  return {
    ...actual,
    getCurrentUser: vi.fn(),
  }
})

const DEMO_NOTICE = '当前为 UI 演示，尚未接入保存接口。'

const currentUser: User = {
  id: 'user-1',
  username: 'zhang_san',
  email: 'zhang@example.com',
  nickname: '张三',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
}

function currentUserResponse(): UserResponse {
  return { data: { user: currentUser } }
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

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderWithQueryClient(queryClient: QueryClient) {
  return render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <AccountSecurityPage />
      </LocaleProvider>
    </QueryClientProvider>,
  )
}

function renderPage() {
  const queryClient = createQueryClient()
  queryClient.setQueryData(currentUserQueryOptions.queryKey, currentUser)

  return renderWithQueryClient(queryClient)
}

describe('AccountSecurityPage', () => {
  const originalLocale = window.localStorage.getItem('console-locale')

  beforeEach(async () => {
    vi.clearAllMocks()
    stubResizeObserver()
    window.localStorage.setItem('console-locale', 'zh-CN')
    await initI18n('zh-CN')
    vi.mocked(getCurrentUser).mockResolvedValue(currentUserResponse())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    if (originalLocale === null) {
      window.localStorage.removeItem('console-locale')
    } else {
      window.localStorage.setItem('console-locale', originalLocale)
    }
  })

  it('renders only the email and password credential settings', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: '账户安全' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('账户安全')).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 2, name: '账户凭据' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: '账户安全' }),
    ).toHaveClass('select-none')
    expect(
      screen.getByRole('heading', { level: 2, name: '账户凭据' }),
    ).toHaveClass('select-none')
    expect(
      document.querySelector('[data-slot="settings-page-header-layout"]'),
    ).toBeNull()
    expect(
      screen
        .getByRole('heading', { level: 1, name: '账户安全' })
        .closest('header'),
    ).toHaveClass('mb-8')
    expect(document.querySelector('section')).not.toHaveClass('mt-8')
    expect(
      screen.queryByText('管理当前账户使用的邮箱地址和登录密码。'),
    ).not.toBeInTheDocument()

    expect(screen.getByText('邮箱地址')).toBeInTheDocument()
    expect(screen.getByText('更改邮箱地址。')).toBeInTheDocument()
    expect(screen.getByText('zhang@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '编辑邮箱' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '更改邮箱' }),
    ).not.toBeInTheDocument()

    expect(screen.getByText('登录密码')).toBeInTheDocument()
    expect(screen.getByText('更改登录密码。')).toBeInTheDocument()
    expect(screen.getByText('更改密码')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '更改密码' })).toBeInTheDocument()

    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('shows the email loading placeholder while keeping edit buttons clickable', async () => {
    vi.mocked(getCurrentUser).mockReturnValue(
      new Promise<UserResponse>(() => {}),
    )
    const userEventInstance = userEvent.setup()

    renderWithQueryClient(createQueryClient())

    expect(screen.getByText('加载中…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '编辑邮箱' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '更改密码' })).toBeEnabled()

    await userEventInstance.click(
      screen.getByRole('button', { name: '编辑邮箱' }),
    )
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('shows the unavailable email placeholder when the user query fails', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(
      new Error('Service unavailable'),
    )

    renderWithQueryClient(createQueryClient())

    await waitFor(() =>
      expect(screen.getByText('暂不可用')).toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: '编辑邮箱' })).toBeEnabled()
  })

  it('opens the email dialog and keeps saving as a UI-only demo', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: '编辑邮箱' }))

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: '更改邮箱' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('更新当前账户绑定的邮箱地址。'),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    expect(
      await within(dialog).findByText('请输入有效的邮箱地址。'),
    ).toBeInTheDocument()
    expect(toast.info).not.toHaveBeenCalled()

    await user.type(
      within(dialog).getByLabelText('新邮箱地址'),
      'new@example.com',
    )
    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledWith(DEMO_NOTICE)
    })
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('validates the password dialog locally and keeps saving as a UI-only demo', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: '更改密码' }))

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: '更改密码' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('设置新的账户登录密码。'),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    expect(
      await within(dialog).findByText('请输入当前密码。'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('请输入新密码。')).toBeInTheDocument()
    expect(toast.info).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText('当前密码'), 'old-password')
    await user.type(within(dialog).getByLabelText('新密码'), 'new-password')
    await user.type(
      within(dialog).getByLabelText('确认新密码'),
      'different-password',
    )
    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    expect(
      await within(dialog).findByText('两次输入的新密码不一致。'),
    ).toBeInTheDocument()
    expect(toast.info).not.toHaveBeenCalled()

    await user.clear(within(dialog).getByLabelText('确认新密码'))
    await user.type(within(dialog).getByLabelText('确认新密码'), 'new-password')
    await user.click(within(dialog).getByRole('button', { name: '保存更改' }))

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledWith(DEMO_NOTICE)
    })
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('renders the security page and email dialog in English', async () => {
    window.localStorage.setItem('console-locale', 'en')
    const user = userEvent.setup()
    renderPage()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Account security',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Account credentials' }),
    ).toBeInTheDocument()
    expect(screen.getByText('zhang@example.com')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Edit email' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Change password' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Change your email address.')).toBeInTheDocument()
    expect(screen.getByText('Change your login password.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit email' }))

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: 'Change email' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'Update the email address bound to the current account.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByLabelText('New email address'),
    ).toBeInTheDocument()
  })
})
