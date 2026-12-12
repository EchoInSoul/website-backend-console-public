import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SidebarProvider } from '#/components/ui/sidebar'
import { ConsoleSidebarNav } from './console-sidebar-nav'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

type RenderNavOptions = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function renderNav(options?: RenderNavOptions) {
  return render(
    <SidebarProvider
      defaultOpen
      {...(options?.open !== undefined ? { open: options.open } : {})}
      {...(options?.onOpenChange ? { onOpenChange: options.onOpenChange } : {})}
    >
      <ConsoleSidebarNav />
    </SidebarProvider>,
  )
}

function stubMatchMedia(mobile: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: mobile && query.includes('max-width'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

describe('ConsoleSidebarNav', () => {
  beforeEach(() => {
    stubMatchMedia(false)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders the configured primary items with accessible names', () => {
    renderNav()

    expect(
      screen.getByRole('button', { name: 'layout.nav.account' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'layout.nav.users' }),
    ).toBeInTheDocument()
  })

  it('enters the account panel and returns to the primary panel', async () => {
    renderNav()

    fireEvent.click(screen.getByRole('button', { name: 'layout.nav.account' }))

    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: 'layout.nav.back: layout.nav.account',
        }),
      ).toBeInTheDocument(),
    )
    expect(
      screen.getByRole('button', { name: 'layout.nav.profile' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'layout.nav.sessions' }),
    ).toBeInTheDocument()

    await new Promise((resolve) => {
      setTimeout(resolve, 350)
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'layout.nav.back: layout.nav.account',
      }),
    )

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'layout.nav.account' }),
      ).toBeInTheDocument(),
    )
    expect(
      screen.getByRole('button', { name: 'layout.nav.users' }),
    ).toBeInTheDocument()
  })

  it('does not change desktop sidebar state when entering account on mobile', async () => {
    stubMatchMedia(true)
    const onOpenChange = vi.fn()
    renderNav({ open: false, onOpenChange })

    fireEvent.click(screen.getByRole('button', { name: 'layout.nav.account' }))

    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: 'layout.nav.back: layout.nav.account',
        }),
      ).toBeInTheDocument(),
    )
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('keeps accessible names in the desktop collapsed state', () => {
    renderNav({ open: false })

    const accountButton = screen.getByRole('button', {
      name: 'layout.nav.account',
    })
    const usersButton = screen.getByRole('button', {
      name: 'layout.nav.users',
    })

    expect(accountButton).toHaveAttribute('aria-label', 'layout.nav.account')
    expect(usersButton).toHaveAttribute('aria-label', 'layout.nav.users')
  })
})
