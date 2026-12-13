import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTableColumnHeader } from './data-table-column-header'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

afterEach(() => cleanup())

describe('DataTableColumnHeader', () => {
  it('exposes sorting choices and forwards the selected direction', async () => {
    const user = userEvent.setup()
    const onSort = vi.fn()
    const onResetSorting = vi.fn()

    render(
      <DataTableColumnHeader
        title="Email"
        sortDirection="asc"
        onSort={onSort}
        onResetSorting={onResetSorting}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Email' })
    expect(trigger).toHaveAttribute('type', 'button')

    await user.click(trigger)
    await user.click(
      screen.getByRole('menuitem', { name: 'dataTable.sort.descending' }),
    )
    expect(onSort).toHaveBeenCalledWith('desc')

    await user.click(trigger)
    await user.click(
      screen.getByRole('menuitem', { name: 'dataTable.sort.reset' }),
    )
    expect(onResetSorting).toHaveBeenCalledOnce()
  })

  it('renders a non-sortable title without an interactive button', () => {
    render(<DataTableColumnHeader title="Actions" canSort={false} />)

    expect(screen.getByText('Actions')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
