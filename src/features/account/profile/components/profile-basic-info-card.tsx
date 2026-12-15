import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  AtSign,
  CalendarClock,
  ContactRound,
  Copy,
  Info,
  Pencil,
  ShieldUser,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#/components/ui/tooltip'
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
  shouldRefreshProfileOnAvatarError,
} from '../lib/profile-errors'
import { EditNicknameDialog } from './edit-nickname-dialog'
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
const USERNAME_DISPLAY_LENGTH = 8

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

function formatDisplayUsername(username: string) {
  return username.length > USERNAME_DISPLAY_LENGTH
    ? `${username.slice(0, USERNAME_DISPLAY_LENGTH)}…`
    : username
}

export function ProfileBasicInfoCard({
  user,
  isPending,
}: ProfileBasicInfoCardProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const queryClient = useQueryClient()
  const writeLock = useProfileWriteLock()
  const nicknameMutation = useUpdateNicknameMutation()
  const changeAvatarMutation = useChangeAvatarMutation()
  const removeAvatarMutation = useRemoveAvatarMutation()
  const [editNicknameOpen, setEditNicknameOpen] = useState(false)
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const placeholder = isPending
    ? t('account.profile.loading')
    : t('account.profile.unavailable')
  const displayNickname = user ? user.nickname : placeholder
  const displayUsername = user
    ? formatDisplayUsername(user.username)
    : placeholder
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

  async function updateNickname(nickname: string) {
    if (!user || writeLock.isLocked) {
      throw new Error('no current user or profile write locked')
    }

    const saved = await writeLock.runExclusive(async () => {
      await nicknameMutation.mutateAsync(nickname)
      return true
    })

    if (!saved) {
      throw new Error('profile write locked')
    }
  }

  async function handleCopyUsername() {
    if (!user) {
      return
    }

    try {
      await navigator.clipboard.writeText(user.username)
      toast.success(t('account.profile.username.copied'))
    } catch {
      // 浏览器不允许访问剪贴板时静默忽略
    }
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
      <SettingsGroup title={t('account.profile.title')}>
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
                <SettingsRowTitle>
                  {t('account.profile.fields.nickname')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.profile.fields.nicknameDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <div className="flex items-center gap-2">
                  <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                    {displayNickname}
                  </span>
                  {user ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={t('account.profile.nickname.edit')}
                            disabled={writeLock.isLocked}
                            onClick={() => setEditNicknameOpen(true)}
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        {t('account.profile.nickname.edit')}
                      </TooltipContent>
                    </Tooltip>
                  ) : null}
                </div>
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
                <div className="flex items-center gap-2">
                  <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                    {displayUsername}
                  </span>
                  {user ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={t('account.profile.username.copy')}
                          onClick={() => void handleCopyUsername()}
                        >
                          <Copy aria-hidden="true" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {t('account.profile.username.copy')}
                      </TooltipContent>
                    </Tooltip>
                  ) : null}
                </div>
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
                <div className="flex items-center justify-end gap-2">
                  <span className="relative inline-flex shrink-0">
                    <Avatar aria-hidden="true" className="size-10 select-none">
                      {avatarUrl ? (
                        <AvatarImage src={avatarUrl} alt="" draggable={false} />
                      ) : null}
                      <AvatarFallback>
                        <UserRound aria-hidden="true" className="size-5" />
                      </AvatarFallback>
                    </Avatar>
                    {user ? (
                      <DropdownMenu>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="absolute -right-1 -bottom-1 inline-flex">
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="size-6 rounded-full border-border bg-background p-0 text-foreground shadow-sm hover:bg-accent dark:border-border dark:bg-background dark:text-foreground dark:hover:bg-accent"
                                  aria-label={t(
                                    'account.profile.actions.editAvatar',
                                  )}
                                  disabled={writeLock.isLocked}
                                >
                                  <Pencil
                                    aria-hidden="true"
                                    className="size-3"
                                  />
                                </Button>
                              </DropdownMenuTrigger>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            {t('account.profile.actions.editAvatar')}
                          </TooltipContent>
                        </Tooltip>
                        <DropdownMenuContent align="end" className="min-w-36">
                          <DropdownMenuItem
                            onSelect={() => fileInputRef.current?.click()}
                          >
                            {t('account.profile.actions.changeAvatar')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!user.avatar}
                            onSelect={() => setRemoveDialogOpen(true)}
                          >
                            {t('account.profile.actions.removeAvatar')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </span>
                  {user ? (
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      className="sr-only"
                      aria-label={t('account.profile.actions.selectAvatarFile')}
                      disabled={writeLock.isLocked}
                      onChange={(event) => void handleAvatarFileChange(event)}
                    />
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

      <EditNicknameDialog
        open={editNicknameOpen}
        onOpenChange={setEditNicknameOpen}
        nickname={user?.nickname ?? ''}
        disabled={writeLock.isLocked}
        onSave={updateNickname}
      />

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
