import { useQuery } from '@tanstack/react-query'
import { Clock, MonitorSmartphone, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import {
  SettingsPageHeader,
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
} from '#/components/ui/settings'
import {
  formatRelativeSessionTime,
  useCurrentUserSessionsSummary,
} from '#/features/account/sessions'
import { currentUserQueryOptions } from '#/features/auth'
import { resolveStorageUrl } from '#/integrations/api/storage-url'
import { useLocale } from '#/integrations/i18n/use-locale'
import { ProfileBasicInfoCard } from '../components/profile-basic-info-card'

export function ProfileSettingsPage() {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const userQuery = useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
  const sessionsUserId = userQuery.isSuccess
    ? (userQuery.data?.id ?? null)
    : null
  const sessionsQuery = useCurrentUserSessionsSummary(sessionsUserId)
  const user = userQuery.isSuccess ? userQuery.data : null

  let heading = t('account.profile.unauthenticated')
  let description: string | undefined
  let meta: string | undefined
  let avatarUrl: string | null = null

  if (userQuery.isPending) {
    heading = t('account.profile.loading')
  } else if (userQuery.isError) {
    heading = t('account.profile.accountUnavailable')
  } else if (user) {
    heading = user.nickname.trim() || t('account.profile.nicknameUnset')
    description = user.email
    meta =
      user.role === 'admin'
        ? t('account.profile.role.admin')
        : t('account.profile.role.user')
    const rawAvatarUrl = user.avatar?.url.trim() || null
    avatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null
  }

  let sessionsDescription = t('account.profile.sessionsUnavailable')
  let activityDescription = t('account.profile.sessionsUnavailable')

  if (userQuery.isPending) {
    sessionsDescription = t('account.profile.loading')
    activityDescription = t('account.profile.loading')
  } else if (user && sessionsQuery.isPending) {
    sessionsDescription = t('account.profile.loading')
    activityDescription = t('account.profile.loading')
  } else if (user && sessionsQuery.isSuccess) {
    sessionsDescription = t('account.profile.sessionsCount', {
      count: sessionsQuery.data.total,
    })
    const latestSession = sessionsQuery.data.items.at(0)
    activityDescription = latestSession
      ? formatRelativeSessionTime(latestSession.lastActivityAt, locale)
      : t('account.profile.noRecentActivity')
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6">
      <SettingsPageHeader
        className="[&>h1]:sr-only"
        title={t('account.profile.title')}
        left={
          <SettingsPageHeaderLeft
            className="gap-[18px] sm:gap-[18px]"
            media={
              <Avatar aria-hidden="true" className="size-[92px] select-none">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt="" draggable={false} />
                ) : null}
                <AvatarFallback>
                  <UserRound aria-hidden="true" className="size-[46px]" />
                </AvatarFallback>
              </Avatar>
            }
            heading={heading}
            description={description}
            meta={meta}
            contentClassName="space-y-[5px]"
            headingClassName="text-xl font-semibold leading-tight select-none"
            descriptionClassName="text-base leading-normal"
            metaClassName="text-base leading-normal text-muted-foreground"
          />
        }
        right={
          <SettingsPageHeaderRight className="gap-x-8 @3xl/settings-page-header:gap-x-8">
            <SettingsPageHeaderRightItem
              icon={<MonitorSmartphone aria-hidden="true" />}
              title={t('account.profile.sessionsTitle')}
              description={sessionsDescription}
              className="gap-3"
              iconClassName="flex size-8 items-center justify-center text-foreground [&>svg]:size-7 @3xl/settings-page-header:[&>svg]:size-7"
              titleClassName="text-sm font-normal select-none @3xl/settings-page-header:text-sm"
              descriptionClassName="text-xs leading-normal @3xl/settings-page-header:text-xs"
            />
            <SettingsPageHeaderRightItem
              icon={<Clock aria-hidden="true" />}
              title={t('account.profile.recentActivityTitle')}
              description={activityDescription}
              className="gap-3"
              iconClassName="flex size-8 items-center justify-center text-foreground [&>svg]:size-7 @3xl/settings-page-header:[&>svg]:size-7"
              titleClassName="text-sm font-normal select-none @3xl/settings-page-header:text-sm"
              descriptionClassName="text-xs leading-normal @3xl/settings-page-header:text-xs"
            />
          </SettingsPageHeaderRight>
        }
      />

      <ProfileBasicInfoCard user={user} isPending={userQuery.isPending} />
    </div>
  )
}
