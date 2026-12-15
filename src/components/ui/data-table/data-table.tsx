import { cn } from '#/lib/utils'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import type * as React from 'react'

type DataTableProps = Omit<React.ComponentProps<typeof Table>, 'className'> & {
  className?: string
  tableClassName?: string
}

type DataTableHeadSortDirection = 'asc' | 'desc' | false
type DataTableHeadProps = Omit<
  React.ComponentProps<typeof TableHead>,
  'aria-sort'
> & {
  sortDirection?: DataTableHeadSortDirection
}

function DataTable({ className, tableClassName, ...props }: DataTableProps) {
  return (
    <div
      data-slot="data-table"
      className={cn('overflow-hidden rounded-md border', className)}
    >
      <Table className={tableClassName} {...props} />
    </div>
  )
}

function DataTableHeader({
  ...props
}: React.ComponentProps<typeof TableHeader>) {
  return <TableHeader {...props} />
}

function DataTableHeaderRow({
  className,
  ...props
}: React.ComponentProps<typeof TableRow>) {
  return <TableRow className={cn('group/row', className)} {...props} />
}

function DataTableHead({
  className,
  sortDirection,
  ...props
}: DataTableHeadProps) {
  const ariaSort =
    sortDirection === 'asc'
      ? 'ascending'
      : sortDirection === 'desc'
        ? 'descending'
        : sortDirection === false
          ? 'none'
          : undefined

  return (
    <TableHead
      aria-sort={ariaSort}
      className={cn('bg-background px-3 group-hover/row:bg-muted', className)}
      {...props}
    />
  )
}

function DataTableBody({ ...props }: React.ComponentProps<typeof TableBody>) {
  return <TableBody {...props} />
}

function DataTableRow({
  className,
  ...props
}: React.ComponentProps<typeof TableRow>) {
  return <TableRow className={cn('group/row h-11', className)} {...props} />
}

function DataTableCell({
  className,
  ...props
}: React.ComponentProps<typeof TableCell>) {
  return (
    <TableCell
      className={cn(
        'bg-background px-3 py-1.5 group-hover/row:bg-muted',
        className,
      )}
      {...props}
    />
  )
}

export {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableHeaderRow,
  DataTableRow,
}
export type { DataTableHeadSortDirection }
