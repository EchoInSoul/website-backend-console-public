import { useCallback, useMemo, useRef, useState } from 'react'
import {
  CircleHelp,
  Eye,
  LogOut,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { Button } from '#/components/ui/button'
import {
  DataTableRowActions,
  DataTableViewOptions,
  TanStackDataTable,
} from '#/components/ui/data-table'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '#/components/ui/dropdown-menu'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useLocale } from '#/integrations/i18n/use-locale'
import {
  useBulkDeleteCurrentUserSessionsMutation,
  useDeleteCurrentUserSessionMutation,
} from '../api/sessions-mutations'
import { formatSessionTimestamp } from '../lib/format-session-timestamp'
import { getSessionsErrorMessageKey } from '../lib/session-errors'
import { SessionDetailSheet } from './session-detail-sheet'
import type {
  TanStackDataTableColumn,
  TanStackDataTableSelectionProps,
  TanStackDataTableSortingProps,
} from '#/components/ui/data-table'
import type {
  SessionsListSortBy,
  SessionsListSortOrder,
} from '../api/sessions-queries'
import type {
  Session,
  SessionDeviceType,
  SessionListResponseData,
} from '#/integrations/api/generated/model'

type SessionsTableProps = {
  readonly userId: string
  readonly data: SessionListResponseData
  readonly page: number
  readonly sortBy: SessionsListSortBy
  readonly sortOrder: SessionsListSortOrder
  readonly onPageChange: (page: number) => void
  readonly onSortChange: (
    sortBy: SessionsListSortBy,
    sortOrder: SessionsListSortOrder,
  ) => void
}

const INITIAL_COLUMN_VISIBILITY = {
  ipAddress: true,
  expiresAt: false,
}

function getSessionId(session: Session) {
  return session.id
}

function canSelectSession() {
  return true
}

function getDeviceIcon(type: SessionDeviceType) {
  switch (type) {
    case 'desktop':
      return <Monitor aria-hidden="true" className="size-4 shrink-0" />
    case 'mobile':
      return <Smartphone aria-hidden="true" className="size-4 shrink-0" />
    case 'tablet':
      return <Tablet aria-hidden="true" className="size-4 shrink-0" />
    default:
      return <CircleHelp aria-hidden="true" className="size-4 shrink-0" />
  }
}

function SessionsBulkActions({
  userId,
  selectedRows,
  clearSelection,
}: {
  readonly userId: string
  readonly selectedRows: readonly Session[]
  readonly clearSelection: () => void
}) {
  const { t } = useTranslation()
  const mutation = useBulkDeleteCurrentUserSessionsMutation(userId)
  const lockRef = useRef(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const revocableSessions = selectedRows.filter((session) => !session.isCurrent)

  async function handleConfirm() {
    if (!revokeOpen || lockRef.current || mutation.isPending) {
      return
    }

    const ids = revocableSessions.map((session) => session.id)

    if (ids.length === 0) {
      setRevokeOpen(false)
      return
    }

    lockRef.current = true

    try {
      const result = await mutation.mutateAsync(ids)
      clearSelection()
      setRevokeOpen(false)
      toast.success(
        t('account.sessions.bulk.success', {
          count: result.data.deletedCount,
        }),
      )
    } catch (error) {
      const apiError = normalizeApiError(error)

      if (apiError.code === 'AUTH_REQUIRED') {
        return
      }

      const messageKey = getSessionsErrorMessageKey(apiError)

      if (messageKey) {
        toast.info(t(messageKey))
      }
    } finally {
      lockRef.current = false
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={revocableSessions.length === 0}
        onClick={() => setRevokeOpen(true)}
      >
        <LogOut className="size-4" />
        {t('account.sessions.bulk.revoke')}
      </Button>

      <ConfirmDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title={t('account.sessions.bulk.revokeTitle')}
        description={t('account.sessions.bulk.revokeDescription', {
          count: revocableSessions.length,
        })}
        confirmText={t('account.sessions.bulk.confirm')}
        cancelText={t('account.sessions.bulk.cancel')}
        destructive
        loading={mutation.isPending}
        disabled={revocableSessions.length === 0}
        onConfirm={handleConfirm}
      />
    </>
  )
}

export function SessionsTable({
  userId,
  data,
  page,
  sortBy,
  sortOrder,
  onPageChange,
  onSortChange,
}: SessionsTableProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const timeZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    [],
  )
  const deleteMutation = useDeleteCurrentUserSessionMutation(userId)
  const revokeLockRef = useRef(false)
  const [revokeTarget, setRevokeTarget] = useState<Session | null>(null)
  const [detailTarget, setDetailTarget] = useState<Session | null>(null)
  const handleSortChange = useCallback(
    (columnId: string, nextOrder: SessionsListSortOrder) => {
      if (columnId !== 'lastActivityAt' && columnId !== 'createdAt') {
        return
      }

      if (sortBy === columnId && sortOrder === nextOrder) {
        return
      }

      onSortChange(columnId, nextOrder)
    },
    [onSortChange, sortBy, sortOrder],
  )
  const handleResetSorting = useCallback(() => {
    if (sortBy === 'createdAt' && sortOrder === 'desc') {
      if (page !== 1) {
        onPageChange(1)
      }
      return
    }

    onSortChange('createdAt', 'desc')
  }, [onPageChange, onSortChange, page, sortBy, sortOrder])
  const sorting = useMemo<TanStackDataTableSortingProps>(
    () => ({
      sortBy,
      sortOrder,
      onSortChange: handleSortChange,
      onResetSorting: handleResetSorting,
    }),
    [handleResetSorting, handleSortChange, sortBy, sortOrder],
  )
  const columns = useMemo<TanStackDataTableColumn<Session>[]>(
    () => [
      {
        id: 'device',
        header: t('account.sessions.columns.device'),
        label: t('account.sessions.columns.device'),
        enableHiding: false,
        cell: (session) => (
          <div className="flex min-w-0 items-center gap-2">
            {getDeviceIcon(session.deviceType)}
            <div className="flex min-w-0 items-center gap-1.5">
              <div
                className="max-w-44 truncate font-medium"
                title={session.device}
              >
                {session.device}
              </div>
              {session.isCurrent ? (
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {' · '}
                  {t('account.sessions.currentDevice')}
                </span>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        id: 'os',
        header: t('account.sessions.columns.os'),
        label: t('account.sessions.columns.os'),
        enableHiding: false,
        cell: (session) => session.os,
      },
      {
        id: 'ipAddress',
        header: t('account.sessions.columns.ipAddress'),
        label: t('account.sessions.columns.ipAddress'),
        enableHiding: true,
        cell: (session) => (
          <div className="max-w-44 truncate" title={session.ipAddress ?? ''}>
            {session.ipAddress ?? '—'}
          </div>
        ),
      },
      {
        id: 'lastActivityAt',
        header: t('account.sessions.columns.lastActivity'),
        label: t('account.sessions.columns.lastActivity'),
        enableHiding: false,
        sortable: true,
        cellClassName: 'whitespace-nowrap',
        cell: (session) =>
          formatSessionTimestamp(session.lastActivityAt, locale, timeZone),
      },
      {
        id: 'createdAt',
        header: t('account.sessions.columns.createdAt'),
        label: t('account.sessions.columns.createdAt'),
        enableHiding: false,
        sortable: true,
        cellClassName: 'whitespace-nowrap',
        cell: (session) =>
          formatSessionTimestamp(session.createdAt, locale, timeZone),
      },
      {
        id: 'expiresAt',
        header: t('account.sessions.columns.expiresAt'),
        label: t('account.sessions.columns.expiresAt'),
        enableHiding: true,
        cellClassName: 'whitespace-nowrap',
        cell: (session) =>
          formatSessionTimestamp(session.expiresAt, locale, timeZone),
      },
      {
        id: 'actions',
        header: (
          <span className="sr-only">
            {t('account.sessions.actions.column')}
          </span>
        ),
        label: t('account.sessions.actions.column'),
        enableHiding: false,
        headClassName: 'w-10',
        cellClassName: 'w-10',
        cell: (session) => (
          <DataTableRowActions
            label={t('account.sessions.actions.openMenu', {
              device: session.device,
            })}
          >
            <DropdownMenuItem onSelect={() => setDetailTarget(session)}>
              <Eye className="size-4" />
              {t('account.sessions.actions.viewDetails')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {session.isCurrent ? (
              <DropdownMenuItem disabled>
                <LogOut className="size-4" />
                {t('account.sessions.actions.exitCurrentDevice')}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => setRevokeTarget(session)}
              >
                <LogOut className="size-4" />
                {t('account.sessions.actions.revoke')}
              </DropdownMenuItem>
            )}
          </DataTableRowActions>
        ),
      },
    ],
    [locale, setDetailTarget, setRevokeTarget, t, timeZone],
  )
  const selection = useMemo<TanStackDataTableSelectionProps<Session>>(
    () => ({
      enabled: true,
      canSelectRow: canSelectSession,
      resetKey: `${page}:${sortBy}:${sortOrder}`,
      entityName: t('account.sessions.bulk.entityName'),
      selectAllLabel: t('account.sessions.selectAll'),
      selectRowLabel: (session) =>
        t('account.sessions.selectRow', { device: session.device }),
      renderBulkActions: ({ selectedRows, clearSelection }) => (
        <SessionsBulkActions
          userId={userId}
          selectedRows={selectedRows}
          clearSelection={clearSelection}
        />
      ),
    }),
    [page, sortBy, sortOrder, t, userId],
  )

  async function handleConfirm() {
    if (!revokeTarget || revokeLockRef.current || deleteMutation.isPending) {
      return
    }

    revokeLockRef.current = true

    try {
      await deleteMutation.mutateAsync(revokeTarget.id)
      setRevokeTarget(null)
      toast.success(t('account.sessions.revoke.success'))
    } catch (error) {
      const apiError = normalizeApiError(error)

      if (apiError.code === 'AUTH_REQUIRED') {
        return
      }

      if (apiError.code === 'SESSION_NOT_FOUND') {
        toast.info(t('account.sessions.revoke.notFound'))
        setRevokeTarget(null)
        return
      }

      const messageKey = getSessionsErrorMessageKey(apiError)

      if (messageKey) {
        toast.info(t(messageKey))
      }
    } finally {
      revokeLockRef.current = false
    }
  }

  return (
    <>
      <TanStackDataTable
        data={data.items}
        columns={columns}
        getRowId={getSessionId}
        emptyText={t('account.sessions.empty')}
        pagination={{
          page: data.page,
          pageSize: data.pageSize,
          pageCount: data.totalPages,
          total: data.total,
          onPageChange,
          renderSummary: ({ page: currentPage, totalPages, total }) =>
            t('account.sessions.paginationSummary', {
              page: currentPage,
              totalPages,
              total,
            }),
        }}
        sorting={sorting}
        selection={selection}
        columnVisibility={{ initial: INITIAL_COLUMN_VISIBILITY }}
        tableClassName="min-w-[900px]"
        renderColumnOptions={({
          columns: columnOptions,
          onColumnVisibilityChange,
        }) => (
          <DataTableViewOptions
            columns={columnOptions}
            onColumnVisibilityChange={onColumnVisibilityChange}
          />
        )}
      />

      <SessionDetailSheet
        session={detailTarget}
        open={detailTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDetailTarget(null)
          }
        }}
      />

      <ConfirmDialog
        open={revokeTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setRevokeTarget(null)
          }
        }}
        title={t('account.sessions.revoke.title')}
        description={
          revokeTarget
            ? t('account.sessions.revoke.description', {
                device: revokeTarget.device,
              })
            : ''
        }
        confirmText={t('account.sessions.revoke.confirm')}
        cancelText={t('account.sessions.revoke.cancel')}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={handleConfirm}
      />
    </>
  )
}
