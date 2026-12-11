import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
  },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('auth form validation feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('shows only the first login message and advances in field order', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    const submit = screen.getByRole('button', {
      name: 'auth.login.submit',
    })

    await user.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(1)
      expect(toast.info).toHaveBeenLastCalledWith('auth.login.missingEmail')
    })

    await user.type(
      screen.getByLabelText('auth.login.email'),
      'user@example.com',
    )
    await user.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(2)
      expect(toast.info).toHaveBeenLastCalledWith('auth.login.missingPassword')
    })

    expect(document.querySelector('[data-slot="form-message"]')).toBeNull()
  })

  it('shows the next register message only after previous fields are filled', async () => {
    const user = userEvent.setup()
    render(<RegisterForm />)

    const submit = screen.getByRole('button', {
      name: 'auth.register.submit',
    })

    await user.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(1)
      expect(toast.info).toHaveBeenLastCalledWith(
        'auth.register.missingNickname',
      )
    })

    await user.type(screen.getByLabelText('auth.register.nickname'), 'tester')
    await user.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(2)
      expect(toast.info).toHaveBeenLastCalledWith('auth.register.missingEmail')
    })

    await user.type(
      screen.getByLabelText('auth.register.email'),
      'user@example.com',
    )
    await user.type(
      screen.getByLabelText('auth.register.password'),
      'password123',
    )
    await user.click(submit)

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledTimes(3)
      expect(toast.info).toHaveBeenLastCalledWith(
        'auth.register.missingConfirmPassword',
      )
    })

    expect(document.querySelector('[data-slot="form-message"]')).toBeNull()
  })
})
