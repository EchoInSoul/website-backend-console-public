import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useDeleteAdminUserMutation } from '../api/users-mutations'
import { getUserDisplayName } from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import type { User } from '#/integrations/api/generated/model'

type UserDeleteDialogProps = {
  readonly user: User | null
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function UserDeleteDialog({
  user,
  open,
  onOpenChange,
}: UserDeleteDialogProps) {
  const { t } = useTranslation()
  const mutation = useDeleteAdminUserMutation()
  const submittingRef = useRef(false)
  const visibleUser = user
  const displayName = visibleUser ? getUserDisplayName(visibleUser) : ''

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function handleConfirm() {
    if (
      !visibleUser ||
      visibleUser.role !== 'user' ||
      submittingRef.current ||
      mutation.isPending
    ) {
      return
    }

    submittingRef.current = true

    try {
      await mutation.mutateAsync(visibleUser.id)
      toast.success(t('admin.users.deleteDialog.success'))
      onOpenChange(false)
    } catch (error) {
      const apiError = normalizeApiError(error)

      if (apiError.code === 'USER_NOT_FOUND') {
        toast.info(t('admin.users.errors.userNotFound'))
        onOpenChange(false)
        return
      }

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
      title={t('admin.users.deleteDialog.title')}
      description={t('admin.users.deleteDialog.description', {
        name: displayName,
      })}
      confirmText={t('admin.users.deleteDialog.confirm')}
      cancelText={t('admin.users.deleteDialog.cancel')}
      destructive
      loading={mutation.isPending}
      onConfirm={handleConfirm}
    />
  )
}
