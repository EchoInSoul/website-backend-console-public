import { fireEvent, screen, waitFor } from '@testing-library/react'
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
