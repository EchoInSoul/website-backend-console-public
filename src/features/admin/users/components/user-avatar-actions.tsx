import { useRef, useState } from 'react'
import { ImageUp, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { Button } from '#/components/ui/button'
import { normalizeApiError } from '#/integrations/api/api-error'
import {
  isAvatarFileWithinLimit,
  isSupportedAvatarFile,
} from '#/lib/validation/avatar-file'
import {
  useDeleteAdminUserAvatarMutation,
  useUploadAdminUserAvatarMutation,
} from '../api/users-mutations'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import type { ChangeEvent } from 'react'

type UserAvatarActionsProps = {
  readonly userId: string
  readonly hasAvatar: boolean
}

export function UserAvatarActions({
  userId,
  hasAvatar,
}: UserAvatarActionsProps) {
  const { t } = useTranslation()
  const uploadMutation = useUploadAdminUserAvatarMutation()
  const deleteMutation = useDeleteAdminUserAvatarMutation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false)
  const pending = uploadMutation.isPending || deleteMutation.isPending

  function reportError(error: unknown) {
    const apiError = normalizeApiError(error)
    const messageKey = getUsersErrorMessageKey(apiError)

    if (messageKey) {
      toast.info(t(messageKey))
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''

    if (!file || pending) {
      return
    }

    if (!isSupportedAvatarFile(file)) {
      toast.info(t('admin.users.avatar.invalidType'))
      return
    }

    if (!isAvatarFileWithinLimit(file)) {
      toast.info(t('admin.users.avatar.tooLarge'))
      return
    }

    try {
      await uploadMutation.mutateAsync({ userId, file })
      toast.success(t('admin.users.avatar.saved'))
    } catch (error) {
      reportError(error)
    }
  }

  async function handleRemove() {
    if (pending) {
      return
    }

    try {
      await deleteMutation.mutateAsync(userId)
      setRemoveDialogOpen(false)
      toast.success(t('admin.users.avatar.removed'))
    } catch (error) {
      reportError(error)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImageUp className="size-4" />
          {t('admin.users.avatar.change')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending || !hasAvatar}
          onClick={() => setRemoveDialogOpen(true)}
        >
          <Trash2 className="size-4" />
          {t('admin.users.avatar.remove')}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="sr-only"
          aria-label={t('admin.users.avatar.selectFile')}
          disabled={pending}
          onChange={(event) => void handleFileChange(event)}
        />
      </div>

      <ConfirmDialog
        open={removeDialogOpen}
        onOpenChange={setRemoveDialogOpen}
        title={t('admin.users.avatar.removeConfirmTitle')}
        description={t('admin.users.avatar.removeConfirmDescription')}
        confirmText={t('admin.users.avatar.remove')}
        destructive
        loading={deleteMutation.isPending}
        disabled={pending && !deleteMutation.isPending}
        onConfirm={handleRemove}
      />
    </>
  )
}
