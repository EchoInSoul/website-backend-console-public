import { StrictMode } from 'react'
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { PublicSessionFailedNotice } from './public-session-failed-notice'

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

describe('PublicSessionFailedNotice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('dispatches an info toast when session verification fails', async () => {
    render(
      <StrictMode>
        <PublicSessionFailedNotice failed />
      </StrictMode>,
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('auth.sessionCheckFailed', {
        id: 'auth-session-check-failed',
      }),
    )
  })

  it('does not dispatch a toast when session verification succeeds', async () => {
    render(<PublicSessionFailedNotice failed={false} />)

    await new Promise((resolve) => {
      setTimeout(resolve, 10)
    })

    expect(toast.info).not.toHaveBeenCalled()
  })
})
