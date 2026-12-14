import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import { currentUserQueryOptions } from '#/features/auth'
import { normalizeApiError } from '#/integrations/api/api-error'
import { getSessionsErrorMessageKey } from '../lib/session-errors'
import { useCurrentUserSessionsList } from '../api/sessions-queries'
import { SessionsTable } from '../components/sessions-table'
import type {
  SessionsListSortBy,
  SessionsListSortOrder,
} from '../api/sessions-queries'
import type { ReactNode } from 'react'

export type AccountSessionsPageProps = {
  readonly page: number
  readonly sortBy: SessionsListSortBy
  readonly sortOrder: SessionsListSortOrder
  readonly onPageChange: (page: number) => void
  readonly onSortChange: (
    sortBy: SessionsListSortBy,
    sortOrder: SessionsListSortOrder,
  ) => void
}

function SessionsStatus({ message }: { readonly message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-48 items-center justify-center rounded-md border text-sm text-muted-foreground"
    >
      {message}
    </div>
  )
}

function SessionsErrorState({
  title,
  description,
  retryLabel,
  onRetry,
}: {
  readonly title: string
  readonly description: string
  readonly retryLabel: string
  readonly onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border p-8 text-center"
    >
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  )
}

export function AccountSessionsPage({
  page,
  sortBy,
  sortOrder,
  onPageChange,
  onSortChange,
}: AccountSessionsPageProps) {
  const { t } = useTranslation()
  const userQuery = useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
  const userId = userQuery.isSuccess ? (userQuery.data?.id ?? null) : null
  const listQuery = useCurrentUserSessionsList(userId, {
    page,
    sortBy,
    sortOrder,
  })

  const userError = userQuery.isError
    ? normalizeApiError(userQuery.error)
    : null
  const listError = listQuery.isError
    ? normalizeApiError(listQuery.error)
    : null
  const isAuthRequired =
    userError?.code === 'AUTH_REQUIRED' || listError?.code === 'AUTH_REQUIRED'
  const isPaginationOutOfRange = listError?.code === 'PAGINATION_OUT_OF_RANGE'

  useEffect(() => {
    if (!isPaginationOutOfRange || page === 1) {
      return
    }

    onPageChange(1)
  }, [isPaginationOutOfRange, page, onPageChange])

  useEffect(() => {
    if (!listQuery.isSuccess) {
      return
    }

    const data = listQuery.data

    if (data.total > 0 && data.items.length === 0 && page > data.totalPages) {
      onPageChange(Math.max(1, data.totalPages))
    }
  }, [listQuery.isSuccess, listQuery.data, page, onPageChange])

  const isOutOfRange =
    listQuery.isSuccess &&
    listQuery.data.total > 0 &&
    listQuery.data.items.length === 0 &&
    page > listQuery.data.totalPages

  let content: ReactNode

  if (isAuthRequired) {
    content = <SessionsStatus message={t('account.sessions.loading')} />
  } else if (userQuery.isPending) {
    content = <SessionsStatus message={t('account.sessions.loading')} />
  } else if (userQuery.isError) {
    content = (
      <SessionsErrorState
        title={t('account.sessions.accountUnavailable')}
        description={t(
          (userError && getSessionsErrorMessageKey(userError)) ??
            'account.sessions.errors.requestFailed',
        )}
        retryLabel={t('account.sessions.retry')}
        onRetry={() => {
          void userQuery.refetch()
        }}
      />
    )
  } else if (userId === null) {
    content = (
      <SessionsErrorState
        title={t('account.sessions.accountUnavailable')}
        description={t('account.sessions.errors.requestFailed')}
        retryLabel={t('account.sessions.retry')}
        onRetry={() => {
          void userQuery.refetch()
        }}
      />
    )
  } else if (isPaginationOutOfRange && page !== 1) {
    content = <SessionsStatus message={t('account.sessions.loading')} />
  } else if (listQuery.isPending) {
    content = <SessionsStatus message={t('account.sessions.loading')} />
  } else if (listQuery.isError) {
    content = (
      <SessionsErrorState
        title={t('account.sessions.loadErrorTitle')}
        description={t(
          (listError && getSessionsErrorMessageKey(listError)) ??
            'account.sessions.errors.requestFailed',
        )}
        retryLabel={t('account.sessions.retry')}
        onRetry={() => {
          void listQuery.refetch()
        }}
      />
    )
  } else if (isOutOfRange) {
    content = <SessionsStatus message={t('account.sessions.loading')} />
  } else {
    content = (
      <SessionsTable
        userId={userId}
        data={listQuery.data}
        page={page}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onPageChange={onPageChange}
        onSortChange={onSortChange}
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          {t('account.sessions.title')}
        </h1>
        <p className="text-muted-foreground">
          {t('account.sessions.description')}
        </p>
      </div>

      {content}
    </div>
  )
}
