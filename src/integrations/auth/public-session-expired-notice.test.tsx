import { StrictMode } from 'react'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { PublicSessionExpiredNotice } from './public-session-expired-notice'
import {
  clearSessionEstablished,
  clearSessionExpiredNotice,
  hasSessionExpiredNotice,
  markSessionEstablished,
  markSessionExpiredNotice,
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

describe('PublicSessionExpiredNotice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearSessionEstablished()
    clearSessionExpiredNotice()
  })

  afterEach(() => {
    cleanup()
    clearSessionEstablished()
    clearSessionExpiredNotice()
  })

  it('consumes the notice and shows one info toast under StrictMode', async () => {
    markSessionEstablished()
    markSessionExpiredNotice()

    render(
      <StrictMode>
        <PublicSessionExpiredNotice enabled />
      </StrictMode>,
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('auth.sessionExpired', {
        id: 'auth-session-expired',
      }),
    )
    expect(toast.info).toHaveBeenCalledOnce()
    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('shows a notice created after the component is already mounted', async () => {
    render(<PublicSessionExpiredNotice enabled />)

    act(() => {
      markSessionEstablished()
      markSessionExpiredNotice()
    })

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('auth.sessionExpired', {
        id: 'auth-session-expired',
      }),
    )
  })

  it('does nothing when notifications are disabled', async () => {
    markSessionEstablished()
    markSessionExpiredNotice()

    render(<PublicSessionExpiredNotice enabled={false} />)

    await new Promise((resolve) => {
      setTimeout(resolve, 10)
    })

    expect(toast.info).not.toHaveBeenCalled()
  })
})
