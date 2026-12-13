import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Checkbox } from './checkbox'

afterEach(() => cleanup())

describe('Checkbox', () => {
  it('exposes the indeterminate state and toggles it to checked', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()

    render(
      <Checkbox
        aria-label="Select all rows"
        checked="indeterminate"
        onCheckedChange={onCheckedChange}
      />,
    )

    const checkbox = screen.getByRole('checkbox', { name: 'Select all rows' })
    expect(checkbox).toHaveAttribute('data-state', 'indeterminate')
    expect(checkbox).toHaveAttribute('aria-checked', 'mixed')

    await user.click(checkbox)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('preserves the native disabled and accessible name attributes', () => {
    render(<Checkbox aria-label="Select row" disabled />)

    expect(screen.getByRole('checkbox', { name: 'Select row' })).toBeDisabled()
  })
})
