import { XIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { cn } from '#/lib/utils'
import type { ReactNode } from 'react'

const SIZE_CLASSES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-[640px]',
} as const

export type DialogFrameSize = keyof typeof SIZE_CLASSES

export type DialogFrameProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  size?: DialogFrameSize
  children: ReactNode
  footer?: ReactNode
  showCloseButton?: boolean
}

export function DialogFrame({
  open,
  onOpenChange,
  title,
  description,
  size = 'md',
  children,
  footer,
  showCloseButton = true,
}: DialogFrameProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-muted/80"
        className={cn(
          'flex max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-xl border-0 bg-muted p-1 shadow-lg ring ring-border',
          SIZE_CLASSES[size],
        )}
      >
        <div
          data-slot="dialog-frame-surface"
          className="relative flex min-h-0 max-h-full flex-col gap-5 rounded-lg bg-popover p-5 ring ring-border"
        >
          {showCloseButton ? (
            <DialogClose
              aria-label={t('common.close')}
              className="absolute inset-e-4 top-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
            >
              <XIcon />
            </DialogClose>
          ) : null}

          <DialogHeader className="shrink-0">
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

          {footer ? (
            <DialogFooter className="shrink-0">{footer}</DialogFooter>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
