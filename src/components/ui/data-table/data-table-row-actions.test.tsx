import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { DropdownMenuItem } from '#/components/ui/dropdown-menu'
import { DataTableRowActions } from './data-table-row-actions'

afterEach(() => cleanup())

describe('DataTableRowActions', () => {
  it('renders an accessible non-submit trigger and caller-provided menu actions', async () => {
    const user = userEvent.setup()

    render(
      <DataTableRowActions label="Open row actions">
        <DropdownMenuItem>Edit record</DropdownMenuItem>
      </DataTableRowActions>,
    )

    const trigger = screen.getByRole('button', { name: 'Open row actions' })
    expect(trigger).toHaveAttribute('type', 'button')

    await user.click(trigger)
    expect(
      await screen.findByRole('menuitem', { name: 'Edit record' }),
    ).toBeInTheDocument()
  })
})
