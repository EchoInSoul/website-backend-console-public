import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import type * as React from 'react'

type PageItem = number | '...'

type DataTablePaginationLabels = {
  firstPage?: string
  previousPage?: string
  nextPage?: string
  lastPage?: string
  goToPage?: (page: number) => string
}

type DataTablePaginationProps = {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  summary?: React.ReactNode
  className?: string
  labels?: DataTablePaginationLabels
}

function getPageNumbers(currentPage: number, totalPages: number): PageItem[] {
  const maxVisiblePages = 5
  const pages: PageItem[] = []

  if (totalPages <= maxVisiblePages) {
    for (let page = 1; page <= totalPages; page += 1) {
      pages.push(page)
    }
  } else {
    pages.push(1)

    if (currentPage <= 3) {
      pages.push(2, 3, 4, '...', totalPages)
    } else if (currentPage >= totalPages - 2) {
      pages.push(
        '...',
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      )
    } else {
      pages.push(
        '...',
        currentPage - 1,
        currentPage,
        currentPage + 1,
        '...',
        totalPages,
      )
    }
  }

  return pages
}

function DataTablePagination({
  currentPage,
  totalPages,
  onPageChange,
  summary,
  className,
  labels,
}: DataTablePaginationProps) {
  const { t } = useTranslation()
  const pageCount = Math.max(1, Math.floor(totalPages))
  const page = Math.min(Math.max(1, Math.floor(currentPage)), pageCount)
  const pageNumbers = getPageNumbers(page, pageCount)

  const accessibleLabels = {
    firstPage: labels?.firstPage ?? t('dataTable.pagination.firstPage'),
    previousPage:
      labels?.previousPage ?? t('dataTable.pagination.previousPage'),
    nextPage: labels?.nextPage ?? t('dataTable.pagination.nextPage'),
    lastPage: labels?.lastPage ?? t('dataTable.pagination.lastPage'),
    goToPage:
      labels?.goToPage ??
      ((pageNumber: number) =>
        t('dataTable.pagination.goToPage', { page: pageNumber })),
  }

  return (
    <div
      data-slot="data-table-pagination"
      className={cn(
        'mt-auto flex items-center justify-between overflow-clip px-2',
        className,
      )}
      style={{ overflowClipMargin: 1 }}
    >
      {summary ? (
        <div className="text-sm font-medium">{summary}</div>
      ) : (
        <span />
      )}

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="hidden size-8 p-0 sm:flex"
          disabled={page <= 1}
          aria-label={accessibleLabels.firstPage}
          onClick={() => onPageChange(1)}
        >
          <ChevronsLeft className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 p-0"
          disabled={page <= 1}
          aria-label={accessibleLabels.previousPage}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeft className="size-4" />
        </Button>

        {pageNumbers.map((pageNumber, index) =>
          pageNumber === '...' ? (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="px-1 text-sm text-muted-foreground"
            >
              ...
            </span>
          ) : (
            <Button
              type="button"
              key={pageNumber}
              variant={page === pageNumber ? 'default' : 'outline'}
              className="h-8 min-w-8 px-2"
              aria-label={accessibleLabels.goToPage(pageNumber)}
              aria-current={page === pageNumber ? 'page' : undefined}
              onClick={() => onPageChange(pageNumber)}
            >
              {pageNumber}
            </Button>
          ),
        )}

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 p-0"
          disabled={page >= pageCount}
          aria-label={accessibleLabels.nextPage}
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="hidden size-8 p-0 sm:flex"
          disabled={page >= pageCount}
          aria-label={accessibleLabels.lastPage}
          onClick={() => onPageChange(pageCount)}
        >
          <ChevronsRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}

export { DataTablePagination }
export type { DataTablePaginationLabels }
