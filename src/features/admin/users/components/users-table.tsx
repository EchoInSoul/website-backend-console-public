import { useState } from 'react'
import {
  Ban,
  Check,
  ChevronDown,
  CircleOff,
  Eye,
  KeyRound,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  DataTable,
  DataTableBody,
  DataTableBulkActions,
  DataTableCell,
  DataTableHeader,
  DataTableHeaderRow,
  DataTableHead,
  DataTablePagination,
  DataTableRow,
  DataTableRowActions,
  DataTableViewOptions,
} from '#/components/ui/data-table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import {
  TableToolbar,
  TableToolbarActions,
} from '#/components/ui/table-toolbar'
import { useLocale } from '#/integrations/i18n/use-locale'
import { formatUserTimestamp } from '../lib/format-user-timestamp'
import {
  getRoleLabelKey,
  getStatusLabelKey,
  getUserDisplayName,
} from '../lib/user-display'
import { UserAvatar } from './user-avatar'
import { UserBulkDeleteDialog } from './user-bulk-delete-dialog'
import { UserBulkStatusDialog } from './user-bulk-status-dialog'
import type {
  User,
  UserListResponseData,
  UserStatus,
} from '#/integrations/api/generated/model'

type UsersTableProps = {
  readonly data: UserListResponseData
  readonly selectionKey: string
  readonly onViewUser: (user: User) => void
  readonly onEditUser: (user: User) => void
  readonly onResetPassword: (user: User) => void
  readonly onChangeStatus: (user: User, status: UserStatus) => void
  readonly onDeleteUser: (user: User) => void
  readonly onPageChange: (page: number) => void
}

const STATUS_ACTIONS: readonly {
  readonly status: UserStatus
  readonly labelKey: string
  readonly icon: typeof Check
}[] = [
  {
    status: 'active',
    labelKey: 'admin.users.actions.setStatusActive',
    icon: Check,
  },
  {
    status: 'banned',
    labelKey: 'admin.users.actions.setStatusBanned',
    icon: Ban,
  },
  {
    status: 'disabled',
    labelKey: 'admin.users.actions.setStatusDisabled',
    icon: CircleOff,
  },
]

export function UsersTable({
  data,
  selectionKey,
  onViewUser,
  onEditUser,
  onResetPassword,
  onChangeStatus,
  onDeleteUser,
  onPageChange,
}: UsersTableProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const [columnVisibility, setColumnVisibility] = useState({
    updatedAt: false,
  })
  const [selection, setSelection] = useState<{
    key: string
    ids: Set<string>
  }>(() => ({ key: selectionKey, ids: new Set() }))
  const [bulkStatusTarget, setBulkStatusTarget] = useState<{
    readonly status: UserStatus
    readonly ids: readonly string[]
  } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    readonly ids: readonly string[]
  } | null>(null)
  const selectedIds =
    selection.key === selectionKey ? selection.ids : new Set<string>()
  const selectableUsers = data.items.filter((user) => user.role === 'user')
  const selectedUsers = selectableUsers.filter((user) =>
    selectedIds.has(user.id),
  )
  const allSelected =
    selectableUsers.length > 0 &&
    selectedUsers.length === selectableUsers.length
  const someSelected = selectedUsers.length > 0 && !allSelected
  const visibleColumnOptions = [
    {
      id: 'updatedAt',
      label: t('admin.users.columns.updatedAt'),
      visible: columnVisibility.updatedAt,
      canHide: true,
    },
  ]
  const emptyColSpan = 7 + Number(columnVisibility.updatedAt)
  const hasUsers = data.total > 0 && data.items.length > 0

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
        selectableUsers.forEach((user) => ids.add(user.id))
      } else {
        ids.clear()
      }
    })
  }

  function handleToggleRow(userId: string, checked: boolean) {
    updateSelection((ids) => {
      if (checked) {
        ids.add(userId)
      } else {
        ids.delete(userId)
      }
    })
  }

  function clearSelection() {
    setSelection({ key: selectionKey, ids: new Set() })
  }

  function openBulkStatus(status: UserStatus) {
    const ids = selectedUsers.map((user) => user.id)

    if (ids.length > 0) {
      setBulkStatusTarget({ status, ids })
    }
  }

  function openBulkDelete() {
    const ids = selectedUsers.map((user) => user.id)

    if (ids.length > 0) {
      setBulkDeleteTarget({ ids })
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

      <DataTable tableClassName="min-w-[960px]">
        <DataTableHeader>
          <DataTableHeaderRow>
            <DataTableHead className="w-10">
              <Checkbox
                checked={
                  allSelected ? true : someSelected ? 'indeterminate' : false
                }
                onCheckedChange={(checked) => handleToggleAll(checked === true)}
                aria-label={t('admin.users.selectAll')}
                disabled={selectableUsers.length === 0}
              />
            </DataTableHead>
            <DataTableHead>{t('admin.users.columns.user')}</DataTableHead>
            <DataTableHead>{t('admin.users.columns.email')}</DataTableHead>
            <DataTableHead>{t('admin.users.columns.role')}</DataTableHead>
            <DataTableHead>{t('admin.users.columns.status')}</DataTableHead>
            <DataTableHead>{t('admin.users.columns.createdAt')}</DataTableHead>
            {columnVisibility.updatedAt ? (
              <DataTableHead>
                {t('admin.users.columns.updatedAt')}
              </DataTableHead>
            ) : null}
            <DataTableHead className="w-10">
              <span className="sr-only">
                {t('admin.users.columns.actions')}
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
                {t('admin.users.empty')}
              </DataTableCell>
            </DataTableRow>
          ) : (
            data.items.map((user) => {
              const displayName = getUserDisplayName(user)
              const isSelectable = user.role === 'user'

              return (
                <DataTableRow key={user.id}>
                  <DataTableCell className="w-10">
                    <Checkbox
                      checked={isSelectable ? selectedIds.has(user.id) : false}
                      onCheckedChange={(checked) =>
                        handleToggleRow(user.id, checked === true)
                      }
                      aria-label={t('admin.users.selectRow', {
                        name: displayName,
                      })}
                      disabled={!isSelectable}
                    />
                  </DataTableCell>
                  <DataTableCell>
                    <div className="flex min-w-0 items-center gap-2">
                      <UserAvatar
                        avatar={user.avatar}
                        className="size-8"
                        iconClassName="size-4"
                      />
                      <div className="min-w-0">
                        <div
                          className="max-w-44 truncate font-medium"
                          title={displayName}
                        >
                          {displayName}
                        </div>
                        <div className="max-w-44 truncate text-xs text-muted-foreground">
                          @{user.username}
                        </div>
                      </div>
                    </div>
                  </DataTableCell>
                  <DataTableCell>
                    <div className="max-w-56 truncate" title={user.email}>
                      {user.email}
                    </div>
                  </DataTableCell>
                  <DataTableCell>{t(getRoleLabelKey(user.role))}</DataTableCell>
                  <DataTableCell>
                    {t(getStatusLabelKey(user.status))}
                  </DataTableCell>
                  <DataTableCell className="whitespace-nowrap">
                    {formatUserTimestamp(user.createdAt, locale, timeZone)}
                  </DataTableCell>
                  {columnVisibility.updatedAt ? (
                    <DataTableCell className="whitespace-nowrap">
                      {formatUserTimestamp(user.updatedAt, locale, timeZone)}
                    </DataTableCell>
                  ) : null}
                  <DataTableCell className="w-10">
                    <DataTableRowActions
                      label={t('admin.users.actions.openMenu', {
                        name: displayName,
                      })}
                    >
                      <DropdownMenuItem onSelect={() => onViewUser(user)}>
                        <Eye className="size-4" />
                        {t('admin.users.actions.view')}
                      </DropdownMenuItem>
                      {user.role === 'user' ? (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => onEditUser(user)}>
                            <Pencil className="size-4" />
                            {t('admin.users.actions.edit')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => onResetPassword(user)}
                          >
                            <KeyRound className="size-4" />
                            {t('admin.users.actions.resetPassword')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuLabel>
                            {t('admin.users.actions.statusMenuLabel')}
                          </DropdownMenuLabel>
                          {STATUS_ACTIONS.map((action) => {
                            const StatusIcon = action.icon

                            return (
                              <DropdownMenuItem
                                key={action.status}
                                disabled={user.status === action.status}
                                onSelect={() =>
                                  onChangeStatus(user, action.status)
                                }
                              >
                                <StatusIcon className="size-4" />
                                {t(action.labelKey)}
                              </DropdownMenuItem>
                            )
                          })}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => onDeleteUser(user)}
                          >
                            <Trash2 className="size-4" />
                            {t('admin.users.actions.delete')}
                          </DropdownMenuItem>
                        </>
                      ) : null}
                    </DataTableRowActions>
                  </DataTableCell>
                </DataTableRow>
              )
            })
          )}
        </DataTableBody>
      </DataTable>

      {hasUsers ? (
        <DataTablePagination
          className="mt-auto"
          currentPage={data.page}
          totalPages={data.totalPages}
          onPageChange={onPageChange}
          summary={t('admin.users.paginationSummary', {
            page: data.page,
            totalPages: data.totalPages,
            total: data.total,
          })}
        />
      ) : null}

      <DataTableBulkActions
        selectedCount={selectedUsers.length}
        onClearSelection={clearSelection}
        entityName={t('admin.users.bulk.entityName')}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              <RefreshCw className="size-4" />
              {t('admin.users.bulk.status')}
              <ChevronDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {STATUS_ACTIONS.map((action) => {
              const StatusIcon = action.icon

              return (
                <DropdownMenuItem
                  key={action.status}
                  onSelect={() => openBulkStatus(action.status)}
                >
                  <StatusIcon className="size-4" />
                  {t(action.labelKey)}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={openBulkDelete}
        >
          <Trash2 className="size-4" />
          {t('admin.users.bulk.delete')}
        </Button>
      </DataTableBulkActions>

      <UserBulkStatusDialog
        open={bulkStatusTarget !== null}
        ids={bulkStatusTarget?.ids ?? []}
        status={bulkStatusTarget?.status ?? 'active'}
        onOpenChange={(open) => {
          if (!open) {
            setBulkStatusTarget(null)
          }
        }}
        onCompleted={clearSelection}
      />

      <UserBulkDeleteDialog
        open={bulkDeleteTarget !== null}
        ids={bulkDeleteTarget?.ids ?? []}
        onOpenChange={(open) => {
          if (!open) {
            setBulkDeleteTarget(null)
          }
        }}
        onCompleted={clearSelection}
      />
    </div>
  )
}
