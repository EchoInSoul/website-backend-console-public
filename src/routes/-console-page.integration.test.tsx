import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderRouterTestApp } from '#/test/router-test-utils'

vi.mock('#/routes/-empty-route-page', () => ({
  EmptyRoutePage: () => <div data-testid="outlet-route-marker" />,
}))

type RouterTestApp = Awaited<ReturnType<typeof renderRouterTestApp>>

let app: RouterTestApp | null = null

afterEach(async () => {
  await app?.cleanup()
  app = null
})

async function renderApp(
  initialPath: string,
  options?: Parameters<typeof renderRouterTestApp>[1],
) {
  app = await renderRouterTestApp(initialPath, options)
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

  it('navigates to the account profile from the footer shortcut', async () => {
    const currentApp = await renderApp('/users')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/users')
    })

    await openFooterAccountMenu()
    await clickProfileShortcut()

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/account/profile')
    })
    await screen.findByTestId('outlet-route-marker')
    await waitForSettledPanel('secondary')
    await waitFor(() => {
      expect(
        document.querySelector(
          '[data-panel="secondary"] a[href="/account/profile"]',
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

  it('does not repeat authentication requests when switching account children', async () => {
    const currentApp = await renderApp('/account/profile')

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe('/account/profile')
    })
    await screen.findByTestId('outlet-route-marker')
    await waitFor(() => {
      expect(currentApp.counters.currentUser).toBe(1)
      expect(currentApp.counters.csrf).toBe(1)
    })

    fireEvent.click(await screen.findByRole('link', { name: /sessions|会话/i }))

    await waitFor(() => {
      expect(currentApp.router.state.location.pathname).toBe(
        '/account/sessions',
      )
    })
    await screen.findByTestId('outlet-route-marker')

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
