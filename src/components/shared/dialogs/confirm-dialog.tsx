import { XIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import { buttonVariants } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import type { ReactNode } from 'react'

export type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  children?: ReactNode
  confirmText?: string
  cancelText?: string
  destructive?: boolean
  loading?: boolean
  disabled?: boolean
  onConfirm: () => void | Promise<void>
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmText,
  cancelText,
  destructive = false,
  loading = false,
  disabled = false,
  onConfirm,
}: ConfirmDialogProps) {
  const { t } = useTranslation()

  function handleOpenChange(nextOpen: boolean) {
    if (loading && !nextOpen) {
      return
    }

    onOpenChange(nextOpen)
  }

  function handleConfirm() {
    void Promise.resolve()
      .then(onConfirm)
      .catch(() => undefined)
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden">
        <div
          data-slot="confirm-dialog-surface"
          className="relative flex min-h-0 max-h-full flex-col gap-5 rounded-lg bg-popover p-5 ring ring-border"
        >
          <button
            type="button"
            aria-label={t('common.close')}
            disabled={loading}
            onClick={() => handleOpenChange(false)}
            className="absolute inset-e-4 top-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
          </button>

          <AlertDialogHeader className="shrink-0">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>

          {children ? (
            <div className="min-h-0 overflow-y-auto">{children}</div>
          ) : null}

          <AlertDialogFooter className="shrink-0">
            <AlertDialogCancel disabled={loading}>
              {cancelText ?? t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(
                destructive && buttonVariants({ variant: 'destructive' }),
              )}
              disabled={loading || disabled}
              onClick={(event) => {
                event.preventDefault()
                handleConfirm()
              }}
            >
              {confirmText ?? t('common.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
