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
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  DataTable,
  DataTableBody,
  DataTableBulkActions,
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
import {
  useBulkDeleteCurrentUserSessionsMutation,
  useDeleteCurrentUserSessionMutation,
} from '../api/sessions-mutations'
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
  const bulkDeleteMutation = useBulkDeleteCurrentUserSessionsMutation(userId)
  const revokeLockRef = useRef(false)
  const bulkRevokeLockRef = useRef(false)
  const [columnVisibility, setColumnVisibility] = useState({
    ipAddress: true,
    expiresAt: false,
  })
  const [revokeTarget, setRevokeTarget] = useState<Session | null>(null)
  const [detailTarget, setDetailTarget] = useState<Session | null>(null)
  const [bulkRevokeOpen, setBulkRevokeOpen] = useState(false)
  const selectionKey = `${page}:${sortBy}:${sortOrder}`
  const [selection, setSelection] = useState<{
    key: string
    ids: Set<string>
  }>(() => ({ key: selectionKey, ids: new Set() }))
  const selectedIds =
    selection.key === selectionKey ? selection.ids : new Set<string>()
  const selectedSessions = data.items.filter((session) =>
    selectedIds.has(session.id),
  )
  const allSelected =
    data.items.length > 0 && selectedSessions.length === data.items.length
  const someSelected = selectedSessions.length > 0 && !allSelected
  const revocableSessions = selectedSessions.filter(
    (session) => !session.isCurrent,
  )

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
    6 + Number(columnVisibility.ipAddress) + Number(columnVisibility.expiresAt)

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

  function updateSelection(updater: (ids: Set<string>) => void) {
    setSelection((previous) => {
      const next = new Set(previous.key === selectionKey ? previous.ids : [])
      updater(next)
      return { key: selectionKey, ids: next }
    })
  }

  function handleToggleAll(checked: boolean) {
    updateSelection((ids) => {
      if (checked) {
        data.items.forEach((session) => ids.add(session.id))
      } else {
        ids.clear()
      }
    })
  }

  function handleToggleRow(sessionId: string, checked: boolean) {
    updateSelection((ids) => {
      if (checked) {
        ids.add(sessionId)
      } else {
        ids.delete(sessionId)
      }
    })
  }

  function clearSelection() {
    setSelection({ key: selectionKey, ids: new Set() })
  }

  async function handleConfirmBulkRevoke() {
    if (
      !bulkRevokeOpen ||
      bulkRevokeLockRef.current ||
      bulkDeleteMutation.isPending
    ) {
      return
    }

    const ids = revocableSessions.map((session) => session.id)

    if (ids.length === 0) {
      setBulkRevokeOpen(false)
      return
    }

    bulkRevokeLockRef.current = true

    try {
      const result = await bulkDeleteMutation.mutateAsync(ids)
      clearSelection()
      setBulkRevokeOpen(false)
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
      bulkRevokeLockRef.current = false
    }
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
            <DataTableHead className="w-10">
              <Checkbox
                checked={
                  allSelected ? true : someSelected ? 'indeterminate' : false
                }
                onCheckedChange={(checked) => handleToggleAll(checked === true)}
                aria-label={t('account.sessions.selectAll')}
                disabled={data.items.length === 0}
              />
            </DataTableHead>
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
                <DataTableCell className="w-10">
                  <Checkbox
                    checked={selectedIds.has(session.id)}
                    onCheckedChange={(checked) =>
                      handleToggleRow(session.id, checked === true)
                    }
                    aria-label={t('account.sessions.selectRow', {
                      device: session.device,
                    })}
                  />
                </DataTableCell>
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

      <DataTableBulkActions
        selectedCount={selectedSessions.length}
        onClearSelection={clearSelection}
        entityName={t('account.sessions.bulk.entityName')}
      >
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={revocableSessions.length === 0}
          onClick={() => setBulkRevokeOpen(true)}
        >
          <LogOut className="size-4" />
          {t('account.sessions.bulk.revoke')}
        </Button>
      </DataTableBulkActions>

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

      <ConfirmDialog
        open={bulkRevokeOpen}
        onOpenChange={setBulkRevokeOpen}
        title={t('account.sessions.bulk.revokeTitle')}
        description={t('account.sessions.bulk.revokeDescription', {
          count: revocableSessions.length,
        })}
        confirmText={t('account.sessions.bulk.confirm')}
        cancelText={t('account.sessions.bulk.cancel')}
        destructive
        loading={bulkDeleteMutation.isPending}
        disabled={revocableSessions.length === 0}
        onConfirm={handleConfirmBulkRevoke}
      />
    </div>
  )
}
