import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  AtSign,
  CalendarClock,
  ContactRound,
  Info,
  ShieldUser,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  SettingsCard,
  SettingsCardContent,
  SettingsCardDescription,
  SettingsCardHeader,
  SettingsCardHeading,
  SettingsCardMedia,
  SettingsCardTitle,
  SettingsCardTrigger,
  SettingsCardTriggerContent,
  SettingsGroup,
  SettingsRow,
  SettingsRowActions,
  SettingsRowContent,
  SettingsRowDescription,
  SettingsRowMedia,
  SettingsRowTitle,
} from '#/components/ui/settings'
import { Spinner } from '#/components/ui/spinner'
import { currentUserQueryOptions } from '#/features/auth'
import { normalizeApiError } from '#/integrations/api/api-error'
import { resolveStorageUrl } from '#/integrations/api/storage-url'
import { useLocale } from '#/integrations/i18n/use-locale'
import {
  useChangeAvatarMutation,
  useRemoveAvatarMutation,
  useUpdateNicknameMutation,
} from '../api/profile-mutations'
import { useProfileWriteLock } from '../hooks/use-profile-write-lock'
import { formatProfileCreatedAt } from '../lib/format-profile-created-at'
import {
  getAvatarErrorMessageKey,
  getRequestErrorMessageKey,
  isNicknameValidationError,
  shouldRefreshProfileOnAvatarError,
} from '../lib/profile-errors'
import { createProfileNicknameSchema } from '../schemas/profile-schemas'
import type { ChangeEvent } from 'react'
import type { User } from '#/integrations/api/generated/model'

const AVATAR_MAX_BYTES = 2 * 1024 * 1024
const AVATAR_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/apng',
  'image/x-png',
  'image/gif',
  'image/webp',
])
const AVATAR_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp'])

type ProfileBasicInfoCardProps = {
  user: User | null
  isPending: boolean
}

function isSupportedAvatarFile(file: File) {
  const mimeType = file.type.toLowerCase()

  if (mimeType) {
    return AVATAR_MIME_TYPES.has(mimeType)
  }

  const extension = file.name.split('.').pop()?.toLowerCase()

  return extension ? AVATAR_EXTENSIONS.has(extension) : false
}

export function ProfileBasicInfoCard({
  user,
  isPending,
}: ProfileBasicInfoCardProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const queryClient = useQueryClient()
  const nicknameSchema = useMemo(() => createProfileNicknameSchema(t), [t])
  const writeLock = useProfileWriteLock()
  const nicknameMutation = useUpdateNicknameMutation()
  const changeAvatarMutation = useChangeAvatarMutation()
  const removeAvatarMutation = useRemoveAvatarMutation()
  const [isEditingNickname, setIsEditingNickname] = useState(false)
  const [nicknameDraft, setNicknameDraft] = useState('')
  const [nicknameError, setNicknameError] = useState<string | null>(null)
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const placeholder = isPending
    ? t('account.profile.loading')
    : t('account.profile.unavailable')
  const displayNickname = user ? user.nickname : placeholder
  const displayUsername = user ? user.username : placeholder
  const displayRole = user
    ? user.role === 'admin'
      ? t('account.profile.role.admin')
      : t('account.profile.role.user')
    : placeholder
  const createdAt = user
    ? formatProfileCreatedAt(user.createdAt, locale, timeZone)
    : null
  const displayCreatedAt = user
    ? (createdAt ?? t('account.profile.unavailable'))
    : placeholder
  const rawAvatarUrl = user?.avatar?.url.trim() || null
  const avatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null

  const nicknameValidation = nicknameSchema.safeParse(nicknameDraft)
  const nicknameValidationMessage = nicknameValidation.success
    ? null
    : (nicknameValidation.error.issues[0]?.message ??
      t('account.profile.nickname.invalid'))
  const nicknameFieldError = isEditingNickname
    ? (nicknameError ?? nicknameValidationMessage)
    : null
  const canSaveNickname =
    user !== null &&
    isEditingNickname &&
    !writeLock.isLocked &&
    !nicknameMutation.isPending &&
    nicknameValidation.success &&
    nicknameValidation.data !== user.nickname

  function handleEditNickname() {
    if (!user || writeLock.isLocked) {
      return
    }

    setNicknameDraft(user.nickname)
    setNicknameError(null)
    setIsEditingNickname(true)
  }

  function handleCancelNickname() {
    if (nicknameMutation.isPending) {
      return
    }

    setIsEditingNickname(false)
    setNicknameError(null)
  }

  function handleNicknameChange(value: string) {
    setNicknameDraft(value)
    setNicknameError(null)
  }

  async function handleSaveNickname() {
    if (!user || writeLock.isLocked || nicknameMutation.isPending) {
      return
    }

    const parsed = nicknameSchema.safeParse(nicknameDraft)

    if (!parsed.success) {
      setNicknameError(
        parsed.error.issues[0]?.message ??
          t('account.profile.nickname.invalid'),
      )
      return
    }

    if (parsed.data === user.nickname) {
      return
    }

    await writeLock.runExclusive(async () => {
      setNicknameError(null)

      try {
        await nicknameMutation.mutateAsync(parsed.data)
        setIsEditingNickname(false)
        toast.success(t('account.profile.nickname.saved'))
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (isNicknameValidationError(apiError)) {
          setNicknameError(t('account.profile.nickname.invalid'))
          return
        }

        const messageKey = getRequestErrorMessageKey(apiError)

        if (messageKey) {
          toast.info(t(messageKey))
        }
      }
    })
  }

  async function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''

    if (!file || writeLock.isLocked) {
      return
    }

    if (!isSupportedAvatarFile(file)) {
      toast.info(t('account.profile.avatar.invalidType'))
      return
    }

    if (file.size > AVATAR_MAX_BYTES) {
      toast.info(t('account.profile.avatar.tooLarge'))
      return
    }

    await writeLock.runExclusive(async () => {
      try {
        await changeAvatarMutation.mutateAsync(file)
        toast.success(t('account.profile.avatar.saved'))
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (shouldRefreshProfileOnAvatarError(apiError)) {
          await queryClient.invalidateQueries({
            queryKey: currentUserQueryOptions.queryKey,
          })
        }

        const messageKey = getAvatarErrorMessageKey(apiError)

        if (messageKey) {
          toast.info(t(messageKey))
        }
      }
    })
  }

  async function handleRemoveAvatar() {
    if (!user?.avatar || writeLock.isLocked) {
      setRemoveDialogOpen(false)
      return
    }

    await writeLock.runExclusive(async () => {
      try {
        await removeAvatarMutation.mutateAsync()
        setRemoveDialogOpen(false)
        toast.success(t('account.profile.avatar.removed'))
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (shouldRefreshProfileOnAvatarError(apiError)) {
          await queryClient.invalidateQueries({
            queryKey: currentUserQueryOptions.queryKey,
          })
        }

        const messageKey = getAvatarErrorMessageKey(apiError)

        if (messageKey) {
          toast.info(t(messageKey))
        }

        setRemoveDialogOpen(false)
      }
    })
  }

  return (
    <>
      <SettingsGroup
        className="mt-14"
        title={
          <span className="text-lg font-medium">
            {t('account.profile.title')}
          </span>
        }
      >
        <SettingsCard collapsible defaultOpen>
          <SettingsCardHeader>
            <SettingsCardHeading>
              <SettingsCardTrigger>
                <SettingsCardMedia>
                  <Info aria-hidden="true" />
                </SettingsCardMedia>
                <SettingsCardTriggerContent>
                  <SettingsCardTitle>
                    {t('account.profile.basicInfoTitle')}
                  </SettingsCardTitle>
                  <SettingsCardDescription>
                    {t('account.profile.basicInfoDescription')}
                  </SettingsCardDescription>
                </SettingsCardTriggerContent>
              </SettingsCardTrigger>
            </SettingsCardHeading>
          </SettingsCardHeader>

          <SettingsCardContent>
            <SettingsRow>
              <SettingsRowMedia>
                <ContactRound aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                {isEditingNickname ? (
                  <Label
                    htmlFor="profile-nickname"
                    className="text-base font-normal leading-6 text-foreground"
                  >
                    {t('account.profile.fields.nickname')}
                  </Label>
                ) : (
                  <SettingsRowTitle>
                    {t('account.profile.fields.nickname')}
                  </SettingsRowTitle>
                )}
                <SettingsRowDescription>
                  {t('account.profile.fields.nicknameDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                {isEditingNickname ? (
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2">
                      <Input
                        id="profile-nickname"
                        value={nicknameDraft}
                        onChange={(event) =>
                          handleNicknameChange(event.currentTarget.value)
                        }
                        disabled={writeLock.isLocked}
                        aria-invalid={Boolean(nicknameFieldError)}
                        className="w-32 sm:w-44"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleSaveNickname()}
                        disabled={!canSaveNickname}
                      >
                        {nicknameMutation.isPending ? (
                          <>
                            <Spinner data-icon="inline-start" />
                            {t('account.profile.actions.saving')}
                          </>
                        ) : (
                          t('account.profile.actions.save')
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={handleCancelNickname}
                        disabled={nicknameMutation.isPending}
                      >
                        {t('common.cancel')}
                      </Button>
                    </div>
                    {nicknameFieldError ? (
                      <p role="alert" className="text-xs text-destructive">
                        {nicknameFieldError}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                      {displayNickname}
                    </span>
                    {user ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleEditNickname}
                        disabled={writeLock.isLocked}
                      >
                        {t('account.profile.actions.edit')}
                      </Button>
                    ) : null}
                  </div>
                )}
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <AtSign aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>
                  {t('account.profile.fields.username')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.profile.fields.usernameDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                  {displayUsername}
                </span>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <UserRound aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>
                  {t('account.profile.fields.avatar')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.profile.fields.avatarDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Avatar aria-hidden="true" className="size-10">
                    {avatarUrl ? (
                      <AvatarImage src={avatarUrl} alt="" draggable={false} />
                    ) : null}
                    <AvatarFallback>
                      <UserRound aria-hidden="true" className="size-5" />
                    </AvatarFallback>
                  </Avatar>
                  {user ? (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        className="sr-only"
                        aria-label={t(
                          'account.profile.actions.selectAvatarFile',
                        )}
                        disabled={writeLock.isLocked}
                        onChange={(event) => void handleAvatarFileChange(event)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={writeLock.isLocked}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {changeAvatarMutation.isPending ? (
                          <>
                            <Spinner data-icon="inline-start" />
                            {t('account.profile.actions.uploadingAvatar')}
                          </>
                        ) : (
                          t('account.profile.actions.changeAvatar')
                        )}
                      </Button>
                      {user.avatar ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={writeLock.isLocked}
                          onClick={() => setRemoveDialogOpen(true)}
                        >
                          {t('account.profile.actions.removeAvatar')}
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <ShieldUser aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>
                  {t('account.profile.fields.role')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.profile.fields.roleDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                  {displayRole}
                </span>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <CalendarClock aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>
                  {t('account.profile.fields.createdAt')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.profile.fields.createdAtDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                  {displayCreatedAt}
                </span>
              </SettingsRowActions>
            </SettingsRow>
          </SettingsCardContent>
        </SettingsCard>
      </SettingsGroup>

      <ConfirmDialog
        open={removeDialogOpen}
        onOpenChange={setRemoveDialogOpen}
        title={t('account.profile.avatar.removeConfirmTitle')}
        description={t('account.profile.avatar.removeConfirmDescription')}
        confirmText={t('account.profile.actions.removeAvatar')}
        destructive
        loading={removeAvatarMutation.isPending}
        disabled={writeLock.isLocked && !removeAvatarMutation.isPending}
        onConfirm={handleRemoveAvatar}
      />
    </>
  )
}
