import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PublicServiceUnavailableBanner } from './public-service-unavailable-banner'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('PublicServiceUnavailableBanner', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows the service unavailable banner while the API is unavailable', () => {
    const { getByRole } = render(<PublicServiceUnavailableBanner unavailable />)

    expect(getByRole('status')).toHaveTextContent(
      'auth.serviceUnavailableTitle',
    )
  })

  it('renders nothing while the API is available', () => {
    const { queryByRole } = render(
      <PublicServiceUnavailableBanner unavailable={false} />,
    )

    expect(queryByRole('status')).not.toBeInTheDocument()
  })
})
