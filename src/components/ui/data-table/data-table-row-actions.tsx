import { MoreHorizontal } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { cn } from '#/lib/utils'
import type * as React from 'react'

type DataTableRowActionsProps = {
  children: React.ReactNode
  label: string
  align?: React.ComponentProps<typeof DropdownMenuContent>['align']
  modal?: boolean
  triggerClassName?: string
  contentClassName?: string
}

function DataTableRowActions({
  children,
  label,
  align = 'end',
  modal = false,
  triggerClassName,
  contentClassName,
}: DataTableRowActionsProps) {
  return (
    <DropdownMenu modal={modal}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn('size-8 p-0', triggerClassName)}
          aria-label={label}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className={cn('w-48', contentClassName)}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { DataTableRowActions }
