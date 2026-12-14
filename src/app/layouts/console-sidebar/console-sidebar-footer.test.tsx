import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

type ImageMode = 'load' | 'error'

let imageMode: ImageMode = 'load'

class MockImage {
  complete = true
  crossOrigin: string | null = null
  naturalWidth = imageMode === 'load' ? 1 : 0
  referrerPolicy = ''

  addEventListener() {}
  removeEventListener() {}
  set src(_value: string) {}
}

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

function stubImage(mode: ImageMode = 'load') {
  imageMode = mode
  vi.stubGlobal('Image', MockImage)
}

function renderFooter(overrides?: {
  authorName?: string
  authorAvatarUrl?: string | null
  onProfile?: () => void
  onLogout?: () => void
  logoutPending?: boolean
}) {
  return render(
    <SidebarProvider defaultOpen>
      <ConsoleSidebarFooter
        authorName={overrides?.authorName ?? 'Alice'}
        authorAvatarUrl={overrides?.authorAvatarUrl ?? null}
        onProfile={overrides?.onProfile ?? vi.fn()}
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
    stubImage()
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

  it('renders the author name and fallback avatar', () => {
    renderFooter({ authorName: 'Alice' })

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="avatar-fallback"] svg'),
    ).not.toBeNull()
    expect(
      document.querySelector('[data-slot="avatar-image"]'),
    ).not.toBeInTheDocument()
  })

  it('renders the avatar image when a url is provided', () => {
    renderFooter({ authorAvatarUrl: 'https://example.com/avatar.png' })

    expect(
      document.querySelector('[data-slot="avatar-image"]'),
    ).toHaveAttribute('src', 'https://example.com/avatar.png')
  })

  it('falls back to the avatar placeholder when the image fails', () => {
    stubImage('error')

    renderFooter({ authorAvatarUrl: 'https://example.com/avatar.png' })

    expect(
      document.querySelector('[data-slot="avatar-image"]'),
    ).not.toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="avatar-fallback"] svg'),
    ).not.toBeNull()
  })

  it('uses the author name in the account tooltip', async () => {
    renderFooter({ authorName: 'Alice' })

    const user = userEvent.setup()
    await user.hover(
      screen.getByRole('button', { name: 'layout.author.openMenu' }),
    )

    expect(
      await screen.findByRole('tooltip', { hidden: true }),
    ).toHaveTextContent('Alice')
  })

  it('prevents native drag on footer controls and keeps the footer unselectable', () => {
    renderFooter({ authorAvatarUrl: 'https://example.com/avatar.png' })

    const footer = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-footer"]',
    )

    expect(footer).toHaveClass('select-none')
    expect(
      screen.getByRole('button', { name: 'layout.author.openMenu' }),
    ).toHaveAttribute('draggable', 'false')
    expect(
      document.querySelector('[data-slot="avatar-image"]'),
    ).toHaveAttribute('draggable', 'false')
    expect(
      within(footer as HTMLElement).getByRole('button', {
        name: 'Toggle Sidebar',
      }),
    ).toHaveAttribute('draggable', 'false')
  })

  it('requests the profile route from the account menu', async () => {
    const onProfile = vi.fn()
    renderFooter({ onProfile })
    const user = await openAccountMenu()

    await user.click(
      screen.getByRole('menuitem', { name: 'layout.author.profile' }),
    )

    expect(onProfile).toHaveBeenCalledOnce()
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    )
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

  it('requests logout and lets the menu close', async () => {
    const onLogout = vi.fn()
    renderFooter({ onLogout })
    const user = await openAccountMenu()

    await user.click(
      screen.getByRole('menuitem', { name: 'layout.author.logout' }),
    )

    expect(onLogout).toHaveBeenCalledOnce()
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    )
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
