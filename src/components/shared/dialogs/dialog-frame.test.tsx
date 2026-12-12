import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DialogFrame } from './dialog-frame'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('DialogFrame', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders the shared two-layer surface with header, body, and footer', () => {
    render(
      <DialogFrame
        open
        onOpenChange={vi.fn()}
        title="Edit user"
        description="Update the user profile"
        footer={<button type="button">Save</button>}
      >
        <input aria-label="Name" />
      </DialogFrame>,
    )

    const dialog = screen.getByRole('dialog')

    expect(dialog).toHaveClass('bg-muted')
    expect(
      dialog.querySelector('[data-slot="dialog-frame-surface"]'),
    ).toHaveClass('bg-popover')
    expect(
      screen.getByRole('heading', { name: 'Edit user' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Update the user profile')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('places the close button inside the inner surface', () => {
    const onOpenChange = vi.fn()

    render(
      <DialogFrame
        open
        onOpenChange={onOpenChange}
        title="Edit user"
        description="Update the user profile"
      >
        <div>Body</div>
      </DialogFrame>,
    )

    const dialog = screen.getByRole('dialog')
    const innerSurface = dialog.querySelector(
      '[data-slot="dialog-frame-surface"]',
    )
    const closeButton = screen.getByRole('button', { name: 'common.close' })

    expect(innerSurface).toContainElement(closeButton)
    fireEvent.click(closeButton)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('supports hiding the close button and mapping sizes', () => {
    render(
      <DialogFrame
        open
        onOpenChange={vi.fn()}
        title="Large dialog"
        size="xl"
        showCloseButton={false}
      >
        <div>Body</div>
      </DialogFrame>,
    )

    expect(
      screen.queryByRole('button', { name: 'common.close' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveClass('sm:max-w-[640px]')
  })
})
