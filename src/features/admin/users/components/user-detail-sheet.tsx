import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useLocale } from '#/integrations/i18n/use-locale'
import { useAdminUserDetail } from '../api/users-queries'
import { formatUserTimestamp } from '../lib/format-user-timestamp'
import { getRoleLabelKey, getStatusLabelKey } from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import { UserAvatar } from './user-avatar'
import { UserAvatarActions } from './user-avatar-actions'
import type { ReactNode } from 'react'

type UserDetailSheetProps = {
  readonly userId: string | null
  readonly currentUserId?: string
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

function DetailField({
  label,
  children,
}: {
  readonly label: string
  readonly children: ReactNode
}) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm">{children}</dd>
    </div>
  )
}

export function UserDetailSheet({
  userId,
  currentUserId,
  open,
  onOpenChange,
}: UserDetailSheetProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const detailQuery = useAdminUserDetail(open ? userId : null)
  const detailError = detailQuery.isError
    ? normalizeApiError(detailQuery.error)
    : null
  const isAuthHandled =
    detailError?.code === 'AUTH_REQUIRED' ||
    detailError?.code === 'ROLE_FORBIDDEN'

  let content: ReactNode

  if (detailQuery.isPending || isAuthHandled) {
    content = (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-48 items-center justify-center rounded-md border text-sm text-muted-foreground"
      >
        {t('admin.users.detail.loading')}
      </div>
    )
  } else if (detailQuery.isError || detailError) {
    const messageKey =
      (detailError && getUsersErrorMessageKey(detailError)) ??
      'admin.users.errors.requestFailed'

    content = (
      <div
        role="alert"
        className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border p-8 text-center"
      >
        <p className="font-medium">{t('admin.users.detail.loadErrorTitle')}</p>
        <p className="text-sm text-muted-foreground">{t(messageKey)}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void detailQuery.refetch()
          }}
        >
          {t('admin.users.retry')}
        </Button>
      </div>
    )
  } else {
    const user = detailQuery.data

    content = (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 border-b pb-4">
          <div className="flex items-center gap-3">
            <UserAvatar
              avatar={user.avatar}
              alt={t('admin.users.detail.fields.avatar')}
              className="size-12"
              iconClassName="size-6"
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{user.nickname}</p>
              <p className="truncate text-sm text-muted-foreground">
                @{user.username}
              </p>
            </div>
          </div>
          {currentUserId !== undefined &&
          user.id !== currentUserId &&
          user.role === 'user' ? (
            <UserAvatarActions
              userId={user.id}
              hasAvatar={user.avatar !== null}
            />
          ) : null}
        </div>

        <dl className="grid gap-4">
          <DetailField label={t('admin.users.detail.fields.nickname')}>
            {user.nickname}
          </DetailField>
          <DetailField label={t('admin.users.detail.fields.username')}>
            {user.username}
          </DetailField>
          <DetailField label={t('admin.users.detail.fields.email')}>
            {user.email}
          </DetailField>
          <DetailField label={t('admin.users.detail.fields.role')}>
            {t(getRoleLabelKey(user.role))}
          </DetailField>
          <DetailField label={t('admin.users.detail.fields.status')}>
            {t(getStatusLabelKey(user.status))}
          </DetailField>
          <DetailField label={t('admin.users.detail.fields.createdAt')}>
            {formatUserTimestamp(user.createdAt, locale, timeZone)}
          </DetailField>
          <DetailField label={t('admin.users.detail.fields.updatedAt')}>
            {formatUserTimestamp(user.updatedAt, locale, timeZone)}
          </DetailField>
        </dl>
      </div>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t('admin.users.detail.title')}</SheetTitle>
          <SheetDescription>
            {t('admin.users.detail.description')}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4">{content}</div>
      </SheetContent>
    </Sheet>
  )
}
