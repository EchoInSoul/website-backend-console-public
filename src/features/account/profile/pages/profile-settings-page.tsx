import { useQuery } from '@tanstack/react-query'
import {
  AtSign,
  CalendarClock,
  Clock,
  ContactRound,
  Info,
  MonitorSmartphone,
  ShieldUser,
  UserRound,
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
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
  SettingsPageHeader,
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
  SettingsRow,
  SettingsRowActions,
  SettingsRowContent,
  SettingsRowDescription,
  SettingsRowMedia,
  SettingsRowTitle,
} from '#/components/ui/settings'
import {
  formatRelativeSessionTime,
  useCurrentUserSessionsSummary,
} from '#/features/account/sessions'
import { currentUserQueryOptions } from '#/features/auth'
import { resolveStorageUrl } from '#/integrations/api/storage-url'

const LOADING_TEXT = '加载中…'
const SESSIONS_UNAVAILABLE_TEXT = '会话信息暂不可用'

export function ProfileSettingsPage() {
  const userQuery = useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
  const sessionsUserId = userQuery.isSuccess
    ? (userQuery.data?.id ?? null)
    : null
  const sessionsQuery = useCurrentUserSessionsSummary(sessionsUserId)
  const user = userQuery.isSuccess ? userQuery.data : null

  let heading = '未登录'
  let description: string | undefined
  let meta: string | undefined
  let avatarUrl: string | null = null

  if (userQuery.isPending) {
    heading = LOADING_TEXT
  } else if (userQuery.isError) {
    heading = '账户信息暂不可用'
  } else if (user) {
    heading = user.nickname.trim() || '未设置昵称'
    description = user.email
    meta = user.role === 'admin' ? '管理员' : '普通用户'
    const rawAvatarUrl = user.avatar?.url.trim() || null
    avatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null
  }

  let sessionsDescription = SESSIONS_UNAVAILABLE_TEXT
  let activityDescription = SESSIONS_UNAVAILABLE_TEXT

  if (userQuery.isPending) {
    sessionsDescription = LOADING_TEXT
    activityDescription = LOADING_TEXT
  } else if (user && sessionsQuery.isPending) {
    sessionsDescription = LOADING_TEXT
    activityDescription = LOADING_TEXT
  } else if (user && sessionsQuery.isSuccess) {
    sessionsDescription = `${sessionsQuery.data.total} 个有效会话`
    const latestSession = sessionsQuery.data.items.at(0)
    activityDescription = latestSession
      ? formatRelativeSessionTime(latestSession.lastActivityAt)
      : '暂无活动记录'
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6">
      <SettingsPageHeader
        className="[&>h1]:sr-only"
        title="个人资料"
        left={
          <SettingsPageHeaderLeft
            className="gap-[18px] sm:gap-[18px]"
            media={
              <Avatar aria-hidden="true" className="size-[92px]">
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
            headingClassName="text-xl font-semibold leading-tight"
            descriptionClassName="text-base leading-normal"
            metaClassName="text-base leading-normal text-muted-foreground"
          />
        }
        right={
          <SettingsPageHeaderRight className="gap-x-8 @3xl/settings-page-header:gap-x-8">
            <SettingsPageHeaderRightItem
              icon={<MonitorSmartphone aria-hidden="true" />}
              title="登录会话"
              description={sessionsDescription}
              className="gap-3"
              iconClassName="flex size-8 items-center justify-center text-foreground [&>svg]:size-7 @3xl/settings-page-header:[&>svg]:size-7"
              titleClassName="text-sm font-normal @3xl/settings-page-header:text-sm"
              descriptionClassName="text-xs leading-normal @3xl/settings-page-header:text-xs"
            />
            <SettingsPageHeaderRightItem
              icon={<Clock aria-hidden="true" />}
              title="最近活动"
              description={activityDescription}
              className="gap-3"
              iconClassName="flex size-8 items-center justify-center text-foreground [&>svg]:size-7 @3xl/settings-page-header:[&>svg]:size-7"
              titleClassName="text-sm font-normal @3xl/settings-page-header:text-sm"
              descriptionClassName="text-xs leading-normal @3xl/settings-page-header:text-xs"
            />
          </SettingsPageHeaderRight>
        }
      />

      <SettingsGroup
        className="mt-14"
        title={<span className="text-lg font-medium">个人资料</span>}
      >
        <SettingsCard collapsible defaultOpen>
          <SettingsCardHeader>
            <SettingsCardHeading>
              <SettingsCardTrigger>
                <SettingsCardMedia>
                  <Info aria-hidden="true" />
                </SettingsCardMedia>
                <SettingsCardTriggerContent>
                  <SettingsCardTitle>基本信息</SettingsCardTitle>
                  <SettingsCardDescription>
                    这些信息用于展示你的账户身份。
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
                <Label
                  htmlFor="profile-nickname"
                  className="text-base font-normal leading-6 text-foreground"
                >
                  昵称
                </Label>
                <SettingsRowDescription>
                  用于展示的昵称。
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <Input
                  id="profile-nickname"
                  defaultValue="示例用户"
                  className="w-32 sm:w-44"
                />
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <AtSign aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>用户名</SettingsRowTitle>
                <SettingsRowDescription>
                  系统生成的唯一账号标识。
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                  user_placeholder
                </span>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <UserRound aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>头像</SettingsRowTitle>
                <SettingsRowDescription>
                  当前账户使用的头像。
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <Avatar aria-hidden="true" className="size-10">
                  <AvatarFallback>
                    <UserRound aria-hidden="true" className="size-5" />
                  </AvatarFallback>
                </Avatar>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <ShieldUser aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>角色</SettingsRowTitle>
                <SettingsRowDescription>
                  决定账户可使用的功能范围。
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                  示例角色
                </span>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowMedia>
                <CalendarClock aria-hidden="true" />
              </SettingsRowMedia>
              <SettingsRowContent>
                <SettingsRowTitle>注册时间</SettingsRowTitle>
                <SettingsRowDescription>
                  账户创建的时间。
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                  2026-01-01 09:00
                </span>
              </SettingsRowActions>
            </SettingsRow>
          </SettingsCardContent>
        </SettingsCard>
      </SettingsGroup>
    </div>
  )
}
