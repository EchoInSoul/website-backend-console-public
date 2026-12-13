import { SearchIcon } from 'lucide-react'
import { cn } from '#/lib/utils'
import { Input } from './input'
import type * as React from 'react'

function TableToolbar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="table-toolbar"
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
      {...props}
    />
  )
}

function TableToolbarGroup({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="table-toolbar-group"
      className={cn(
        'flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center',
        className,
      )}
      {...props}
    />
  )
}

function TableSearch({
  className,
  type = 'search',
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <div data-slot="table-search" className="relative w-full sm:max-w-xs">
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input type={type} className={cn('h-9 ps-9', className)} {...props} />
    </div>
  )
}

function TableFilters({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="table-filters"
      role="group"
      className={cn('flex flex-wrap items-center gap-2', className)}
      {...props}
    />
  )
}

function TableToolbarActions({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="table-toolbar-actions"
      className={cn('flex shrink-0 items-center gap-2', className)}
      {...props}
    />
  )
}

export {
  TableToolbar,
  TableToolbarActions,
  TableToolbarGroup,
  TableFilters,
  TableSearch,
}
