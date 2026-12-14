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
import { AccountSessionsPage } from './account-sessions-page'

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

const DEMO_NOTICE = '当前为 UI 演示，尚未接入撤销接口。'

describe('AccountSessionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders the sessions table with the demo devices', () => {
    render(<AccountSessionsPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: '会话管理' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('查看并管理已登录此账户的设备。'),
    ).toBeInTheDocument()

    for (const column of [
      '设备',
      '类型',
      '位置',
      '状态',
      '最后活跃',
      '创建时间',
    ]) {
      expect(screen.getByText(column)).toBeInTheDocument()
    }

    expect(screen.getByText('MacBook Pro')).toBeInTheDocument()
    expect(screen.getByText('iPhone 15')).toBeInTheDocument()
    expect(screen.getByText('iPad Air')).toBeInTheDocument()
    expect(screen.getByText('Dell XPS')).toBeInTheDocument()
    expect(screen.getByText(/登录设备/)).toBeInTheDocument()
  })

  it('opens the revoke dialog from the row menu and only shows the demo notice', async () => {
    const user = userEvent.setup()
    render(<AccountSessionsPage />)

    await user.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: /撤销会话/ }))

    const dialog = await screen.findByRole('alertdialog')

    expect(
      within(dialog).getByRole('heading', { name: '撤销会话' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        '确定撤销 iPhone 15 上的会话吗？该设备需要重新登录。',
      ),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(toast.info).not.toHaveBeenCalled()

    await user.click(
      screen.getByRole('button', { name: '打开 iPhone 15 的会话菜单' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: /撤销会话/ }))

    const nextDialog = await screen.findByRole('alertdialog')

    await user.click(within(nextDialog).getByRole('button', { name: '撤销' }))

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledWith(DEMO_NOTICE)
    })
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('filters by search and uses the bulk revoke toolbar', async () => {
    const user = userEvent.setup()
    render(<AccountSessionsPage />)

    await user.type(
      screen.getByRole('searchbox', { name: '搜索会话' }),
      'iPhone',
    )

    expect(screen.getByText('iPhone 15')).toBeInTheDocument()
    expect(screen.queryByText('MacBook Pro')).not.toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox', { name: '搜索会话' }))

    await user.click(screen.getByRole('checkbox', { name: '选择 iPhone 15' }))

    const revokeSelected = await screen.findByRole('button', {
      name: /撤销选中/,
    })

    await user.click(revokeSelected)

    const dialog = await screen.findByRole('alertdialog')

    expect(
      within(dialog).getByRole('heading', { name: '撤销选中的会话' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        '确定撤销选中的 1 个会话吗？这些设备需要重新登录。',
      ),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: '撤销' }))

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledWith(DEMO_NOTICE)
    })
  })
})
