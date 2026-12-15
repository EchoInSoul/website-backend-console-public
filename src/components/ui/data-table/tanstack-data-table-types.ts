import type { ReactNode } from 'react'
import type { DataTablePaginationLabels } from './data-table-pagination'
import type { DataTableViewOption } from './data-table-view-options'

export type TanStackDataTableColumn<TData> = {
  readonly id: string
  readonly header: ReactNode
  readonly label?: string
  readonly cell: (row: TData) => ReactNode
  readonly enableHiding?: boolean
  readonly sortable?: boolean
  readonly headClassName?: string
  readonly cellClassName?: string
}

export type TanStackDataTablePageInfo = {
  readonly page: number
  readonly totalPages: number
  readonly total: number
}

export type TanStackDataTableSortDirection = 'asc' | 'desc'

export type TanStackDataTableSortingProps = {
  readonly sortBy: string
  readonly sortOrder: TanStackDataTableSortDirection
  readonly onSortChange: (
    columnId: string,
    sortOrder: TanStackDataTableSortDirection,
  ) => void
  readonly onResetSorting?: () => void
}

export type TanStackDataTablePaginationProps = {
  readonly page: number
  readonly pageSize: number
  readonly pageCount: number
  readonly total: number
  readonly onPageChange: (page: number) => void
  readonly renderSummary?: (info: TanStackDataTablePageInfo) => ReactNode
  readonly labels?: DataTablePaginationLabels
}

export type TanStackDataTableColumnOptions = {
  readonly columns: DataTableViewOption[]
  readonly onColumnVisibilityChange: (
    columnId: string,
    visible: boolean,
  ) => void
}

export type TanStackDataTableBulkActionsArgs<TData> = {
  readonly selectedRows: readonly TData[]
  readonly clearSelection: () => void
}

export type TanStackDataTableSelectionProps<TData> = {
  readonly enabled: boolean
  readonly canSelectRow: (row: TData) => boolean
  readonly resetKey: string
  readonly entityName: string
  readonly selectAllLabel: string
  readonly selectRowLabel: (row: TData) => string
  readonly renderBulkActions: (
    args: TanStackDataTableBulkActionsArgs<TData>,
  ) => ReactNode
}

export type TanStackDataTableColumnVisibilityProps = {
  readonly initial?: Readonly<Record<string, boolean>>
}

export type TanStackDataTableProps<TData extends object> = {
  readonly data: readonly TData[]
  readonly columns: readonly TanStackDataTableColumn<TData>[]
  readonly getRowId: (row: TData, index: number) => string
  readonly emptyText: ReactNode
  readonly pagination?: TanStackDataTablePaginationProps
  readonly sorting?: TanStackDataTableSortingProps
  readonly selection?: TanStackDataTableSelectionProps<TData>
  readonly columnVisibility?: TanStackDataTableColumnVisibilityProps
  readonly renderColumnOptions?: (
    options: TanStackDataTableColumnOptions,
  ) => ReactNode
  readonly tableClassName?: string
  readonly className?: string
}
