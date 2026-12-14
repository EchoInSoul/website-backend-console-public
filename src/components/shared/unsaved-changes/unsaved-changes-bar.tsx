import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { Button } from '#/components/ui/button'
import { Spinner } from '#/components/ui/spinner'
import { cn } from '#/lib/utils'

type UnsavedChangesBarProps = {
  visible: boolean
  saving: boolean
  onSave: () => void | Promise<void>
  onDiscard: () => void
  className?: string
}

export function UnsavedChangesBar({
  visible,
  saving,
  onSave,
  onDiscard,
  className,
}: UnsavedChangesBarProps) {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (!visible && !confirmOpen) {
    return null
  }

  return (
    <>
      <div
        data-slot="unsaved-changes-bar"
        className={cn(
          'fixed inset-x-4 bottom-4 z-40 flex flex-col gap-3 rounded-lg border bg-popover p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg sm:inset-x-auto sm:right-6 sm:bottom-6 sm:flex-row sm:items-center',
          className,
        )}
      >
        <span aria-live="polite" className="text-sm text-foreground">
          {t('form.unsavedChanges.message')}
        </span>
        <div className="flex gap-2 sm:ms-auto">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => setConfirmOpen(true)}
          >
            {t('form.unsavedChanges.discard')}
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={() => {
              void Promise.resolve()
                .then(onSave)
                .catch(() => undefined)
            }}
          >
            {saving ? (
              <>
                <Spinner aria-hidden="true" />
                {t('form.unsavedChanges.saving')}
              </>
            ) : (
              t('form.unsavedChanges.save')
            )}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('form.unsavedChanges.discardTitle')}
        description={t('form.unsavedChanges.discardDescription')}
        confirmText={t('form.unsavedChanges.discard')}
        destructive
        onConfirm={() => {
          setConfirmOpen(false)
          onDiscard()
        }}
      />
    </>
  )
}
