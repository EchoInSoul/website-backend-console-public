import { useRef, useState } from 'react'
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
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableColumnHeader,
  DataTableHead,
  DataTableHeader,
  DataTableHeaderRow,
  DataTablePagination,
  DataTableRow,
  DataTableRowActions,
  DataTableViewOptions,
} from '#/components/ui/data-table'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '#/components/ui/dropdown-menu'
import {
  TableToolbar,
  TableToolbarActions,
} from '#/components/ui/table-toolbar'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useLocale } from '#/integrations/i18n/use-locale'
import { useDeleteCurrentUserSessionMutation } from '../api/sessions-mutations'
import { formatSessionTimestamp } from '../lib/format-session-timestamp'
import { getSessionsErrorMessageKey } from '../lib/session-errors'
import { SessionDetailSheet } from './session-detail-sheet'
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
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const deleteMutation = useDeleteCurrentUserSessionMutation(userId)
  const revokeLockRef = useRef(false)
  const [columnVisibility, setColumnVisibility] = useState({
    ipAddress: true,
    expiresAt: false,
  })
  const [revokeTarget, setRevokeTarget] = useState<Session | null>(null)
  const [detailTarget, setDetailTarget] = useState<Session | null>(null)

  const visibleColumnOptions = [
    {
      id: 'device',
      label: t('account.sessions.columns.device'),
      visible: true,
      canHide: false,
    },
    {
      id: 'os',
      label: t('account.sessions.columns.os'),
      visible: true,
      canHide: false,
    },
    {
      id: 'ipAddress',
      label: t('account.sessions.columns.ipAddress'),
      visible: columnVisibility.ipAddress,
      canHide: true,
    },
    {
      id: 'lastActivityAt',
      label: t('account.sessions.columns.lastActivity'),
      visible: true,
      canHide: false,
    },
    {
      id: 'createdAt',
      label: t('account.sessions.columns.createdAt'),
      visible: true,
      canHide: false,
    },
    {
      id: 'expiresAt',
      label: t('account.sessions.columns.expiresAt'),
      visible: columnVisibility.expiresAt,
      canHide: true,
    },
  ]

  const hasSessions = data.total > 0 && data.items.length > 0
  const emptyColSpan =
    5 + Number(columnVisibility.ipAddress) + Number(columnVisibility.expiresAt)

  function handleSort(
    column: SessionsListSortBy,
    direction: SessionsListSortOrder,
  ) {
    if (sortBy === column && sortOrder === direction) {
      return
    }

    onSortChange(column, direction)
  }

  function handleResetSorting() {
    if (sortBy === 'createdAt' && sortOrder === 'desc') {
      if (page !== 1) {
        onPageChange(1)
      }
      return
    }

    onSortChange('createdAt', 'desc')
  }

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
    <div className="flex flex-col gap-4">
      <TableToolbar>
        <TableToolbarActions className="ms-auto">
          <DataTableViewOptions
            columns={visibleColumnOptions}
            onColumnVisibilityChange={(columnId, visible) =>
              setColumnVisibility((previous) => ({
                ...previous,
                [columnId]: visible,
              }))
            }
          />
        </TableToolbarActions>
      </TableToolbar>

      <DataTable tableClassName="min-w-[900px]">
        <DataTableHeader>
          <DataTableHeaderRow>
            <DataTableHead>
              {t('account.sessions.columns.device')}
            </DataTableHead>
            <DataTableHead>{t('account.sessions.columns.os')}</DataTableHead>
            {columnVisibility.ipAddress ? (
              <DataTableHead>
                {t('account.sessions.columns.ipAddress')}
              </DataTableHead>
            ) : null}
            <DataTableHead
              sortDirection={sortBy === 'lastActivityAt' ? sortOrder : false}
            >
              <DataTableColumnHeader
                title={t('account.sessions.columns.lastActivity')}
                sortDirection={sortBy === 'lastActivityAt' ? sortOrder : false}
                onSort={(direction) => handleSort('lastActivityAt', direction)}
                onResetSorting={handleResetSorting}
              />
            </DataTableHead>
            <DataTableHead
              sortDirection={sortBy === 'createdAt' ? sortOrder : false}
            >
              <DataTableColumnHeader
                title={t('account.sessions.columns.createdAt')}
                sortDirection={sortBy === 'createdAt' ? sortOrder : false}
                onSort={(direction) => handleSort('createdAt', direction)}
                onResetSorting={handleResetSorting}
              />
            </DataTableHead>
            {columnVisibility.expiresAt ? (
              <DataTableHead>
                {t('account.sessions.columns.expiresAt')}
              </DataTableHead>
            ) : null}
            <DataTableHead className="w-10">
              <span className="sr-only">
                {t('account.sessions.actions.column')}
              </span>
            </DataTableHead>
          </DataTableHeaderRow>
        </DataTableHeader>
        <DataTableBody>
          {data.items.length === 0 ? (
            <DataTableRow>
              <DataTableCell
                colSpan={emptyColSpan}
                className="h-24 text-center text-muted-foreground"
              >
                {t('account.sessions.empty')}
              </DataTableCell>
            </DataTableRow>
          ) : (
            data.items.map((session) => (
              <DataTableRow key={session.id}>
                <DataTableCell>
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
                </DataTableCell>
                <DataTableCell>{session.os}</DataTableCell>
                {columnVisibility.ipAddress ? (
                  <DataTableCell>
                    <div
                      className="max-w-44 truncate"
                      title={session.ipAddress ?? ''}
                    >
                      {session.ipAddress ?? '—'}
                    </div>
                  </DataTableCell>
                ) : null}
                <DataTableCell className="whitespace-nowrap">
                  {formatSessionTimestamp(
                    session.lastActivityAt,
                    locale,
                    timeZone,
                  )}
                </DataTableCell>
                <DataTableCell className="whitespace-nowrap">
                  {formatSessionTimestamp(session.createdAt, locale, timeZone)}
                </DataTableCell>
                {columnVisibility.expiresAt ? (
                  <DataTableCell className="whitespace-nowrap">
                    {formatSessionTimestamp(
                      session.expiresAt,
                      locale,
                      timeZone,
                    )}
                  </DataTableCell>
                ) : null}
                <DataTableCell className="w-10">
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
                </DataTableCell>
              </DataTableRow>
            ))
          )}
        </DataTableBody>
      </DataTable>

      {hasSessions ? (
        <DataTablePagination
          className="mt-auto"
          currentPage={data.page}
          totalPages={data.totalPages}
          onPageChange={onPageChange}
          summary={t('account.sessions.paginationSummary', {
            page: data.page,
            totalPages: data.totalPages,
            total: data.total,
          })}
        />
      ) : null}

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
    </div>
  )
}
