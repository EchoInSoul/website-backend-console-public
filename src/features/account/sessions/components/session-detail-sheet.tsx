import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet'
import { useLocale } from '#/integrations/i18n/use-locale'
import { formatSessionTimestamp } from '../lib/format-session-timestamp'
import type { ReactNode } from 'react'
import type { Session } from '#/integrations/api/generated/model'

type SessionDetailSheetProps = {
  readonly session: Session | null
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

export function SessionDetailSheet({
  session,
  open,
  onOpenChange,
}: SessionDetailSheetProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const [displayedSession, setDisplayedSession] = useState<Session | null>(
    session,
  )

  if (session && session !== displayedSession) {
    setDisplayedSession(session)
  }

  const content = displayedSession ? (
    <div className="flex flex-col gap-6">
      <div className="border-b pb-4">
        <div className="min-w-0">
          <p className="truncate font-medium">{displayedSession.device}</p>
          <p className="truncate text-sm text-muted-foreground">
            {displayedSession.browser} · {displayedSession.os}
            {displayedSession.isCurrent ? (
              <span>
                {' · '}
                {t('account.sessions.currentDevice')}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <dl className="grid gap-4">
        <DetailField label={t('account.sessions.detail.fields.device')}>
          {displayedSession.device}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.browser')}>
          {displayedSession.browser}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.os')}>
          {displayedSession.os}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.ipAddress')}>
          {displayedSession.ipAddress ?? '—'}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.location')}>
          {displayedSession.location ?? '—'}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.lastActivityAt')}>
          {formatSessionTimestamp(
            displayedSession.lastActivityAt,
            locale,
            timeZone,
          )}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.createdAt')}>
          {formatSessionTimestamp(displayedSession.createdAt, locale, timeZone)}
        </DetailField>
        <DetailField label={t('account.sessions.detail.fields.expiresAt')}>
          {formatSessionTimestamp(displayedSession.expiresAt, locale, timeZone)}
        </DetailField>
      </dl>
    </div>
  ) : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t('account.sessions.detail.title')}</SheetTitle>
          <SheetDescription>
            {t('account.sessions.detail.description')}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4">{content}</div>
      </SheetContent>
    </Sheet>
  )
}
