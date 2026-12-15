import { useCallback, useMemo, useState } from 'react'
import { useTable } from '@tanstack/react-table'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  TableToolbar,
  TableToolbarActions,
} from '#/components/ui/table-toolbar'
import { cn } from '#/lib/utils'
import { DataTableBulkActions } from './data-table-bulk-actions'
import { DataTableColumnHeader } from './data-table-column-header'
import { DataTablePagination } from './data-table-pagination'
import { tanstackDataTableFeatures } from './tanstack-data-table-features'
import type {
  ColumnDef,
  ColumnVisibilityState,
  PaginationState,
  RowData,
  RowSelectionState,
  SortingState,
  Updater,
} from '@tanstack/react-table'
import type {
  TanStackDataTableColumn,
  TanStackDataTableProps,
  TanStackDataTableSelectionProps,
} from './tanstack-data-table-types'

const SELECTION_COLUMN_ID = '__select'
const EMPTY_ROW_SELECTION: RowSelectionState = {}
const EMPTY_SORTING: SortingState = []

type TanStackDataTableFeatureSet = typeof tanstackDataTableFeatures

function applyUpdater<TValue>(
  updater: Updater<TValue>,
  previous: TValue,
): TValue {
  return typeof updater === 'function'
    ? (updater as (old: TValue) => TValue)(previous)
    : updater
}

function getColumnLabel<TData>(column: TanStackDataTableColumn<TData>) {
  if (column.label) {
    return column.label
  }

  return typeof column.header === 'string' ? column.header : column.id
}

function getAriaSort(sortDirection: 'asc' | 'desc' | false | undefined) {
  if (sortDirection === 'asc') {
    return 'ascending'
  }

  if (sortDirection === 'desc') {
    return 'descending'
  }

  if (sortDirection === false) {
    return 'none'
  }

  return undefined
}

function createSelectionColumn<TData extends RowData>(
  selection: TanStackDataTableSelectionProps<TData>,
): ColumnDef<TanStackDataTableFeatureSet, TData> {
  return {
    id: SELECTION_COLUMN_ID,
    enableHiding: false,
    header: ({ table }) => {
      const allSelected = table.getIsAllPageRowsSelected()
      const someSelected = table.getIsSomePageRowsSelected()
      const hasSelectableRow = table
        .getRowModel()
        .rows.some((row) => row.getCanSelect())

      return (
        <Checkbox
          checked={allSelected ? true : someSelected ? 'indeterminate' : false}
          onCheckedChange={(checked) =>
            table.toggleAllPageRowsSelected(checked === true)
          }
          aria-label={selection.selectAllLabel}
          disabled={!hasSelectableRow}
        />
      )
    },
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
        aria-label={selection.selectRowLabel(row.original)}
        disabled={!row.getCanSelect()}
      />
    ),
  }
}

function createTableColumns<TData extends RowData>({
  columns,
  selection,
}: {
  readonly columns: readonly TanStackDataTableColumn<TData>[]
  readonly selection?: TanStackDataTableSelectionProps<TData>
}): ColumnDef<TanStackDataTableFeatureSet, TData>[] {
  const tableColumns: ColumnDef<TanStackDataTableFeatureSet, TData>[] =
    columns.map((column) => ({
      id: column.id,
      header: () => column.header,
      cell: ({ row }) => column.cell(row.original),
      enableHiding: column.enableHiding ?? true,
      enableSorting: column.sortable ?? false,
    }))

  if (selection?.enabled) {
    return [createSelectionColumn(selection), ...tableColumns]
  }

  return tableColumns
}

export function TanStackDataTable<TData extends RowData>({
  data,
  columns,
  getRowId,
  emptyText,
  pagination,
  sorting,
  selection,
  columnVisibility,
  renderColumnOptions,
  tableClassName,
  className,
}: TanStackDataTableProps<TData>) {
  const [visibilityState, setVisibilityState] = useState<ColumnVisibilityState>(
    () => ({
      ...columnVisibility?.initial,
    }),
  )
  const activeResetKey = selection?.resetKey ?? ''
  const [selectionStore, setSelectionStore] = useState<{
    readonly key: string
    readonly value: RowSelectionState
  }>(() => ({ key: activeResetKey, value: {} }))
  const effectiveRowSelection =
    selection?.enabled && selectionStore.key === activeResetKey
      ? selectionStore.value
      : EMPTY_ROW_SELECTION
  const page = pagination?.page ?? 1
  const pageSize = pagination?.pageSize ?? 20
  const paginationState = useMemo<PaginationState>(
    () => ({ pageIndex: Math.max(0, page - 1), pageSize }),
    [page, pageSize],
  )
  const sortingState = useMemo<SortingState>(
    () =>
      sorting
        ? [{ id: sorting.sortBy, desc: sorting.sortOrder === 'desc' }]
        : EMPTY_SORTING,
    [sorting],
  )
  const tableColumns = useMemo(
    () => createTableColumns({ columns, selection }),
    [columns, selection],
  )
  const table = useTable({
    features: tanstackDataTableFeatures,
    data,
    columns: tableColumns,
    getRowId,
    state: {
      rowSelection: effectiveRowSelection,
      columnVisibility: visibilityState,
      pagination: paginationState,
      sorting: sortingState,
    },
    onRowSelectionChange: (updater) => {
      if (!selection?.enabled) {
        return
      }

      setSelectionStore((previous) => {
        const base =
          previous.key === selection.resetKey
            ? previous.value
            : EMPTY_ROW_SELECTION

        return {
          key: selection.resetKey,
          value: applyUpdater(updater, base),
        }
      })
    },
    onColumnVisibilityChange: (updater) => {
      setVisibilityState((previous) => applyUpdater(updater, previous))
    },
    onPaginationChange: (updater) => {
      if (!pagination) {
        return
      }

      const next = applyUpdater(updater, paginationState)
      const nextPage = next.pageIndex + 1

      if (nextPage >= 1 && nextPage !== pagination.page) {
        pagination.onPageChange(nextPage)
      }
    },
    onSortingChange: (updater) => {
      if (!sorting) {
        return
      }

      const nextSorting = applyUpdater(updater, sortingState)
      const firstSort = nextSorting.at(0)

      if (!firstSort) {
        return
      }

      const nextOrder = firstSort.desc ? 'desc' : 'asc'

      if (firstSort.id !== sorting.sortBy || nextOrder !== sorting.sortOrder) {
        sorting.onSortChange(firstSort.id, nextOrder)
      }
    },
    enableRowSelection: selection?.enabled
      ? (row) => selection.canSelectRow(row.original)
      : false,
    enableMultiRowSelection: true,
    enableRowRangeSelection: false,
    manualPagination: true,
    autoResetPageIndex: false,
    pageCount: pagination?.pageCount ?? 0,
    manualSorting: true,
  })

  const columnStyles = useMemo(
    () =>
      new Map(
        columns.map((column) => [
          column.id,
          {
            headClassName: column.headClassName,
            cellClassName: column.cellClassName,
            sortable: column.sortable ?? false,
          },
        ]),
      ),
    [columns],
  )
  const columnLabels = useMemo(() => {
    const labels = new Map(
      columns.map((column) => [column.id, getColumnLabel(column)]),
    )

    if (selection?.enabled) {
      labels.set(SELECTION_COLUMN_ID, selection.selectAllLabel)
    }

    return labels
  }, [columns, selection])
  const clearSelection = useCallback(() => {
    if (!selection?.enabled) {
      return
    }

    setSelectionStore({ key: selection.resetKey, value: {} })
  }, [selection])
  const selectedRowIds = new Set(Object.keys(effectiveRowSelection))
  const selectedRows = selection?.enabled
    ? data.filter(
        (row, index) =>
          selectedRowIds.has(getRowId(row, index)) &&
          selection.canSelectRow(row),
      )
    : []
  const visibleColumns = table.getVisibleLeafColumns()
  const visibleColumnCount = visibleColumns.length
  const rows = table.getRowModel().rows
  const columnVisibilityOptions = table.getAllLeafColumns().map((column) => ({
    id: column.id,
    label: columnLabels.get(column.id) ?? column.id,
    visible: column.getIsVisible(),
    canHide: column.getCanHide(),
  }))

  return (
    <div className="flex flex-col gap-4">
      {renderColumnOptions ? (
        <TableToolbar>
          <TableToolbarActions className="ms-auto">
            {renderColumnOptions({
              columns: columnVisibilityOptions,
              onColumnVisibilityChange: (columnId, visible) => {
                table.getColumn(columnId)?.toggleVisibility(visible)
              },
            })}
          </TableToolbarActions>
        </TableToolbar>
      ) : null}

      <div
        data-slot="data-table"
        className={cn('overflow-hidden rounded-md border', className)}
      >
        <Table className={tableClassName}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="group/row">
                {headerGroup.headers.map((header) => {
                  const columnStyle = columnStyles.get(header.column.id)
                  const isSortable = columnStyle?.sortable === true
                  const sortDirection =
                    sorting && isSortable && sorting.sortBy === header.column.id
                      ? sorting.sortOrder
                      : false

                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      aria-sort={
                        isSortable ? getAriaSort(sortDirection) : undefined
                      }
                      className={cn(
                        'bg-background px-3 group-hover/row:bg-muted',
                        header.column.id === SELECTION_COLUMN_ID && 'w-10',
                        columnStyle?.headClassName,
                      )}
                    >
                      {header.isPlaceholder ? null : sorting && isSortable ? (
                        <DataTableColumnHeader
                          title={
                            columnLabels.get(header.column.id) ??
                            header.column.id
                          }
                          sortDirection={sortDirection}
                          onSort={(direction) => {
                            if (
                              sorting.sortBy === header.column.id &&
                              sorting.sortOrder === direction
                            ) {
                              return
                            }

                            sorting.onSortChange(header.column.id, direction)
                          }}
                          onResetSorting={sorting.onResetSorting}
                        />
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow className="group/row h-11">
                <TableCell
                  colSpan={visibleColumnCount}
                  className="bg-background px-3 py-1.5 h-24 text-center text-muted-foreground group-hover/row:bg-muted"
                >
                  {emptyText}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} className="group/row h-11">
                  {row.getVisibleCells().map((cell) => {
                    const columnStyle = columnStyles.get(cell.column.id)

                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          'bg-background px-3 py-1.5 group-hover/row:bg-muted',
                          cell.column.id === SELECTION_COLUMN_ID && 'w-10',
                          columnStyle?.cellClassName,
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && pagination.total > 0 && data.length > 0 ? (
        <DataTablePagination
          className="mt-auto"
          currentPage={pagination.page}
          totalPages={pagination.pageCount}
          onPageChange={pagination.onPageChange}
          labels={pagination.labels}
          summary={pagination.renderSummary?.({
            page: pagination.page,
            totalPages: pagination.pageCount,
            total: pagination.total,
          })}
        />
      ) : null}

      {selection?.enabled && selectedRows.length > 0 ? (
        <DataTableBulkActions
          selectedCount={selectedRows.length}
          onClearSelection={clearSelection}
          entityName={selection.entityName}
        >
          {selection.renderBulkActions({
            selectedRows,
            clearSelection,
          })}
        </DataTableBulkActions>
      ) : null}
    </div>
  )
}
