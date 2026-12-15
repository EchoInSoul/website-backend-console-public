import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useBulkDeleteAdminUsersMutation } from '../api/users-mutations'
import { getUsersErrorMessageKey } from '../lib/user-errors'

type UserBulkDeleteDialogProps = {
  readonly ids: readonly string[]
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onCompleted: () => void
}

export function UserBulkDeleteDialog({
  ids,
  open,
  onOpenChange,
  onCompleted,
}: UserBulkDeleteDialogProps) {
  const { t } = useTranslation()
  const mutation = useBulkDeleteAdminUsersMutation()
  const submittingRef = useRef(false)
  const count = ids.length

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function handleConfirm() {
    if (count === 0 || submittingRef.current || mutation.isPending) {
      return
    }

    submittingRef.current = true

    try {
      const result = await mutation.mutateAsync(ids)
      onCompleted()
      onOpenChange(false)
      toast.success(
        t('admin.users.bulk.deleteSuccess', {
          count: result.data.deletedCount,
        }),
      )
    } catch (error) {
      const apiError = normalizeApiError(error)
      const messageKey = getUsersErrorMessageKey(apiError)

      if (messageKey) {
        toast.info(t(messageKey))
      }
    } finally {
      submittingRef.current = false
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t('admin.users.bulk.deleteTitle')}
      description={t('admin.users.bulk.deleteDescription', { count })}
      confirmText={t('admin.users.bulk.deleteConfirm')}
      cancelText={t('admin.users.bulk.cancel')}
      destructive
      loading={mutation.isPending}
      disabled={count === 0}
      onConfirm={handleConfirm}
    />
  )
}
