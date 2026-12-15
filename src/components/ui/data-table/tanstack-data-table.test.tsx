import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTableViewOptions } from './data-table-view-options'
import { TanStackDataTable } from './tanstack-data-table'
import type {
  TanStackDataTableColumn,
  TanStackDataTableProps,
  TanStackDataTableSelectionProps,
} from './tanstack-data-table-types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

afterEach(() => cleanup())

interface Person {
  readonly id: string
  readonly name: string
  readonly email: string
  readonly role: 'user' | 'admin'
}

const people: readonly Person[] = [
  {
    id: 'u-1',
    name: 'Ada',
    email: 'ada@example.com',
    role: 'user',
  },
  {
    id: 'u-2',
    name: 'Grace',
    email: 'grace@example.com',
    role: 'admin',
  },
  {
    id: 'u-3',
    name: 'Linus',
    email: 'linus@example.com',
    role: 'user',
  },
]

function createColumns(): TanStackDataTableColumn<Person>[] {
  return [
    {
      id: 'name',
      header: 'Name',
      label: 'Name',
      enableHiding: false,
      cell: (person) => person.name,
    },
    {
      id: 'email',
      header: 'Email',
      label: 'Email',
      enableHiding: false,
      cell: (person) => person.email,
    },
    {
      id: 'role',
      header: 'Role',
      label: 'Role',
      enableHiding: true,
      cell: (person) => person.role,
    },
    {
      id: 'actions',
      header: 'Actions',
      label: 'Actions',
      enableHiding: false,
      cell: (person) => `actions-${person.id}`,
    },
  ]
}

function createSelection(
  overrides: Partial<TanStackDataTableSelectionProps<Person>> = {},
): TanStackDataTableSelectionProps<Person> {
  return {
    enabled: true,
    canSelectRow: (person) => person.role === 'user',
    resetKey: 'selection-1',
    entityName: 'people',
    selectAllLabel: 'Select all people',
    selectRowLabel: (person) => `Select ${person.name}`,
    renderBulkActions: ({ selectedRows, clearSelection }) => (
      <>
        <span data-testid="selected-names">
          {selectedRows.map((person) => person.name).join(',')}
        </span>
        <button type="button" onClick={clearSelection}>
          Clear action
        </button>
      </>
    ),
    ...overrides,
  }
}

function renderTable(props: Partial<TanStackDataTableProps<Person>> = {}) {
  const onPageChange = vi.fn()
  const view = render(
    <TanStackDataTable
      data={props.data ?? people}
      columns={props.columns ?? createColumns()}
      getRowId={(person) => person.id}
      emptyText="No people"
      pagination={
        props.pagination ?? {
          page: 1,
          pageSize: 20,
          pageCount: 1,
          total: people.length,
          onPageChange,
          renderSummary: ({ page, totalPages, total }) =>
            `Page ${page} of ${totalPages}, total ${total}`,
        }
      }
      {...props}
    />,
  )

  return { ...view, onPageChange }
}

describe('TanStackDataTable', () => {
  it('renders columns, rows, default hidden columns and view options', async () => {
    const user = userEvent.setup()

    renderTable({
      columnVisibility: { initial: { role: false } },
      renderColumnOptions: ({ columns, onColumnVisibilityChange }) => (
        <DataTableViewOptions
          columns={columns}
          onColumnVisibilityChange={onColumnVisibilityChange}
        />
      ),
    })

    expect(
      screen.getByRole('columnheader', { name: 'Name' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('columnheader', { name: 'Role' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Ada')).toBeInTheDocument()
    expect(screen.queryByText('admin')).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'dataTable.view.button' }),
    )
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Role' }),
    ).not.toBeChecked()
    expect(
      screen.queryByRole('menuitemcheckbox', { name: 'Name' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitemcheckbox', { name: 'Actions' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Role' }))

    expect(
      screen.getByRole('columnheader', { name: 'Role' }),
    ).toBeInTheDocument()
    expect(screen.getByText('admin')).toBeInTheDocument()
  })

  it('renders the empty state and hides pagination when empty', () => {
    renderTable({
      data: [],
      pagination: {
        page: 1,
        pageSize: 20,
        pageCount: 0,
        total: 0,
        onPageChange: vi.fn(),
      },
    })

    const emptyCell = screen.getByText('No people').closest('td')
    expect(emptyCell).toHaveAttribute('colspan', '4')
    expect(
      screen.queryByRole('button', { name: 'dataTable.pagination.nextPage' }),
    ).not.toBeInTheDocument()
  })

  it('selects only selectable rows with all-page selection and clears selection', async () => {
    const user = userEvent.setup()

    renderTable({ selection: createSelection() })

    const selectAll = screen.getByRole('checkbox', {
      name: 'Select all people',
    })
    const adminCheckbox = screen.getByRole('checkbox', {
      name: 'Select Grace',
    })

    expect(adminCheckbox).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'Select Ada' })).toBeEnabled()

    await user.click(selectAll)

    expect(selectAll).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Select Ada' })).toBeChecked()
    expect(adminCheckbox).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Select Linus' })).toBeChecked()
    expect(screen.getByTestId('selected-names')).toHaveTextContent('Ada,Linus')

    await user.click(screen.getByRole('checkbox', { name: 'Select Ada' }))

    expect(selectAll).toHaveAttribute('aria-checked', 'mixed')
    expect(screen.getByTestId('selected-names')).toHaveTextContent('Linus')

    await user.click(screen.getByRole('button', { name: 'Clear action' }))

    expect(
      screen.queryByRole('toolbar', { name: /selected/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: 'Select Linus' }),
    ).not.toBeChecked()
  })

  it('disables shift range selection', async () => {
    const user = userEvent.setup()
    const selectablePeople: readonly Person[] = [
      { id: 'a', name: 'Ada', email: 'ada@example.com', role: 'user' },
      { id: 'b', name: 'Linus', email: 'linus@example.com', role: 'user' },
      {
        id: 'c',
        name: 'Margaret',
        email: 'margaret@example.com',
        role: 'user',
      },
    ]

    renderTable({
      data: selectablePeople,
      columns: [
        {
          id: 'name',
          header: 'Name',
          cell: (person) => person.name,
        },
      ],
      selection: createSelection(),
    })

    await user.click(screen.getByRole('checkbox', { name: 'Select Ada' }))
    await user.keyboard('{Shift>}')
    await user.click(screen.getByRole('checkbox', { name: 'Select Margaret' }))
    await user.keyboard('{/Shift}')

    expect(screen.getByRole('checkbox', { name: 'Select Ada' })).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Select Linus' }),
    ).not.toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Select Margaret' }),
    ).toBeChecked()
  })

  it('keeps selection by row id when data order changes and resets on resetKey change', async () => {
    const user = userEvent.setup()
    const columns = createColumns()
    const firstSelection = createSelection({ resetKey: 'first' })
    const { rerender } = render(
      <TanStackDataTable
        data={[people[0], people[2]]}
        columns={columns}
        getRowId={(person) => person.id}
        emptyText="No people"
        selection={firstSelection}
        pagination={{
          page: 1,
          pageSize: 20,
          pageCount: 1,
          total: 2,
          onPageChange: vi.fn(),
        }}
      />,
    )

    await user.click(screen.getByRole('checkbox', { name: 'Select Ada' }))
    expect(screen.getByRole('checkbox', { name: 'Select Ada' })).toBeChecked()

    rerender(
      <TanStackDataTable
        data={[people[2], people[0]]}
        columns={columns}
        getRowId={(person) => person.id}
        emptyText="No people"
        selection={createSelection({ resetKey: 'first' })}
        pagination={{
          page: 1,
          pageSize: 20,
          pageCount: 1,
          total: 2,
          onPageChange: vi.fn(),
        }}
      />,
    )

    expect(screen.getByRole('checkbox', { name: 'Select Ada' })).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Select Linus' }),
    ).not.toBeChecked()

    rerender(
      <TanStackDataTable
        data={[people[0], people[2]]}
        columns={columns}
        getRowId={(person) => person.id}
        emptyText="No people"
        selection={createSelection({ resetKey: 'second' })}
        pagination={{
          page: 1,
          pageSize: 20,
          pageCount: 1,
          total: 2,
          onPageChange: vi.fn(),
        }}
      />,
    )

    expect(
      screen.getByRole('checkbox', { name: 'Select Ada' }),
    ).not.toBeChecked()
    expect(
      screen.queryByRole('toolbar', { name: /selected/i }),
    ).not.toBeInTheDocument()
  })

  it('uses controlled server pagination without slicing current page rows', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    renderTable({
      data: people,
      pagination: {
        page: 2,
        pageSize: 2,
        pageCount: 3,
        total: 5,
        onPageChange,
        renderSummary: ({ page, totalPages, total }) =>
          `Page ${page} of ${totalPages}, total ${total}`,
      },
    })

    expect(screen.getByText('Ada')).toBeInTheDocument()
    expect(screen.getByText('Grace')).toBeInTheDocument()
    expect(screen.getByText('Linus')).toBeInTheDocument()
    expect(screen.getByText('Page 2 of 3, total 5')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'dataTable.pagination.nextPage' }),
    )
    expect(onPageChange).toHaveBeenCalledWith(3)

    await user.click(
      screen.getByRole('button', {
        name: 'dataTable.pagination.previousPage',
      }),
    )
    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it('uses controlled server sorting without reordering current page rows', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    const onResetSorting = vi.fn()
    const unsortedPeople: readonly Person[] = [people[2], people[0]]
    const columns: TanStackDataTableColumn<Person>[] = [
      {
        id: 'name',
        header: 'Name',
        label: 'Name',
        enableHiding: false,
        sortable: true,
        cell: (person) => person.name,
      },
      {
        id: 'email',
        header: 'Email',
        label: 'Email',
        enableHiding: false,
        cell: (person) => person.email,
      },
    ]

    renderTable({
      data: unsortedPeople,
      columns,
      pagination: {
        page: 1,
        pageSize: 20,
        pageCount: 1,
        total: unsortedPeople.length,
        onPageChange: vi.fn(),
      },
      sorting: {
        sortBy: 'name',
        sortOrder: 'asc',
        onSortChange,
        onResetSorting,
      },
    })

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    expect(
      screen.getByRole('columnheader', { name: 'Email' }),
    ).not.toHaveAttribute('aria-sort')
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent),
    ).toEqual(['Linus', 'Ada'])

    await user.click(screen.getByRole('button', { name: 'Name' }))
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'dataTable.sort.descending',
      }),
    )
    expect(onSortChange).toHaveBeenCalledWith('name', 'desc')

    await user.click(screen.getByRole('button', { name: 'Name' }))
    await user.click(
      await screen.findByRole('menuitem', { name: 'dataTable.sort.reset' }),
    )
    expect(onResetSorting).toHaveBeenCalledOnce()

    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent),
    ).toEqual(['Linus', 'Ada'])
  })

  it('maps active, inactive and non-sortable columns to aria-sort', () => {
    const columns: TanStackDataTableColumn<Person>[] = [
      {
        id: 'name',
        header: 'Name',
        label: 'Name',
        enableHiding: false,
        sortable: true,
        cell: (person) => person.name,
      },
      {
        id: 'email',
        header: 'Email',
        label: 'Email',
        enableHiding: false,
        sortable: true,
        cell: (person) => person.email,
      },
      {
        id: 'role',
        header: 'Role',
        label: 'Role',
        enableHiding: false,
        cell: (person) => person.role,
      },
    ]

    const renderSortedTable = (sortBy: string, sortOrder: 'asc' | 'desc') => (
      <TanStackDataTable
        data={people}
        columns={columns}
        getRowId={(person) => person.id}
        emptyText="No people"
        pagination={{
          page: 1,
          pageSize: 20,
          pageCount: 1,
          total: people.length,
          onPageChange: vi.fn(),
        }}
        sorting={{
          sortBy,
          sortOrder,
          onSortChange: vi.fn(),
        }}
      />
    )

    const { rerender } = render(renderSortedTable('name', 'asc'))

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    expect(screen.getByRole('columnheader', { name: 'Email' })).toHaveAttribute(
      'aria-sort',
      'none',
    )
    expect(
      screen.getByRole('columnheader', { name: 'Role' }),
    ).not.toHaveAttribute('aria-sort')

    rerender(renderSortedTable('email', 'desc'))

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'none',
    )
    expect(screen.getByRole('columnheader', { name: 'Email' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
  })

  it('omits aria-sort for sortable columns when sorting is not provided', () => {
    const columns: TanStackDataTableColumn<Person>[] = [
      {
        id: 'name',
        header: 'Name',
        label: 'Name',
        enableHiding: false,
        sortable: true,
        cell: (person) => person.name,
      },
    ]

    render(
      <TanStackDataTable
        data={people}
        columns={columns}
        getRowId={(person) => person.id}
        emptyText="No people"
      />,
    )

    expect(
      screen.getByRole('columnheader', { name: 'Name' }),
    ).not.toHaveAttribute('aria-sort')
  })

  it('renders the selected users in the bulk action slot', async () => {
    const user = userEvent.setup()

    renderTable({ selection: createSelection() })

    await user.click(screen.getByRole('checkbox', { name: 'Select Grace' }))
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Select Ada' }))

    const toolbar = screen.getByRole('toolbar')
    expect(within(toolbar).getByTestId('selected-names')).toHaveTextContent(
      'Ada',
    )
  })
})
