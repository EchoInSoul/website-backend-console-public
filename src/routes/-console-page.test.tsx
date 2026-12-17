import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveStorageUrl } from '#/integrations/api/storage-url'
import { ConsolePage } from './-console-page'

type CurrentUser = {
  nickname: string
  avatar: { mediaId: string; url: string } | null
}

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  isPending: false,
  navigate: vi.fn(),
  toastInfo: vi.fn(),
  toastSuccess: vi.fn(),
  i18nT: vi.fn((key: string) => key),
  currentUser: null as CurrentUser | null,
  currentUserQueryKey: ['auth', 'current-user'] as const,
  currentUserQueryFn: vi.fn(),
}))

vi.mock('#/app/layouts/console-shell', () => ({
  ConsoleShell: ({
    authorName,
    authorAvatarUrl,
    onLogout,
    logoutPending,
  }: {
    authorName: string
    authorAvatarUrl: string | null
    onLogout: () => void
    logoutPending: boolean
  }) => (
    <div>
      <span data-testid="author-name">{authorName}</span>
      <span data-testid="author-avatar">{authorAvatarUrl ?? 'none'}</span>
      <button type="button" onClick={onLogout}>
        Trigger logout
      </button>
      <span data-testid="logout-pending">{String(logoutPending)}</span>
    </div>
  ),
}))

vi.mock('#/features/auth', () => ({
  currentUserQueryOptions: {
    queryKey: mocks.currentUserQueryKey,
    queryFn: mocks.currentUserQueryFn,
  },
  useCurrentUser: () => ({ data: mocks.currentUser }),
  useLogoutMutation: () => ({
    isPending: mocks.isPending,
    mutateAsync: mocks.mutateAsync,
  }),
}))

vi.mock('@tanstack/react-router', () => ({
  Outlet: () => null,
  useRouter: () => ({ navigate: mocks.navigate }),
}))

vi.mock('#/integrations/i18n/i18n', () => ({
  i18n: { t: mocks.i18nT },
}))

vi.mock('sonner', () => ({
  toast: {
    info: mocks.toastInfo,
    success: mocks.toastSuccess,
  },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  queryClient.setQueryData(mocks.currentUserQueryKey, mocks.currentUser)

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ConsolePage />
      </QueryClientProvider>,
    ),
  }
}

async function openLogoutConfirm() {
  fireEvent.click(screen.getByRole('button', { name: 'Trigger logout' }))
  await screen.findByText('auth.logout.confirmTitle')
}

describe('ConsolePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.isPending = false
    mocks.currentUser = null
    mocks.navigate.mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
  })

  it('passes the current user name and avatar to the shell', () => {
    mocks.currentUser = {
      nickname: 'Alice',
      avatar: { mediaId: 'media-1', url: 'https://example.com/avatar.png' },
    }

    renderPage()

    expect(screen.getByTestId('author-name')).toHaveTextContent('Alice')
    expect(screen.getByTestId('author-avatar')).toHaveTextContent(
      'https://example.com/avatar.png',
    )
  })

  it('resolves a root-relative avatar url against the API origin', () => {
    mocks.currentUser = {
      nickname: 'Alice',
      avatar: { mediaId: 'media-1', url: '/storage/avatars/a.png' },
    }

    renderPage()

    expect(screen.getByTestId('author-avatar')).toHaveTextContent(
      resolveStorageUrl('/storage/avatars/a.png'),
    )
  })

  it('falls back to the localized name when nickname is blank', () => {
    mocks.currentUser = {
      nickname: '   ',
      avatar: { mediaId: 'media-1', url: 'https://example.com/avatar.png' },
    }

    renderPage()

    expect(screen.getByTestId('author-name')).toHaveTextContent(
      'layout.author.placeholderName',
    )
    expect(screen.getByTestId('author-avatar')).toHaveTextContent(
      'https://example.com/avatar.png',
    )
  })

  it('passes null when avatar is missing', () => {
    mocks.currentUser = {
      nickname: 'Alice',
      avatar: null,
    }

    renderPage()

    expect(screen.getByTestId('author-name')).toHaveTextContent('Alice')
    expect(screen.getByTestId('author-avatar')).toHaveTextContent('none')
  })

  it('passes null when avatar url is blank', () => {
    mocks.currentUser = {
      nickname: 'Alice',
      avatar: { mediaId: 'media-1', url: '   ' },
    }

    renderPage()

    expect(screen.getByTestId('author-name')).toHaveTextContent('Alice')
    expect(screen.getByTestId('author-avatar')).toHaveTextContent('none')
  })

  it('uses default author data when the current user is unavailable', () => {
    renderPage()

    expect(screen.getByTestId('author-name')).toHaveTextContent(
      'layout.author.placeholderName',
    )
    expect(screen.getByTestId('author-avatar')).toHaveTextContent('none')
  })

  it('reuses the fresh current user query without refetching', async () => {
    mocks.currentUser = {
      nickname: 'Alice',
      avatar: null,
    }

    renderPage()
    await Promise.resolve()

    expect(mocks.currentUserQueryFn).not.toHaveBeenCalled()
  })

  it('passes the pending state to the shell', () => {
    mocks.isPending = true

    renderPage()

    expect(screen.getByTestId('logout-pending')).toHaveTextContent('true')
  })

  it('opens the confirmation dialog without calling the mutation', async () => {
    renderPage()

    await openLogoutConfirm()

    expect(mocks.mutateAsync).not.toHaveBeenCalled()
  })

  it('closes the confirmation dialog without logging out when cancelled', async () => {
    renderPage()
    await openLogoutConfirm()

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }))

    await waitFor(() =>
      expect(
        screen.queryByText('auth.logout.confirmTitle'),
      ).not.toBeInTheDocument(),
    )
    expect(mocks.mutateAsync).not.toHaveBeenCalled()
  })

  it('logs out only after confirmation and navigates on success', async () => {
    let resolveLogout!: () => void
    mocks.mutateAsync.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve
        }),
    )

    const { queryClient, rerender } = renderPage()
    await openLogoutConfirm()
    fireEvent.click(
      screen.getByRole('button', { name: 'auth.logout.confirmAction' }),
    )

    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledOnce())
    expect(mocks.navigate).not.toHaveBeenCalled()

    mocks.isPending = true
    rerender(
      <QueryClientProvider client={queryClient}>
        <ConsolePage />
      </QueryClientProvider>,
    )

    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'auth.logout.confirmAction' }),
    ).toBeDisabled()
    expect(screen.getByRole('button', { name: 'common.close' })).toBeDisabled()

    resolveLogout()

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({
        to: '/login',
        replace: true,
      }),
    )
    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith('auth.logout.success'),
    )
    await waitFor(() =>
      expect(
        screen.queryByText('auth.logout.confirmTitle'),
      ).not.toBeInTheDocument(),
    )
  })

  it('ignores a second confirmation before pending state renders', async () => {
    mocks.mutateAsync.mockImplementation(() => new Promise(() => {}))

    renderPage()
    await openLogoutConfirm()

    const confirmButton = screen.getByRole('button', {
      name: 'auth.logout.confirmAction',
    })

    fireEvent.click(confirmButton)
    fireEvent.click(confirmButton)

    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledOnce())
  })

  it('shows feedback, keeps the dialog open, and does not navigate when logout fails', async () => {
    mocks.mutateAsync.mockRejectedValue(new Error('network'))

    renderPage()
    await openLogoutConfirm()
    fireEvent.click(
      screen.getByRole('button', { name: 'auth.logout.confirmAction' }),
    )

    await waitFor(() =>
      expect(mocks.toastInfo).toHaveBeenCalledWith('auth.logout.failed'),
    )
    expect(mocks.toastSuccess).not.toHaveBeenCalled()
    expect(mocks.navigate).not.toHaveBeenCalled()
    expect(screen.getByText('auth.logout.confirmTitle')).toBeInTheDocument()
  })

  it('allows retrying after a failed logout', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error('network'))

    renderPage()
    await openLogoutConfirm()

    const confirmButton = screen.getByRole('button', {
      name: 'auth.logout.confirmAction',
    })

    fireEvent.click(confirmButton)
    await waitFor(() =>
      expect(mocks.toastInfo).toHaveBeenCalledWith('auth.logout.failed'),
    )

    mocks.mutateAsync.mockResolvedValueOnce(undefined)
    fireEvent.click(confirmButton)

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({
        to: '/login',
        replace: true,
      }),
    )
    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith('auth.logout.success'),
    )
    expect(mocks.mutateAsync).toHaveBeenCalledTimes(2)
  })

  it('does not call the mutation while one is already pending', async () => {
    mocks.isPending = true

    renderPage()
    await openLogoutConfirm()

    expect(
      screen.getByRole('button', { name: 'auth.logout.confirmAction' }),
    ).toBeDisabled()
    expect(mocks.mutateAsync).not.toHaveBeenCalled()
  })
})
