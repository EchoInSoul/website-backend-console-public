import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UnsavedChangesBar } from './unsaved-changes-bar'

const messages: Record<string, string> = {
  'form.unsavedChanges.save': '保存更改',
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => messages[key] ?? key,
  }),
}))

describe('UnsavedChangesBar', () => {
  afterEach(() => {
    cleanup()
  })

  it('does not render when not visible', () => {
    render(
      <UnsavedChangesBar visible={false} saving={false} onSave={vi.fn()} />,
    )

    expect(
      document.querySelector('[data-slot="unsaved-changes-bar"]'),
    ).toBeNull()
  })

  it('renders only the save button when visible', () => {
    render(<UnsavedChangesBar visible saving={false} onSave={vi.fn()} />)

    expect(screen.getByRole('button', { name: '保存更改' })).toBeInTheDocument()
    expect(screen.queryByText('存在未保存的更改')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '放弃更改' }),
    ).not.toBeInTheDocument()
  })

  it('calls onSave from the save button', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()

    render(<UnsavedChangesBar visible saving={false} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: '保存更改' }))

    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('keeps the save label and disables the button while saving', () => {
    render(<UnsavedChangesBar visible saving onSave={vi.fn()} />)

    expect(screen.getByRole('button', { name: '保存更改' })).toBeDisabled()
    expect(screen.queryByText('正在保存...')).not.toBeInTheDocument()
  })

  it('disables the save button when disabled', () => {
    render(
      <UnsavedChangesBar visible saving={false} disabled onSave={vi.fn()} />,
    )

    expect(screen.getByRole('button', { name: '保存更改' })).toBeDisabled()
  })

  it('plays enter and exit states around visibility changes', async () => {
    const { rerender } = render(
      <UnsavedChangesBar visible={false} saving={false} onSave={vi.fn()} />,
    )

    expect(
      document.querySelector('[data-slot="unsaved-changes-bar"]'),
    ).toBeNull()

    rerender(<UnsavedChangesBar visible saving={false} onSave={vi.fn()} />)

    await waitFor(() => {
      expect(
        document.querySelector<HTMLElement>(
          '[data-slot="unsaved-changes-bar"]',
        ),
      ).toHaveAttribute('data-state', 'open')
    })

    rerender(
      <UnsavedChangesBar visible={false} saving={false} onSave={vi.fn()} />,
    )

    await waitFor(() => {
      expect(
        document.querySelector<HTMLElement>(
          '[data-slot="unsaved-changes-bar"]',
        ),
      ).toHaveAttribute('data-state', 'closed')
    })

    await waitFor(() => {
      expect(
        document.querySelector('[data-slot="unsaved-changes-bar"]'),
      ).toBeNull()
    })
  })

  it('keeps the save button keyboard focusable', async () => {
    const user = userEvent.setup()

    render(<UnsavedChangesBar visible saving={false} onSave={vi.fn()} />)

    await user.tab()
    expect(screen.getByRole('button', { name: '保存更改' })).toHaveFocus()
  })
})
