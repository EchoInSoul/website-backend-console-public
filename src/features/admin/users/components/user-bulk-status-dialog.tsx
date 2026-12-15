import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useBulkUpdateAdminUserStatusMutation } from '../api/users-mutations'
import { getStatusActionLabelKey, getStatusLabelKey } from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import type { UserStatus } from '#/integrations/api/generated/model'

type UserBulkStatusDialogProps = {
  readonly ids: readonly string[]
  readonly status: UserStatus
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onCompleted: () => void
}

export function UserBulkStatusDialog({
  ids,
  status,
  open,
  onOpenChange,
  onCompleted,
}: UserBulkStatusDialogProps) {
  const { t } = useTranslation()
  const mutation = useBulkUpdateAdminUserStatusMutation()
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
      const result = await mutation.mutateAsync({ ids, status })
      onCompleted()
      onOpenChange(false)
      toast.success(
        t('admin.users.bulk.statusSuccess', {
          count: result.data.updatedCount,
          status: t(getStatusLabelKey(status)),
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

  const descriptionKey =
    status === 'active'
      ? 'admin.users.bulk.statusDescriptionActive'
      : status === 'banned'
        ? 'admin.users.bulk.statusDescriptionBanned'
        : 'admin.users.bulk.statusDescriptionDisabled'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t('admin.users.bulk.statusTitle')}
      description={t(descriptionKey, { count })}
      confirmText={t(getStatusActionLabelKey(status))}
      cancelText={t('admin.users.bulk.cancel')}
      destructive={status !== 'active'}
      loading={mutation.isPending}
      disabled={count === 0}
      onConfirm={handleConfirm}
    />
  )
}
