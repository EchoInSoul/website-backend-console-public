import { useRef } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import { Separator } from '#/components/ui/separator'
import { cn } from '#/lib/utils'
import type { KeyboardEvent, ReactNode } from 'react'

type DataTableBulkActionsProps = {
  selectedCount: number
  onClearSelection: () => void
  children: ReactNode
  entityName?: string
  selectedLabel?: string
  clearSelectionLabel?: string
  className?: string
}

function DataTableBulkActions({
  selectedCount,
  onClearSelection,
  children,
  entityName,
  selectedLabel,
  clearSelectionLabel,
  className,
}: DataTableBulkActionsProps) {
  const { t } = useTranslation()
  const toolbarRef = useRef<HTMLDivElement>(null)
  const resolvedEntityName = entityName ?? t('dataTable.bulkActions.entityName')
  const resolvedSelectedLabel =
    selectedLabel ?? t('dataTable.bulkActions.selected')
  const resolvedClearSelectionLabel =
    clearSelectionLabel ?? t('dataTable.bulkActions.clearSelection')

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = toolbarRef.current?.querySelectorAll<HTMLButtonElement>(
      'button:not(:disabled)',
    )
    if (!buttons?.length) return

    const currentIndex = Array.from(buttons).findIndex(
      (button) => button === document.activeElement,
    )

    let nextIndex: number | undefined
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % buttons.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = currentIndex <= 0 ? buttons.length - 1 : currentIndex - 1
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = buttons.length - 1
    } else if (event.key === 'Escape') {
      const target = event.target as HTMLElement
      const activeElement = document.activeElement as HTMLElement
      const isFromDropdown =
        target.closest('[data-slot="dropdown-menu-trigger"]') ||
        target.closest('[data-slot="dropdown-menu-content"]') ||
        activeElement.closest('[data-slot="dropdown-menu-trigger"]') ||
        activeElement.closest('[data-slot="dropdown-menu-content"]')

      if (isFromDropdown) return

      event.preventDefault()
      onClearSelection()
    }

    if (nextIndex !== undefined) {
      event.preventDefault()
      buttons[nextIndex].focus()
    }
  }

  if (selectedCount <= 0) return null

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {t('dataTable.bulkActions.announcement', {
          count: selectedCount,
          entityName: resolvedEntityName,
        })}
      </div>
      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label={t('dataTable.bulkActions.toolbarLabel', {
          count: selectedCount,
          entityName: resolvedEntityName,
        })}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl transition-all delay-100 duration-300 ease-out hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
          className,
        )}
      >
        <div className="flex items-center gap-x-2 rounded-xl border bg-background/95 p-2 shadow-xl backdrop-blur-lg supports-backdrop-filter:bg-background/60">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onClearSelection}
            className="size-6 rounded-full"
            aria-label={resolvedClearSelectionLabel}
            title={resolvedClearSelectionLabel}
          >
            <X className="size-3.5" />
          </Button>

          <Separator
            className="h-5"
            orientation="vertical"
            aria-hidden="true"
          />

          <div className="flex items-center gap-x-1 text-sm">
            <span className="min-w-8 rounded-lg bg-primary px-2 py-0.5 text-center text-xs text-primary-foreground">
              {selectedCount}
            </span>
            <span className="hidden sm:inline">{resolvedSelectedLabel}</span>
          </div>

          <Separator
            className="h-5"
            orientation="vertical"
            aria-hidden="true"
          />

          {children}
        </div>
      </div>
    </>
  )
}

export { DataTableBulkActions }
