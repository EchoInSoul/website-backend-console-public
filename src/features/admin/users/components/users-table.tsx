import { useState } from 'react'
import { Ban, Check, CircleOff, Eye, KeyRound, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DataTable,
  DataTableBody,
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
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
import type {
  User,
  UserListResponseData,
  UserStatus,
} from '#/integrations/api/generated/model'

type UsersTableProps = {
  readonly data: UserListResponseData
  readonly onViewUser: (user: User) => void
  readonly onEditUser: (user: User) => void
  readonly onResetPassword: (user: User) => void
  readonly onChangeStatus: (user: User, status: UserStatus) => void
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
  onViewUser,
  onEditUser,
  onResetPassword,
  onChangeStatus,
  onPageChange,
}: UsersTableProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const [columnVisibility, setColumnVisibility] = useState({
    updatedAt: false,
  })
  const visibleColumnOptions = [
    {
      id: 'updatedAt',
      label: t('admin.users.columns.updatedAt'),
      visible: columnVisibility.updatedAt,
      canHide: true,
    },
  ]
  const emptyColSpan = 6 + Number(columnVisibility.updatedAt)
  const hasUsers = data.total > 0 && data.items.length > 0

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

              return (
                <DataTableRow key={user.id}>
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
    </div>
  )
}
