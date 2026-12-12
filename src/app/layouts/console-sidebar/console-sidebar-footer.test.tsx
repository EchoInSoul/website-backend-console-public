import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SidebarProvider } from '#/components/ui/sidebar'
import { ConsoleSidebarFooter } from './console-sidebar-footer'

const mocks = vi.hoisted(() => ({
  locale: 'zh-CN',
  theme: 'system',
  setLocale: vi.fn(),
  setTheme: vi.fn(),
  i18nT: vi.fn((key: string) => key),
  toastInfo: vi.fn(),
}))

vi.mock('#/integrations/i18n/i18n', () => ({
  i18n: { t: mocks.i18nT },
}))

vi.mock('#/integrations/i18n/use-locale', () => ({
  useLocale: () => ({
    locale: mocks.locale,
    setLocale: mocks.setLocale,
  }),
}))

vi.mock('#/integrations/theme/use-theme', () => ({
  useTheme: () => ({
    defaultTheme: 'system',
    resolvedTheme: mocks.theme === 'system' ? 'light' : mocks.theme,
    resetTheme: vi.fn(),
    setTheme: mocks.setTheme,
    theme: mocks.theme,
  }),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

vi.mock('sonner', () => ({
  toast: { info: mocks.toastInfo },
}))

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

function renderFooter(overrides?: {
  onLogout?: () => void
  logoutPending?: boolean
}) {
  return render(
    <SidebarProvider defaultOpen>
      <ConsoleSidebarFooter
        onLogout={overrides?.onLogout ?? vi.fn()}
        logoutPending={overrides?.logoutPending ?? false}
      />
    </SidebarProvider>,
  )
}

async function openAccountMenu() {
  const user = userEvent.setup()

  await user.click(
    screen.getByRole('button', { name: 'layout.author.openMenu' }),
  )
  await screen.findByRole('menu')

  return user
}

describe('ConsoleSidebarFooter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.locale = 'zh-CN'
    mocks.theme = 'system'
    mocks.setLocale.mockResolvedValue(undefined)
    stubMatchMedia(false)
    stubResizeObserver()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('keeps the account menu and sidebar trigger available', () => {
    renderFooter()

    expect(
      screen.getByRole('button', { name: 'layout.author.openMenu' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Toggle Sidebar' }),
    ).toBeInTheDocument()
  })

  it('reflects the current locale and switches language', async () => {
    renderFooter()
    const user = await openAccountMenu()

    await user.click(
      screen.getByRole('menuitem', { name: 'layout.author.language' }),
    )

    const zhRadio = await screen.findByRole('menuitemradio', {
      name: 'common.language.zhCN',
    })
    const enRadio = screen.getByRole('menuitemradio', {
      name: 'common.language.en',
    })

    expect(zhRadio).toHaveAttribute('aria-checked', 'true')
    expect(enRadio).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(enRadio)

    expect(mocks.setLocale).toHaveBeenCalledWith('en')
    await waitFor(() =>
      expect(mocks.toastInfo).toHaveBeenCalledWith(
        'common.language.switchedTo',
      ),
    )
    expect(mocks.i18nT).toHaveBeenCalledWith('common.language.en')
  })

  it('shows a localized notice when the language switch fails', async () => {
    mocks.setLocale.mockRejectedValue(new Error('switch failed'))
    renderFooter()
    const user = await openAccountMenu()

    await user.click(
      screen.getByRole('menuitem', { name: 'layout.author.language' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'common.language.en',
      }),
    )

    await waitFor(() =>
      expect(mocks.toastInfo).toHaveBeenCalledWith(
        'common.language.switchFailed',
      ),
    )
    expect(mocks.toastInfo).not.toHaveBeenCalledWith(
      'common.language.switchedTo',
    )
  })

  it('reflects the current theme and switches theme', async () => {
    mocks.theme = 'light'
    renderFooter()
    const user = await openAccountMenu()

    await user.click(
      screen.getByRole('menuitem', { name: 'layout.author.theme' }),
    )

    const lightRadio = await screen.findByRole('menuitemradio', {
      name: 'common.theme.light',
    })
    const darkRadio = screen.getByRole('menuitemradio', {
      name: 'common.theme.dark',
    })

    expect(lightRadio).toHaveAttribute('aria-checked', 'true')
    expect(darkRadio).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(darkRadio)

    expect(mocks.setTheme).toHaveBeenCalledWith('dark')
    expect(mocks.toastInfo).toHaveBeenCalledWith('common.theme.switchedTo')
  })

  it('invokes the logout callback without closing the menu', async () => {
    const onLogout = vi.fn()
    renderFooter({ onLogout })
    const user = await openAccountMenu()

    await user.click(
      screen.getByRole('menuitem', { name: 'layout.author.logout' }),
    )

    expect(onLogout).toHaveBeenCalledOnce()
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('disables the logout item and shows the pending label while logging out', async () => {
    const onLogout = vi.fn()
    renderFooter({ logoutPending: true, onLogout })
    const user = await openAccountMenu()

    expect(
      screen.queryByRole('menuitem', { name: 'layout.author.logout' }),
    ).not.toBeInTheDocument()

    const pendingItem = screen.getByRole('menuitem', {
      name: 'auth.logout.pending',
    })

    expect(pendingItem).toHaveAttribute('aria-disabled', 'true')
    await user.click(pendingItem)
    expect(onLogout).not.toHaveBeenCalled()
  })
})
