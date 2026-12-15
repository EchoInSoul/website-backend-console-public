import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { clearCsrfToken } from '#/integrations/auth/csrf-token'
import { renderRouterTestApp } from '#/test/router-test-utils'

vi.mock('#/routes/-empty-route-page', () => ({
  EmptyRoutePage: () => <div data-testid="outlet-route-marker" />,
}))

vi.mock('#/features/admin/users', () => ({
  DEFAULT_USERS_SEARCH: { page: 1 },
  USERS_MAX_PAGE: 501,
}))

vi.mock('#/features/admin/users/pages', () => ({
  UsersPage: () => <div data-testid="outlet-route-marker" />,
}))

type RouterTestApp = Awaited<ReturnType<typeof renderRouterTestApp>>

let app: RouterTestApp | null = null

afterEach(async () => {
  await app?.cleanup()
  app = null
  vi.restoreAllMocks()
})

async function renderApp(
  initialPath: string,
  options?: Parameters<typeof renderRouterTestApp>[1],
) {
  app = await renderRouterTestApp(initialPath, {
    role: 'admin',
    ...options,
  })
  return app
}

async function openFooterAccountMenu() {
  const user = userEvent.setup()

  await user.click(
    await screen.findByRole('button', {
      name: /打开账号菜单|open account menu/i,
    }),
  )
  await screen.findByRole('menu')
}

async function clickProfileShortcut() {
  const user = userEvent.setup()

  await user.click(
    await screen.findByRole('menuitem', {
      name: /个人资料|profile/i,
    }),
  )
}

async function waitForSettledPanel(panel: 'primary' | 'secondary') {
  await waitFor(() => {
    const panels = document.querySelectorAll('[data-panel]')

    expect(panels).toHaveLength(1)
    expect(panels[0]).toHaveAttribute('data-panel', panel)
  })
}

describe('ConsolePage router integration', () => {
  it('renders the matched child route inside the real ConsoleShell outlet', async () => {
    const currentApp = await renderApp('/users')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/users')
    })

    const marker = await screen.findByTestId('outlet-route-marker')
    const sidebarInset = document.querySelector('[data-slot="sidebar-inset"]')

    expect(sidebarInset).not.toBeNull()
    expect(sidebarInset).toContainElement(marker)
    expect(
      document.querySelectorAll('[data-slot="sidebar-inset"]'),
    ).toHaveLength(1)
  })

  it('re-checks the admin guard after the session generation changes', async () => {
    const currentApp = await renderApp('/users')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/users')
    })
    await screen.findByTestId('outlet-route-marker')

    const baseAdapter = axiosInstance.defaults.adapter
    let demoted = false

    axiosInstance.defaults.adapter = async (config) => {
      if (demoted && (config.url ?? '').endsWith('/api/v1/user/me')) {
        return {
          config,
          data: {
            data: {
              user: {
                id: 'user-1',
                username: 'test_user',
                email: 'test@example.com',
                nickname: 'Test User',
                avatar: null,
                role: 'user',
                status: 'active',
                createdAt: 1_700_000_000,
                updatedAt: 1_700_000_000,
              },
            },
          },
          headers: {},
          status: 200,
          statusText: 'OK',
        }
      }

      if (typeof baseAdapter === 'function') {
        return baseAdapter(config)
      }

      throw new Error('Missing router test adapter')
    }

    demoted = true
    clearCsrfToken()

    await act(async () => {
      await currentApp.router
        .navigate({ to: '/account/profile' })
        .catch(() => undefined)
    })

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/login')
    })
  })

  it('navigates to the account profile from the footer shortcut', async () => {
    const originalResolvedOptions =
      Intl.DateTimeFormat.prototype.resolvedOptions

    window.localStorage.setItem('console-locale', 'zh-CN')
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      ...originalResolvedOptions.call(new Intl.DateTimeFormat('zh-CN')),
      timeZone: 'Asia/Singapore',
    })

    const currentApp = await renderApp('/users')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/users')
    })

    await openFooterAccountMenu()
    await clickProfileShortcut()

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/account/profile')
    })
    await screen.findByRole('heading', { level: 1, name: '个人资料' })

    const header = document.querySelector<HTMLElement>(
      '[data-slot="settings-page-header"]',
    )
    const card = document.querySelector<HTMLElement>(
      '[data-slot="settings-card-content"]',
    )

    expect(header).not.toBeNull()
    expect(card).not.toBeNull()
    expect(
      document.querySelector('[data-slot="settings-page-header-left"]'),
    ).not.toBeNull()
    expect(
      document.querySelector('[data-slot="settings-page-header-right"]'),
    ).not.toBeNull()
    expect(
      await within(header as HTMLElement).findByText('Test User'),
    ).toBeInTheDocument()
    expect(
      within(header as HTMLElement).getByText('test@example.com'),
    ).toBeInTheDocument()
    expect(
      within(header as HTMLElement).getByText('管理员'),
    ).toBeInTheDocument()
    expect(
      await within(header as HTMLElement).findByText('1 个有效会话'),
    ).toBeInTheDocument()
    expect(
      within(header as HTMLElement).getByText('登录会话'),
    ).toBeInTheDocument()
    expect(
      within(header as HTMLElement).getByText('最近活动'),
    ).toBeInTheDocument()
    expect(
      within(card as HTMLElement).getByText('Test User'),
    ).toBeInTheDocument()
    expect(
      within(card as HTMLElement).getByText('test_use…'),
    ).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText('管理员')).toBeInTheDocument()
    expect(
      within(card as HTMLElement).getByText('2023年11月15日 06:13'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: '昵称' }),
    ).not.toBeInTheDocument()
    expect(
      within(card as HTMLElement).getByRole('button', { name: '编辑昵称' }),
    ).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText('昵称')).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText('用户名')).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText('头像')).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText('角色')).toBeInTheDocument()
    expect(
      within(card as HTMLElement).getByText('注册时间'),
    ).toBeInTheDocument()
    await waitForSettledPanel('secondary')
    await waitFor(() => {
      expect(
        document.querySelector(
          '[data-panel="secondary"] a[href="/account/profile"]',
        ),
      ).toHaveAttribute('data-active', 'true')
    })
  })

  it('navigates to account security from the sidebar and marks the leaf active', async () => {
    const currentApp = await renderApp('/account/profile')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/account/profile')
    })
    await screen.findByRole('heading', { level: 1, name: '个人资料' })

    fireEvent.click(await screen.findByRole('link', { name: '账户安全' }))

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe(
        '/account/security',
      )
    })
    await screen.findByRole('heading', { level: 1, name: '账户安全' })
    expect(screen.getByText('账户凭据')).toBeInTheDocument()
    expect(screen.getByText('更改邮箱地址。')).toBeInTheDocument()
    expect(screen.getByText('更改登录密码。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '编辑邮箱' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '更改密码' })).toBeInTheDocument()

    await waitForSettledPanel('secondary')
    await waitFor(() => {
      expect(
        document.querySelector(
          '[data-panel="secondary"] a[href="/account/security"]',
        ),
      ).toHaveAttribute('data-active', 'true')
    })
  })

  it('keeps the manually collapsed account panel for the current profile shortcut', async () => {
    const currentApp = await renderApp('/account/profile')

    await waitForSettledPanel('secondary')
    fireEvent.click(screen.getByRole('button', { name: /返回|back/i }))
    await waitForSettledPanel('primary')

    await openFooterAccountMenu()
    await clickProfileShortcut()

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/account/profile')
    })
    await waitForSettledPanel('primary')
    expect(document.querySelector('[data-panel="secondary"]')).toBeNull()
  })

  it('keeps selection disabled inside the sidebar and disables native drag on triggers', async () => {
    const currentApp = await renderApp('/users')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/users')
    })

    const header = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-header"]',
    )
    const content = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-content"]',
    )
    const footer = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-footer"]',
    )
    const sidebarInset = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-inset"]',
    )

    expect(header).toHaveClass('select-none')
    expect(content).toHaveClass('select-none')
    expect(footer).toHaveClass('select-none')
    expect(sidebarInset).not.toHaveClass('select-none')

    const insetHeader = sidebarInset?.querySelector('header')

    expect(insetHeader).not.toBeNull()
    expect(
      within(insetHeader as HTMLElement).getByRole('button', {
        name: 'Toggle Sidebar',
      }),
    ).toHaveAttribute('draggable', 'false')
    expect(
      within(footer as HTMLElement).getByRole('button', {
        name: 'Toggle Sidebar',
      }),
    ).toHaveAttribute('draggable', 'false')
  })

  it('keeps the sidebar selection rules when the mobile sheet is open', async () => {
    const currentApp = await renderApp('/users', { mobile: true })

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/users')
    })

    const trigger = (
      await screen.findAllByRole('button', { name: 'Toggle Sidebar' })
    )[0]

    expect(trigger).toHaveAttribute('draggable', 'false')

    await userEvent.setup().click(trigger)
    await screen.findByRole('dialog')

    expect(document.querySelector('[data-slot="sidebar-header"]')).toHaveClass(
      'select-none',
    )
    expect(document.querySelector('[data-slot="sidebar-content"]')).toHaveClass(
      'select-none',
    )
    expect(document.querySelector('[data-slot="sidebar-footer"]')).toHaveClass(
      'select-none',
    )
  })

  it('does not repeat authentication requests when switching account children', async () => {
    const currentApp = await renderApp('/account/profile')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/account/profile')
    })
    await screen.findByRole('heading', { level: 1, name: '个人资料' })

    const header = document.querySelector<HTMLElement>(
      '[data-slot="settings-page-header"]',
    )

    expect(header).not.toBeNull()
    await within(header as HTMLElement).findByText('Test User')
    await waitFor(() => {
      expect(currentApp.counters.currentUser).toBe(1)
      expect(currentApp.counters.csrf).toBe(1)
    })

    fireEvent.click(
      await screen.findByRole('link', { name: /sessions?|会话/i }),
    )

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe(
        '/account/sessions',
      )
    })
    await screen.findByRole('heading', { level: 1, name: '会话管理' })
    expect(
      screen.getByText('查看并管理已登录此账户的设备。'),
    ).toBeInTheDocument()

    expect(currentApp.counters.currentUser).toBe(1)
    expect(currentApp.counters.csrf).toBe(1)
  })

  it.each(['unauthenticated', 'user-error', 'csrf-error'] as const)(
    'redirects to login when auth is %s',
    async (auth) => {
      const currentApp = await renderApp('/users', { auth })

      await waitFor(() => {
        expect(currentApp.router.state.location.pathname).toBe('/login')
      })

      expect(
        screen.queryByTestId('outlet-route-marker'),
      ).not.toBeInTheDocument()
    },
  )
})
