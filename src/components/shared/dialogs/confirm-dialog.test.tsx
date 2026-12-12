import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './confirm-dialog'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('ConfirmDialog', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders title, description, children, and calls onConfirm without auto-closing', async () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete user"
        description="This action cannot be undone."
        onConfirm={onConfirm}
      >
        <div>Extra content</div>
      </ConfirmDialog>,
    )

    expect(
      screen.getByRole('heading', { name: 'Delete user' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('This action cannot be undone.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Extra content')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'common.confirm' }))
    await Promise.resolve()

    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('uses the destructive action style when requested', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Delete user"
        description="This action cannot be undone."
        destructive
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'common.confirm' })).toHaveClass(
      'bg-destructive',
    )
  })

  it('only disables confirm while disabled', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Change role"
        description="Choose a new role."
        disabled
        onConfirm={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'common.confirm' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'common.cancel' }),
    ).not.toBeDisabled()
  })

  it('blocks closing controls while loading', () => {
    const onOpenChange = vi.fn()

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete user"
        description="This action cannot be undone."
        loading
        onConfirm={vi.fn()}
      />,
    )

    const closeButton = screen.getByRole('button', { name: 'common.close' })
    const cancelButton = screen.getByRole('button', { name: 'common.cancel' })
    const confirmButton = screen.getByRole('button', {
      name: 'common.confirm',
    })

    expect(closeButton).toBeDisabled()
    expect(cancelButton).toBeDisabled()
    expect(confirmButton).toBeDisabled()

    fireEvent.click(closeButton)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('does not close automatically when onConfirm rejects', async () => {
    const onOpenChange = vi.fn()

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete user"
        description="This action cannot be undone."
        onConfirm={() => Promise.reject(new Error('request failed'))}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'common.confirm' }))
    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })

    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
