import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  DataTable,
  DataTableHead,
  DataTableHeader,
  DataTableHeaderRow,
} from './index'

afterEach(() => cleanup())

describe('DataTable structure', () => {
  it('maps sort directions to aria-sort on the native column header', () => {
    render(
      <DataTable aria-label="Records">
        <DataTableHeader>
          <DataTableHeaderRow>
            <DataTableHead sortDirection="asc">Name</DataTableHead>
            <DataTableHead sortDirection="desc">Email</DataTableHead>
            <DataTableHead sortDirection={false}>Role</DataTableHead>
            <DataTableHead>Actions</DataTableHead>
          </DataTableHeaderRow>
        </DataTableHeader>
      </DataTable>,
    )

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    expect(screen.getByRole('columnheader', { name: 'Email' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    expect(screen.getByRole('columnheader', { name: 'Role' })).toHaveAttribute(
      'aria-sort',
      'none',
    )
    expect(
      screen.getByRole('columnheader', { name: 'Actions' }),
    ).not.toHaveAttribute('aria-sort')
  })
})
