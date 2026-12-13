import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTableViewOptions } from './data-table-view-options'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

afterEach(() => cleanup())

describe('DataTableViewOptions', () => {
  it('keeps the view menu available on small screens and changes column visibility', async () => {
    const user = userEvent.setup()
    const onColumnVisibilityChange = vi.fn()

    render(
      <DataTableViewOptions
        columns={[
          { id: 'name', label: 'Name', visible: true },
          { id: 'email', label: 'Email', visible: true },
          { id: 'actions', label: 'Actions', visible: true, canHide: false },
        ]}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />,
    )

    const trigger = screen.getByRole('button', {
      name: 'dataTable.view.button',
    })
    expect(trigger).toHaveAttribute('type', 'button')
    expect(trigger).toHaveClass('flex')
    expect(trigger).not.toHaveClass('hidden')

    await user.click(trigger)
    expect(screen.getByRole('menuitemcheckbox', { name: 'Name' })).toBeChecked()
    expect(
      screen.queryByRole('menuitemcheckbox', { name: 'Actions' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Email' }))
    expect(onColumnVisibilityChange).toHaveBeenCalledWith('email', false)
  })
})
