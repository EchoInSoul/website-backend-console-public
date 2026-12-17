import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { PublicApiStatusProvider } from '#/integrations/auth/public-api-status'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'
import type { ReactNode } from 'react'
import type { AuthUser } from '../api/auth-api'

const { loginMock, registerMock, navigateMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  registerMock: vi.fn(),
  navigateMock: vi.fn(),
}))

vi.mock('../api/auth-api', () => ({
  fetchCurrentUser: vi.fn(),
  loginAdmin: loginMock,
  logout: vi.fn(),
  register: registerMock,
  syncCsrfToken: vi.fn(),
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}))

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
  },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

const user: AuthUser = {
  id: 'user-1',
  username: 'user_name',
  email: 'user@example.com',
  nickname: 'User',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
}

function renderWithQuery(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  )
}

describe('auth form validation feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('shows only the first login message and advances in field order', async () => {
    const userEventInstance = userEvent.setup()
    renderWithQuery(<LoginForm />)

    const submit = screen.getByRole('button', {
      name: 'auth.login.submit',
    })

    await userEventInstance.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(1)
      expect(toast.info).toHaveBeenLastCalledWith('auth.login.missingEmail')
    })

    expect(screen.getByLabelText('auth.login.email')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByLabelText('auth.login.password')).toHaveAttribute(
      'aria-invalid',
      'false',
    )

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      'user@example.com',
    )
    await userEventInstance.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(2)
      expect(toast.info).toHaveBeenLastCalledWith('auth.login.missingPassword')
    })

    expect(screen.getByLabelText('auth.login.email')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(screen.getByLabelText('auth.login.password')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(document.querySelector('[data-slot="form-message"]')).toBeNull()
  })

  it('submits legacy password formats without applying new-password strength rules', async () => {
    loginMock.mockResolvedValue({ user, csrfToken: 'csrf-token' })
    const userEventInstance = userEvent.setup()
    renderWithQuery(<LoginForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      'user@example.com',
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.login.password'),
      'Abcdefg/',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.login.submit' }),
    )

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith(
        { email: 'user@example.com', password: 'Abcdefg/' },
        expect.any(Object),
      )
    })
    expect(toast.info).not.toHaveBeenCalled()
  })

  it('rejects passwords above 24 UTF-8 bytes before submitting', async () => {
    const userEventInstance = userEvent.setup()
    renderWithQuery(<LoginForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      'user@example.com',
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.login.password'),
      'A' + 'b'.repeat(23) + '!',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.login.submit' }),
    )

    await waitFor(() => {
      expect(toast.info).toHaveBeenLastCalledWith('auth.login.passwordTooLong')
    })
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('shows the next register message only after previous fields are filled', async () => {
    const userEventInstance = userEvent.setup()
    renderWithQuery(<RegisterForm />)

    const submit = screen.getByRole('button', {
      name: 'auth.register.submit',
    })

    await userEventInstance.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(1)
      expect(toast.info).toHaveBeenLastCalledWith(
        'auth.register.missingNickname',
      )
    })

    expect(screen.getByLabelText('auth.register.nickname')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByLabelText('auth.register.email')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(screen.getByLabelText('auth.register.password')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(
      screen.getByLabelText('auth.register.confirmPassword'),
    ).toHaveAttribute('aria-invalid', 'false')

    await userEventInstance.type(
      screen.getByLabelText('auth.register.nickname'),
      'tester',
    )
    await userEventInstance.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(2)
      expect(toast.info).toHaveBeenLastCalledWith('auth.register.missingEmail')
    })

    expect(screen.getByLabelText('auth.register.nickname')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(screen.getByLabelText('auth.register.email')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByLabelText('auth.register.password')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(
      screen.getByLabelText('auth.register.confirmPassword'),
    ).toHaveAttribute('aria-invalid', 'false')

    await userEventInstance.type(
      screen.getByLabelText('auth.register.email'),
      'user@example.com',
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.password'),
      'Password!',
    )
    await userEventInstance.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(3)
      expect(toast.info).toHaveBeenLastCalledWith(
        'auth.register.missingConfirmPassword',
      )
    })

    expect(screen.getByLabelText('auth.register.nickname')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(screen.getByLabelText('auth.register.email')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(screen.getByLabelText('auth.register.password')).toHaveAttribute(
      'aria-invalid',
      'false',
    )
    expect(
      screen.getByLabelText('auth.register.confirmPassword'),
    ).toHaveAttribute('aria-invalid', 'true')
    expect(document.querySelector('[data-slot="form-message"]')).toBeNull()
  })
})

describe('auth form submission', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('logs in and redirects to the blank root page', async () => {
    loginMock.mockResolvedValue({ user, csrfToken: 'csrf-token' })
    const userEventInstance = userEvent.setup()
    renderWithQuery(<LoginForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      user.email,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.login.password'),
      'Password!',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.login.submit' }),
    )

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({ to: '/', replace: true }),
    )
    expect(loginMock).toHaveBeenCalledWith(
      {
        email: user.email,
        password: 'Password!',
      },
      expect.any(Object),
    )
    expect(toast.info).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith('auth.login.success')
  })

  it('shows an invalid credentials message without navigating', async () => {
    loginMock.mockRejectedValue({
      isAxiosError: true,
      response: {
        data: { error: { code: 'INVALID_CREDENTIALS' } },
        status: 401,
      },
    })
    const userEventInstance = userEvent.setup()
    renderWithQuery(<LoginForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      user.email,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.login.password'),
      'Wrong-Pass!',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.login.submit' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenLastCalledWith(
        'auth.login.invalidCredentials',
      ),
    )
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it('registers and redirects to login', async () => {
    registerMock.mockResolvedValue(user)
    const userEventInstance = userEvent.setup()
    renderWithQuery(<RegisterForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.register.nickname'),
      user.nickname,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.email'),
      user.email,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.password'),
      'Password!',
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.confirmPassword'),
      'Password!',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.register.submit' }),
    )

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/login',
        replace: true,
      }),
    )
    expect(registerMock).toHaveBeenCalledWith(
      {
        nickname: user.nickname,
        email: user.email,
        password: 'Password!',
      },
      expect.any(Object),
    )
    expect(toast.info).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith('auth.register.success')
  })

  it('shows an email-taken message without navigating', async () => {
    registerMock.mockRejectedValue({
      isAxiosError: true,
      response: {
        data: { error: { code: 'EMAIL_TAKEN' } },
        status: 409,
      },
    })
    const userEventInstance = userEvent.setup()
    renderWithQuery(<RegisterForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.register.nickname'),
      user.nickname,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.email'),
      user.email,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.password'),
      'Password!',
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.register.confirmPassword'),
      'Password!',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.register.submit' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenLastCalledWith('auth.register.emailTaken'),
    )
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it.each([
    ['RATE_LIMITED', 429, 'auth.login.rateLimited'],
    ['ACCOUNT_BANNED', 403, 'auth.login.accountBanned'],
    ['ACCOUNT_DISABLED', 403, 'auth.login.accountDisabled'],
    ['ROLE_FORBIDDEN', 403, 'auth.login.roleForbidden'],
    // 账号删除已改为物理删除：后端不再返回 ACCOUNT_DELETED，未知错误码回退到通用文案。
    ['ACCOUNT_DELETED', 403, 'auth.login.failed'],
  ] as const)(
    'maps %s to the expected login message',
    async (code, status, messageKey) => {
      loginMock.mockRejectedValue({
        isAxiosError: true,
        response: {
          data: { error: { code } },
          status,
        },
      })
      const userEventInstance = userEvent.setup()
      renderWithQuery(<LoginForm />)

      await userEventInstance.type(
        screen.getByLabelText('auth.login.email'),
        user.email,
      )
      await userEventInstance.type(
        screen.getByLabelText('auth.login.password'),
        'Password!',
      )
      await userEventInstance.click(
        screen.getByRole('button', { name: 'auth.login.submit' }),
      )

      await waitFor(() =>
        expect(toast.info).toHaveBeenLastCalledWith(messageKey),
      )
      expect(navigateMock).not.toHaveBeenCalled()
    },
  )

  it('uses the generic message for unexpected login failures', async () => {
    loginMock.mockRejectedValue(new Error('Network unavailable'))
    const userEventInstance = userEvent.setup()
    renderWithQuery(<LoginForm />)

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      user.email,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.login.password'),
      'Password!',
    )
    await userEventInstance.click(
      screen.getByRole('button', { name: 'auth.login.submit' }),
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenLastCalledWith('auth.login.failed'),
    )
    expect(navigateMock).not.toHaveBeenCalled()
  })
})

describe('public API unavailable state', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('disables the login submit button', () => {
    renderWithQuery(
      <PublicApiStatusProvider unavailable>
        <LoginForm />
      </PublicApiStatusProvider>,
    )

    expect(
      screen.getByRole('button', { name: 'common.serviceUnavailable' }),
    ).toBeDisabled()
  })

  it('disables the register submit button', () => {
    renderWithQuery(
      <PublicApiStatusProvider unavailable>
        <RegisterForm />
      </PublicApiStatusProvider>,
    )

    expect(
      screen.getByRole('button', { name: 'common.serviceUnavailable' }),
    ).toBeDisabled()
  })

  it('does not submit the login form when API is unavailable', async () => {
    const userEventInstance = userEvent.setup()
    renderWithQuery(
      <PublicApiStatusProvider unavailable>
        <LoginForm />
      </PublicApiStatusProvider>,
    )

    await userEventInstance.type(
      screen.getByLabelText('auth.login.email'),
      user.email,
    )
    await userEventInstance.type(
      screen.getByLabelText('auth.login.password'),
      'Password!',
    )

    const submit = screen.getByRole('button', {
      name: 'common.serviceUnavailable',
    })
    const form = submit.closest('form')

    if (!form) {
      throw new Error('Login form not found')
    }

    fireEvent.submit(form)

    await waitFor(() => {
      expect(loginMock).not.toHaveBeenCalled()
      expect(navigateMock).not.toHaveBeenCalled()
      expect(toast.info).not.toHaveBeenCalled()
    })
  })
})
