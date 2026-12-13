import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './table'

afterEach(() => cleanup())

describe('Table components', () => {
  it('renders a semantic table with header, body, footer, and caption', () => {
    render(
      <Table aria-label="Users">
        <TableCaption>User directory</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Username</TableHead>
            <TableHead scope="col">Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>echo</TableCell>
            <TableCell>Administrator</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>1 user</TableCell>
          </TableRow>
        </TableFooter>
      </Table>,
    )

    const table = screen.getByRole('table', { name: 'Users' })
    expect(table).toHaveAttribute('data-slot', 'table')
    expect(
      within(table).getByRole('columnheader', { name: 'Username' }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('cell', { name: 'echo' }),
    ).toBeInTheDocument()
    expect(screen.getByText('User directory')).toHaveAttribute(
      'data-slot',
      'table-caption',
    )
    expect(screen.getByText('1 user')).toBeInTheDocument()
  })

  it('provides the scroll container and stable slots for each native element', () => {
    render(
      <Table data-testid="table">
        <TableHeader data-testid="header">
          <TableRow data-testid="row">
            <TableHead data-testid="head">Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody data-testid="body">
          <TableRow>
            <TableCell data-testid="cell">Echo</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    expect(screen.getByTestId('table').parentElement).toHaveAttribute(
      'data-slot',
      'table-container',
    )
    expect(screen.getByTestId('table').parentElement).toHaveClass(
      'overflow-x-auto',
    )
    expect(screen.getByTestId('header')).toHaveAttribute(
      'data-slot',
      'table-header',
    )
    expect(screen.getByTestId('body')).toHaveAttribute(
      'data-slot',
      'table-body',
    )
    expect(screen.getByTestId('row')).toHaveAttribute('data-slot', 'table-row')
    expect(screen.getByTestId('head')).toHaveAttribute(
      'data-slot',
      'table-head',
    )
    expect(screen.getByTestId('cell')).toHaveAttribute(
      'data-slot',
      'table-cell',
    )
  })

  it('forwards native attributes and merges custom classes', () => {
    render(
      <Table id="user-table" className="custom-table" data-testid="table">
        <TableBody>
          <TableRow className="custom-row" data-testid="row">
            <TableCell className="custom-cell" data-testid="cell">
              Echo
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    expect(screen.getByTestId('table')).toHaveAttribute('id', 'user-table')
    expect(screen.getByTestId('table')).toHaveClass('custom-table')
    expect(screen.getByTestId('row')).toHaveClass('custom-row')
    expect(screen.getByTestId('cell')).toHaveClass('custom-cell')
  })
})
