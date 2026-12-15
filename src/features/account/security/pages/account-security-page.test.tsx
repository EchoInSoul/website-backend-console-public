import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { AccountSecurityPage } from './account-security-page'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
  },
}))

const DEMO_NOTICE = '当前为 UI 演示，尚未接入保存接口。'

describe('AccountSecurityPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders only the email and password credential settings', () => {
    render(<AccountSecurityPage />)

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
    expect(screen.getByRole('button', { name: '更改邮箱' })).toBeInTheDocument()

    expect(screen.getByText('登录密码')).toBeInTheDocument()
    expect(screen.getByText('更改登录密码。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '更改密码' })).toBeInTheDocument()

    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('opens the email dialog and keeps saving as a UI-only demo', async () => {
    const user = userEvent.setup()
    render(<AccountSecurityPage />)

    await user.click(screen.getByRole('button', { name: '更改邮箱' }))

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
    render(<AccountSecurityPage />)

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
})
