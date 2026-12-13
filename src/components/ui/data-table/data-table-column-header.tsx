import { ChevronDown, ChevronUp, ChevronsUpDown, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { cn } from '#/lib/utils'

type SortDirection = 'asc' | 'desc' | false

type DataTableColumnHeaderLabels = {
  ascending?: string
  descending?: string
  reset?: string
}

type DataTableColumnHeaderProps = {
  title: string
  sortDirection?: SortDirection
  onSort?: (direction: Exclude<SortDirection, false>) => void
  onResetSorting?: () => void
  canSort?: boolean
  className?: string
  labels?: DataTableColumnHeaderLabels
}

function DataTableColumnHeader({
  title,
  sortDirection = false,
  onSort,
  onResetSorting,
  canSort = true,
  className,
  labels,
}: DataTableColumnHeaderProps) {
  const { t } = useTranslation()

  if (!canSort || !onSort) {
    return <div className={cn(className)}>{title}</div>
  }

  return (
    <div className={cn('flex items-center space-x-2', className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 data-[state=open]:bg-accent"
          >
            <span>{title}</span>
            {sortDirection === 'desc' ? (
              <ChevronDown className="ms-2 size-4" />
            ) : sortDirection === 'asc' ? (
              <ChevronUp className="ms-2 size-4" />
            ) : (
              <ChevronsUpDown className="ms-2 size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => onSort('asc')}>
            <ChevronUp className="size-3.5 text-muted-foreground/70" />
            {labels?.ascending ?? t('dataTable.sort.ascending')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSort('desc')}>
            <ChevronDown className="size-3.5 text-muted-foreground/70" />
            {labels?.descending ?? t('dataTable.sort.descending')}
          </DropdownMenuItem>
          {onResetSorting && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onResetSorting}>
                <RotateCcw className="size-3.5 text-muted-foreground/70" />
                {labels?.reset ?? t('dataTable.sort.reset')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export { DataTableColumnHeader }
export type { DataTableColumnHeaderLabels, SortDirection }
