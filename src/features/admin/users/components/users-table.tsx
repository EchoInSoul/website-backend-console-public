import { useMemo, useState } from 'react'
import {
  Ban,
  Check,
  ChevronDown,
  CircleOff,
  Eye,
  KeyRound,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import {
  DataTableRowActions,
  DataTableViewOptions,
  TanStackDataTable,
} from '#/components/ui/data-table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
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
  TanStackDataTableBulkActionsArgs,
  TanStackDataTableColumn,
  TanStackDataTableSelectionProps,
} from '#/components/ui/data-table'
import type {
  User,
  UserListResponseData,
  UserStatus,
} from '#/integrations/api/generated/model'

type UsersTableProps = {
  readonly data: UserListResponseData
  readonly selectionKey: string
  readonly currentUserId?: string
  readonly onViewUser: (user: User) => void
  readonly onEditUser: (user: User) => void
  readonly onEditRole: (user: User) => void
  readonly onEditStatus: (user: User) => void
  readonly onResetPassword: (user: User) => void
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

const INITIAL_COLUMN_VISIBILITY = { updatedAt: false }

function isSelectableUser(user: User) {
  return user.role === 'user'
}

function getUserId(user: User) {
  return user.id
}

function UsersBulkActions({
  selectedRows,
  clearSelection,
}: TanStackDataTableBulkActionsArgs<User>) {
  const { t } = useTranslation()
  const [bulkStatusTarget, setBulkStatusTarget] = useState<{
    readonly status: UserStatus
    readonly ids: readonly string[]
  } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    readonly ids: readonly string[]
  } | null>(null)
  const ids = selectedRows.map((user) => user.id)

  function openBulkStatus(status: UserStatus) {
    if (ids.length > 0) {
      setBulkStatusTarget({ status, ids })
    }
  }

  function openBulkDelete() {
    if (ids.length > 0) {
      setBulkDeleteTarget({ ids })
    }
  }

  return (
    <>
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
    </>
  )
}

export function UsersTable({
  data,
  selectionKey,
  currentUserId,
  onViewUser,
  onEditUser,
  onEditRole,
  onEditStatus,
  onResetPassword,
  onDeleteUser,
  onPageChange,
}: UsersTableProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const timeZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    [],
  )
  const columns = useMemo<TanStackDataTableColumn<User>[]>(
    () => [
      {
        id: 'user',
        header: t('admin.users.columns.user'),
        label: t('admin.users.columns.user'),
        enableHiding: false,
        cell: (user) => {
          const displayName = getUserDisplayName(user)

          return (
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
          )
        },
      },
      {
        id: 'email',
        header: t('admin.users.columns.email'),
        label: t('admin.users.columns.email'),
        enableHiding: false,
        cell: (user) => (
          <div className="max-w-56 truncate" title={user.email}>
            {user.email}
          </div>
        ),
      },
      {
        id: 'role',
        header: t('admin.users.columns.role'),
        label: t('admin.users.columns.role'),
        enableHiding: false,
        cell: (user) => t(getRoleLabelKey(user.role)),
      },
      {
        id: 'status',
        header: t('admin.users.columns.status'),
        label: t('admin.users.columns.status'),
        enableHiding: false,
        cell: (user) => t(getStatusLabelKey(user.status)),
      },
      {
        id: 'createdAt',
        header: t('admin.users.columns.createdAt'),
        label: t('admin.users.columns.createdAt'),
        enableHiding: false,
        cellClassName: 'whitespace-nowrap',
        cell: (user) => formatUserTimestamp(user.createdAt, locale, timeZone),
      },
      {
        id: 'updatedAt',
        header: t('admin.users.columns.updatedAt'),
        label: t('admin.users.columns.updatedAt'),
        enableHiding: true,
        cellClassName: 'whitespace-nowrap',
        cell: (user) => formatUserTimestamp(user.updatedAt, locale, timeZone),
      },
      {
        id: 'actions',
        header: (
          <span className="sr-only">{t('admin.users.columns.actions')}</span>
        ),
        label: t('admin.users.columns.actions'),
        enableHiding: false,
        headClassName: 'w-10',
        cellClassName: 'w-10',
        cell: (user) => {
          const displayName = getUserDisplayName(user)
          const isCurrentUser = user.id === currentUserId

          return (
            <DataTableRowActions
              label={t('admin.users.actions.openMenu', {
                name: displayName,
              })}
            >
              <DropdownMenuItem onSelect={() => onViewUser(user)}>
                <Eye className="size-4" />
                {t('admin.users.actions.view')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isCurrentUser}
                onSelect={() => onEditRole(user)}
              >
                <ShieldCheck className="size-4" />
                {t('admin.users.actions.changeRole')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isCurrentUser || user.role === 'admin'}
                onSelect={() => onEditUser(user)}
              >
                <Pencil className="size-4" />
                {t('admin.users.actions.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isCurrentUser}
                onSelect={() => onResetPassword(user)}
              >
                <KeyRound className="size-4" />
                {t('admin.users.actions.resetPassword')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isCurrentUser}
                onSelect={() => onEditStatus(user)}
              >
                <RefreshCw className="size-4" />
                {t('admin.users.actions.changeStatus')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={isCurrentUser}
                onSelect={() => onDeleteUser(user)}
              >
                <Trash2 className="size-4" />
                {t('admin.users.actions.delete')}
              </DropdownMenuItem>
            </DataTableRowActions>
          )
        },
      },
    ],
    [
      currentUserId,
      locale,
      onDeleteUser,
      onEditRole,
      onEditStatus,
      onEditUser,
      onResetPassword,
      onViewUser,
      t,
      timeZone,
    ],
  )
  const selection = useMemo<TanStackDataTableSelectionProps<User>>(
    () => ({
      enabled: true,
      canSelectRow: isSelectableUser,
      resetKey: selectionKey,
      entityName: t('admin.users.bulk.entityName'),
      selectAllLabel: t('admin.users.selectAll'),
      selectRowLabel: (user) =>
        t('admin.users.selectRow', { name: getUserDisplayName(user) }),
      renderBulkActions: ({ selectedRows, clearSelection }) => (
        <UsersBulkActions
          selectedRows={selectedRows}
          clearSelection={clearSelection}
        />
      ),
    }),
    [selectionKey, t],
  )

  return (
    <TanStackDataTable
      data={data.items}
      columns={columns}
      getRowId={getUserId}
      emptyText={t('admin.users.empty')}
      selection={selection}
      columnVisibility={{ initial: INITIAL_COLUMN_VISIBILITY }}
      tableClassName="min-w-[960px]"
      pagination={{
        page: data.page,
        pageSize: data.pageSize,
        pageCount: data.totalPages,
        total: data.total,
        onPageChange,
        renderSummary: ({ page, totalPages, total }) =>
          t('admin.users.paginationSummary', { page, totalPages, total }),
      }}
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
  )
}
