import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { cn } from '#/lib/utils'

type DataTableViewOption = {
  id: string
  label: string
  visible: boolean
  canHide?: boolean
}

type DataTableViewOptionsProps = {
  columns: DataTableViewOption[]
  onColumnVisibilityChange: (columnId: string, visible: boolean) => void
  buttonLabel?: string
  menuLabel?: string
  className?: string
}

function DataTableViewOptions({
  columns,
  onColumnVisibilityChange,
  buttonLabel,
  menuLabel,
  className,
}: DataTableViewOptionsProps) {
  const { t } = useTranslation()
  const hideableColumns = columns.filter((column) => column.canHide !== false)

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn('ms-auto flex h-8', className)}
        >
          <SlidersHorizontal className="size-4" />
          {buttonLabel ?? t('dataTable.view.button')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>
          {menuLabel ?? t('dataTable.view.menu')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {hideableColumns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.visible}
            onCheckedChange={(checked) =>
              onColumnVisibilityChange(column.id, checked)
            }
          >
            {column.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { DataTableViewOptions }
export type { DataTableViewOption }
