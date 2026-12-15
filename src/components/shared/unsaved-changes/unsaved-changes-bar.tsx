import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

const EXIT_DURATION_MS = 200

type UnsavedChangesBarProps = {
  visible: boolean
  saving: boolean
  onSave: () => void | Promise<void>
  className?: string
  disabled?: boolean
}

export function UnsavedChangesBar({
  visible,
  saving,
  onSave,
  className,
  disabled = false,
}: UnsavedChangesBarProps) {
  const { t } = useTranslation()
  const [mounted, setMounted] = useState(visible)
  const [open, setOpen] = useState(visible)

  useEffect(() => {
    if (visible) {
      queueMicrotask(() => {
        setMounted(true)
        setOpen(true)
      })
      return
    }

    queueMicrotask(() => setOpen(false))
    const timer = setTimeout(() => setMounted(false), EXIT_DURATION_MS)

    return () => clearTimeout(timer)
  }, [visible])

  if (!mounted) {
    return null
  }

  return (
    <div
      data-slot="unsaved-changes-bar"
      data-state={open ? 'open' : 'closed'}
      className={cn(
        'fixed inset-x-4 bottom-4 z-40 flex justify-end rounded-lg border bg-popover p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg duration-200 sm:inset-x-auto sm:right-6 sm:bottom-6',
        'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2',
        'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-2',
        className,
      )}
    >
      <Button
        type="button"
        disabled={saving || disabled}
        onClick={() => {
          void Promise.resolve()
            .then(onSave)
            .catch(() => undefined)
        }}
      >
        {t('form.unsavedChanges.save')}
      </Button>
    </div>
  )
}
