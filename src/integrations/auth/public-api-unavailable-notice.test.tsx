import { StrictMode } from 'react'
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { PublicApiUnavailableNotice } from './public-api-unavailable-notice'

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

describe('PublicApiUnavailableNotice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('dispatches an info toast when the public API is unavailable', async () => {
    render(
      <StrictMode>
        <PublicApiUnavailableNotice unavailable />
      </StrictMode>,
    )

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('common.apiRequestError', {
        id: 'auth-api-error',
      }),
    )
  })

  it('does not dispatch a toast when the public API is available', async () => {
    render(<PublicApiUnavailableNotice unavailable={false} />)

    await new Promise((resolve) => {
      setTimeout(resolve, 10)
    })

    expect(toast.info).not.toHaveBeenCalled()
  })
})
