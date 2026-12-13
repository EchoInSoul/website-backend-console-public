import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  TableFilters,
  TableSearch,
  TableToolbar,
  TableToolbarActions,
  TableToolbarGroup,
} from './table-toolbar'

afterEach(() => cleanup())

describe('Table toolbar components', () => {
  it('composes search, filter, and action regions', () => {
    render(
      <TableToolbar data-testid="table-toolbar">
        <TableToolbarGroup>
          <TableSearch aria-label="Search users" placeholder="Search users" />
          <TableFilters aria-label="User filters">
            <button type="button">Status</button>
          </TableFilters>
        </TableToolbarGroup>
        <TableToolbarActions>
          <button type="button">Add user</button>
        </TableToolbarActions>
      </TableToolbar>,
    )

    expect(
      screen.getByRole('searchbox', { name: 'Search users' }),
    ).toHaveAttribute('placeholder', 'Search users')
    expect(screen.getByRole('group', { name: 'User filters' })).toHaveAttribute(
      'data-slot',
      'table-filters',
    )
    expect(screen.getByText('Add user')).toBeInTheDocument()
    expect(screen.getByTestId('table-toolbar')).toHaveClass(
      'sm:flex-row',
      'sm:justify-between',
    )
  })

  it('forwards input events and preserves custom classes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <TableSearch
        aria-label="Search records"
        className="custom-search"
        onChange={onChange}
      />,
    )

    const search = screen.getByRole('searchbox', { name: 'Search records' })
    await user.type(search, 'echo')

    expect(onChange).toHaveBeenCalled()
    expect(search).toHaveClass('custom-search')
    expect(search).toHaveAttribute('type', 'search')
  })
})
