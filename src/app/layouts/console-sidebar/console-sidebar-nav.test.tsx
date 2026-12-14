import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderRouterTestApp } from '#/test/router-test-utils'

type RouterTestApp = Awaited<ReturnType<typeof renderRouterTestApp>>

let app: RouterTestApp | null = null

afterEach(async () => {
  await app?.cleanup()
  app = null
})

function linkInPanel(panel: 'primary' | 'secondary', path: string) {
  return document.querySelector<HTMLAnchorElement>(
    `[data-panel="${panel}"] a[href="${path}"]`,
  )
}

async function waitForLink(panel: 'primary' | 'secondary', path: string) {
  await waitFor(() => {
    expect(linkInPanel(panel, path)).not.toBeNull()
  })

  return linkInPanel(panel, path) as HTMLAnchorElement
}

async function waitForSettledPanel(panel: 'primary' | 'secondary') {
  await waitFor(() => {
    const panels = document.querySelectorAll('[data-panel]')

    expect(panels).toHaveLength(1)
    expect(panels[0]).toHaveAttribute('data-panel', panel)
  })
}

async function openMobileSidebar() {
  const triggers = await screen.findAllByRole('button', {
    name: 'Toggle Sidebar',
  })

  fireEvent.click(triggers[0])
  await screen.findByRole('dialog')
}

describe('ConsoleSidebarNav real router navigation', () => {
  it('navigates to /users and marks it active', async () => {
    app = await renderRouterTestApp('/', { role: 'admin' })
    const usersLink = await waitForLink('primary', '/users')

    fireEvent.click(usersLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/users')
    })
    await waitFor(() => {
      expect(linkInPanel('primary', '/users')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('prevents native drag on sidebar navigation links and the back button', async () => {
    app = await renderRouterTestApp('/users', { role: 'admin' })

    const usersLink = await waitForLink('primary', '/users')
    const accountLink = await waitForLink('primary', '/account/profile')

    expect(usersLink).toHaveAttribute('draggable', 'false')
    expect(accountLink).toHaveAttribute('draggable', 'false')

    fireEvent.click(accountLink)
    await waitForSettledPanel('secondary')

    expect(linkInPanel('secondary', '/account/profile')).toHaveAttribute(
      'draggable',
      'false',
    )
    expect(linkInPanel('secondary', '/account/security')).toHaveAttribute(
      'draggable',
      'false',
    )
    expect(linkInPanel('secondary', '/account/sessions')).toHaveAttribute(
      'draggable',
      'false',
    )
    expect(screen.getByRole('button', { name: /返回|back/i })).toHaveAttribute(
      'draggable',
      'false',
    )
  })

  it('navigates Account to profile and opens the secondary panel', async () => {
    app = await renderRouterTestApp('/', { role: 'admin' })
    const accountLink = await waitForLink('primary', '/account/profile')

    fireEvent.click(accountLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/profile')
    })
    await waitForSettledPanel('secondary')
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/profile')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('navigates Security and marks the active leaf', async () => {
    app = await renderRouterTestApp('/account/profile', { role: 'admin' })
    const securityLink = await waitForLink('secondary', '/account/security')

    fireEvent.click(securityLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/security')
    })
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/security')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('navigates Sessions and marks the active leaf', async () => {
    app = await renderRouterTestApp('/account/profile', { role: 'admin' })
    const sessionsLink = await waitForLink('secondary', '/account/sessions')

    fireEvent.click(sessionsLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/sessions')
    })
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/sessions')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('navigates back to Profile from Sessions', async () => {
    app = await renderRouterTestApp('/account/sessions', { role: 'admin' })
    const profileLink = await waitForLink('secondary', '/account/profile')

    fireEvent.click(profileLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/profile')
    })
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/profile')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('opens the secondary panel for deep links', async () => {
    app = await renderRouterTestApp('/account/sessions', { role: 'admin' })

    await waitForSettledPanel('secondary')
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/sessions')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('does not flash the Account parent as active while entering the secondary panel', async () => {
    app = await renderRouterTestApp('/users', { role: 'admin' })
    const accountLink = await waitForLink('primary', '/account/profile')

    fireEvent.click(accountLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/profile')
      expect(document.querySelectorAll('[data-panel]')).toHaveLength(2)
    })

    expect(
      document.querySelector(
        '[data-panel="primary"] a[href="/account/profile"]',
      ),
    ).toHaveAttribute('data-active', 'false')
  })

  it('hands off the active state during the secondary-to-primary transition', async () => {
    app = await renderRouterTestApp('/account/profile', { role: 'admin' })

    await waitForSettledPanel('secondary')
    fireEvent.click(screen.getByRole('button', { name: /返回|back/i }))

    await waitFor(() => {
      expect(document.querySelectorAll('[data-panel]')).toHaveLength(2)
    })

    expect(
      document.querySelector(
        '[data-panel="primary"] a[href="/account/profile"]',
      ),
    ).toHaveAttribute('data-active', 'true')
    expect(
      document.querySelector(
        '[data-panel="secondary"] a[href="/account/profile"]',
      ),
    ).toHaveAttribute('data-active', 'true')

    await waitForSettledPanel('primary')
    expect(
      document.querySelector(
        '[data-panel="primary"] a[href="/account/profile"]',
      ),
    ).toHaveAttribute('data-active', 'true')
  })

  it('keeps the URL when closing the secondary panel and reopens on Account click', async () => {
    app = await renderRouterTestApp('/account/profile', { role: 'admin' })

    await waitForSettledPanel('secondary')
    fireEvent.click(screen.getByRole('button', { name: /返回|back/i }))

    await waitForSettledPanel('primary')
    expect(app.router.state.location.pathname).toBe('/account/profile')
    await waitFor(() => {
      expect(linkInPanel('primary', '/account/profile')).toHaveAttribute(
        'data-active',
        'true',
      )
    })

    await app.router.navigate({ to: '/account/profile' })
    await waitForSettledPanel('primary')

    fireEvent.click(await waitForLink('primary', '/account/profile'))

    await waitForSettledPanel('secondary')
    expect(app.router.state.location.pathname).toBe('/account/profile')
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/profile')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('reopens the secondary panel after switching account children', async () => {
    app = await renderRouterTestApp('/account/profile', { role: 'admin' })

    await waitForSettledPanel('secondary')
    fireEvent.click(screen.getByRole('button', { name: /返回|back/i }))
    await waitForSettledPanel('primary')

    await app.router.navigate({
      to: '/account/sessions',
      search: { page: 1, sortBy: 'createdAt', sortOrder: 'desc' },
    })

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/sessions')
    })
    await waitForSettledPanel('secondary')
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/sessions')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('synchronizes panel and active state with browser history', async () => {
    app = await renderRouterTestApp('/users', { role: 'admin' })

    fireEvent.click(await waitForLink('primary', '/account/profile'))
    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/profile')
    })
    await waitForSettledPanel('secondary')

    app.history.back()

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/users')
    })
    await waitForSettledPanel('primary')
    await waitFor(() => {
      expect(linkInPanel('primary', '/users')).toHaveAttribute(
        'data-active',
        'true',
      )
    })

    app.history.forward()

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/profile')
    })
    await waitForSettledPanel('secondary')
  })

  it('keeps the mobile sheet open for a same-path leaf link', async () => {
    app = await renderRouterTestApp('/users', { role: 'admin', mobile: true })
    await openMobileSidebar()

    const usersLink = await waitForLink('primary', '/users')

    expect(usersLink).toHaveAttribute('draggable', 'false')

    fireEvent.click(usersLink)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(app.router.state.location.pathname).toBe('/users')
  })

  it('keeps the mobile sheet open for a same-path profile link', async () => {
    app = await renderRouterTestApp('/account/profile', {
      role: 'admin',
      mobile: true,
    })
    await openMobileSidebar()

    fireEvent.click(await waitForLink('secondary', '/account/profile'))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(app.router.state.location.pathname).toBe('/account/profile')
  })

  it('keeps the mobile sheet open for a same-path sessions link', async () => {
    app = await renderRouterTestApp('/account/sessions', {
      role: 'admin',
      mobile: true,
    })
    await openMobileSidebar()

    fireEvent.click(await waitForLink('secondary', '/account/sessions'))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(app.router.state.location.pathname).toBe('/account/sessions')
  })

  it('keeps the mobile sheet open when a leaf link changes the pathname', async () => {
    app = await renderRouterTestApp('/account/profile', {
      role: 'admin',
      mobile: true,
    })
    await openMobileSidebar()

    fireEvent.click(await waitForLink('secondary', '/account/sessions'))

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/sessions')
    })
    await waitForSettledPanel('secondary')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await waitFor(() => {
      expect(linkInPanel('secondary', '/account/sessions')).toHaveAttribute(
        'data-active',
        'true',
      )
    })
  })

  it('keeps the mobile sheet open when Account does not change the pathname', async () => {
    app = await renderRouterTestApp('/account/profile', {
      role: 'admin',
      mobile: true,
    })
    await openMobileSidebar()
    await waitForSettledPanel('secondary')

    fireEvent.click(screen.getByRole('button', { name: /返回|back/i }))
    await waitForSettledPanel('primary')

    fireEvent.click(await waitForLink('primary', '/account/profile'))

    await waitForSettledPanel('secondary')
    expect(app.router.state.location.pathname).toBe('/account/profile')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('keeps the mobile sheet open when Account changes the pathname', async () => {
    app = await renderRouterTestApp('/users', { role: 'admin', mobile: true })
    await openMobileSidebar()

    fireEvent.click(await waitForLink('primary', '/account/profile'))

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/account/profile')
    })
    await waitForSettledPanel('secondary')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('keeps the collapsed desktop sidebar state when navigating', async () => {
    app = await renderRouterTestApp('/', { role: 'admin' })
    const triggers = await screen.findAllByRole('button', {
      name: 'Toggle Sidebar',
    })

    fireEvent.click(triggers[0])

    await waitFor(() => {
      expect(
        document.querySelector('[data-slot="sidebar"][data-state="collapsed"]'),
      ).not.toBeNull()
    })

    const usersLink = await waitForLink('primary', '/users')

    expect(usersLink).toHaveAttribute('draggable', 'false')

    fireEvent.click(usersLink)

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/users')
    })
    expect(
      document.querySelector('[data-slot="sidebar"][data-state="collapsed"]'),
    ).not.toBeNull()
  })

  it('handles reduced motion without animation-dependent failures', async () => {
    app = await renderRouterTestApp('/account/profile', {
      role: 'admin',
      reducedMotion: true,
    })

    await waitForSettledPanel('secondary')
    fireEvent.click(screen.getByRole('button', { name: /返回|back/i }))
    await waitForSettledPanel('primary')
    expect(app.router.state.location.pathname).toBe('/account/profile')
  })
})
