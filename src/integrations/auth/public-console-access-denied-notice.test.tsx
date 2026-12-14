import { StrictMode } from 'react'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { PublicConsoleAccessDeniedNotice } from './public-console-access-denied-notice'
import {
  clearConsoleAccessDeniedNotice,
  hasConsoleAccessDeniedNotice,
  markConsoleAccessDeniedNotice,
} from './session-notice'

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

describe('PublicConsoleAccessDeniedNotice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearConsoleAccessDeniedNotice()
  })

  afterEach(() => {
    cleanup()
    clearConsoleAccessDeniedNotice()
  })

  it('consumes the notice and shows one info toast under StrictMode', async () => {
    markConsoleAccessDeniedNotice()

    render(
      <StrictMode>
        <PublicConsoleAccessDeniedNotice enabled />
      </StrictMode>,
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('auth.login.roleForbidden', {
        id: 'auth-console-access-denied',
      }),
    )
    expect(toast.info).toHaveBeenCalledOnce()
    expect(hasConsoleAccessDeniedNotice()).toBe(false)
  })

  it('shows a notice created after the component is already mounted', async () => {
    render(<PublicConsoleAccessDeniedNotice enabled />)

    act(() => {
      markConsoleAccessDeniedNotice()
    })

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('auth.login.roleForbidden', {
        id: 'auth-console-access-denied',
      }),
    )
  })

  it('does nothing when notifications are disabled', async () => {
    markConsoleAccessDeniedNotice()

    render(<PublicConsoleAccessDeniedNotice enabled={false} />)

    await new Promise((resolve) => {
      setTimeout(resolve, 10)
    })

    expect(toast.info).not.toHaveBeenCalled()
  })
})
