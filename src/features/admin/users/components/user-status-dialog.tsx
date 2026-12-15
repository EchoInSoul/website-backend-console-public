import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useUpdateAdminUserStatusMutation } from '../api/users-mutations'
import { getStatusLabelKey, getUserDisplayName } from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import type { User, UserStatus } from '#/integrations/api/generated/model'

type UserStatusDialogProps = {
  readonly user: User
  readonly nextStatus: UserStatus
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

function getStatusActionLabelKey(status: UserStatus) {
  switch (status) {
    case 'active':
      return 'admin.users.actions.setStatusActive'
    case 'banned':
      return 'admin.users.actions.setStatusBanned'
    case 'disabled':
      return 'admin.users.actions.setStatusDisabled'
  }
}

export function UserStatusDialog({
  user,
  nextStatus,
  open,
  onOpenChange,
}: UserStatusDialogProps) {
  const { t } = useTranslation()
  const mutation = useUpdateAdminUserStatusMutation()
  const submittingRef = useRef(false)
  const displayName = getUserDisplayName(user)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function handleConfirm() {
    if (
      user.role !== 'user' ||
      user.status === nextStatus ||
      submittingRef.current ||
      mutation.isPending
    ) {
      return
    }

    submittingRef.current = true

    try {
      await mutation.mutateAsync({
        userId: user.id,
        status: nextStatus,
      })
      toast.success(
        t('admin.users.statusDialog.success', {
          status: t(getStatusLabelKey(nextStatus)),
        }),
      )
      onOpenChange(false)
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

  if (user.role !== 'user') {
    return null
  }

  const descriptionKey =
    nextStatus === 'active'
      ? 'admin.users.statusDialog.descriptionActive'
      : nextStatus === 'banned'
        ? 'admin.users.statusDialog.descriptionBanned'
        : 'admin.users.statusDialog.descriptionDisabled'

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t('admin.users.statusDialog.title')}
      description={t(descriptionKey, { name: displayName })}
      confirmText={t(getStatusActionLabelKey(nextStatus))}
      destructive={nextStatus !== 'active'}
      loading={mutation.isPending}
      onConfirm={handleConfirm}
    />
  )
}
