import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConsolePage } from './-console-page'

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  isPending: false,
  navigate: vi.fn(),
  toastInfo: vi.fn(),
}))

vi.mock('#/app/layouts/console-shell', () => ({
  ConsoleShell: ({
    onLogout,
    logoutPending,
  }: {
    onLogout: () => void
    logoutPending: boolean
  }) => (
    <div>
      <button type="button" onClick={onLogout}>
        Trigger logout
      </button>
      <span data-testid="logout-pending">{String(logoutPending)}</span>
    </div>
  ),
}))

vi.mock('#/features/auth', () => ({
  useLogoutMutation: () => ({
    isPending: mocks.isPending,
    mutateAsync: mocks.mutateAsync,
  }),
}))

vi.mock('@tanstack/react-router', () => ({
  useRouter: () => ({ navigate: mocks.navigate }),
}))

vi.mock('sonner', () => ({
  toast: { info: mocks.toastInfo },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe('ConsolePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.isPending = false
    mocks.navigate.mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
  })

  it('renders the shell with the current logout pending state', () => {
    mocks.isPending = true

    render(<ConsolePage />)

    expect(screen.getByTestId('logout-pending')).toHaveTextContent('true')
  })

  it('waits for the logout mutation before navigating', async () => {
    let resolveLogout!: () => void
    mocks.mutateAsync.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve
        }),
    )

    render(<ConsolePage />)

    fireEvent.click(screen.getByRole('button', { name: 'Trigger logout' }))
    await Promise.resolve()

    expect(mocks.mutateAsync).toHaveBeenCalledOnce()
    expect(mocks.navigate).not.toHaveBeenCalled()

    resolveLogout()

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({
        to: '/login',
        replace: true,
      }),
    )
  })

  it('shows feedback and does not navigate when logout fails', async () => {
    mocks.mutateAsync.mockRejectedValue(new Error('network'))

    render(<ConsolePage />)

    fireEvent.click(screen.getByRole('button', { name: 'Trigger logout' }))

    await waitFor(() =>
      expect(mocks.toastInfo).toHaveBeenCalledWith('auth.logout.failed'),
    )
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('ignores logout triggers while the mutation is pending', async () => {
    mocks.isPending = true

    render(<ConsolePage />)

    fireEvent.click(screen.getByRole('button', { name: 'Trigger logout' }))
    await Promise.resolve()

    expect(mocks.mutateAsync).not.toHaveBeenCalled()
  })
})
