import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { Textarea } from './textarea'

afterEach(() => cleanup())

describe('Textarea', () => {
  it('supports native attributes and user input', async () => {
    const user = userEvent.setup()
    render(
      <Textarea
        aria-label="Biography"
        name="biography"
        placeholder="Write something"
      />,
    )

    const textarea = screen.getByRole('textbox', { name: 'Biography' })
    expect(textarea).toHaveAttribute('name', 'biography')
    expect(textarea).toHaveAttribute('placeholder', 'Write something')

    await user.type(textarea, 'A short biography')
    expect(textarea).toHaveValue('A short biography')
  })

  it('preserves disabled and invalid native states', () => {
    render(<Textarea aria-label="Notes" aria-invalid="true" disabled />)

    const textarea = screen.getByRole('textbox', { name: 'Notes' })
    expect(textarea).toBeDisabled()
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute('data-slot', 'textarea')
  })

  it('supports controlled values', async () => {
    const user = userEvent.setup()
    function ControlledTextarea() {
      const [value, setValue] = useState('Initial value')
      return (
        <Textarea
          aria-label="Controlled notes"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      )
    }

    render(<ControlledTextarea />)
    const textarea = screen.getByRole('textbox', { name: 'Controlled notes' })
    await user.clear(textarea)
    await user.type(textarea, 'Updated')
    expect(textarea).toHaveValue('Updated')
  })
})
