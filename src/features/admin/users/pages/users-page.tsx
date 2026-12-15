import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  TableFilters,
  TableSearch,
  TableToolbar,
  TableToolbarActions,
  TableToolbarGroup,
} from '#/components/ui/table-toolbar'
import { currentUserQueryOptions } from '#/features/auth'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useAdminUsersList } from '../api/users-queries'
import { UserCreateDialog } from '../components/user-create-dialog'
import { UserDeleteDialog } from '../components/user-delete-dialog'
import { UserDetailSheet } from '../components/user-detail-sheet'
import { UserEditDialog } from '../components/user-edit-dialog'
import { UserPasswordDialog } from '../components/user-password-dialog'
import { UserRoleDialog } from '../components/user-role-dialog'
import { UserStatusDialog } from '../components/user-status-dialog'
import { UsersTable } from '../components/users-table'
import {
  getStatusLabelKey,
  USER_LIST_STATUS_OPTIONS,
} from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import type { UsersListSearch, UsersListStatus } from '../api/users-queries'
import type { User } from '#/integrations/api/generated/model'
import type { ChangeEvent, ReactNode } from 'react'

const SEARCH_DEBOUNCE_MS = 300

export type UsersPageProps = {
  readonly page: number
  readonly search?: string
  readonly status?: UsersListStatus
  readonly onPageChange: (page: number) => void
  readonly onSearchChange: (search: string | undefined) => void
  readonly onStatusChange: (status: UsersListStatus | undefined) => void
}

function UsersStatus({ message }: { readonly message: string }) {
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

function UsersErrorState({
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

function UsersToolbar({
  search,
  status,
  onSearchChange,
  onStatusChange,
  onCreate,
}: {
  readonly search: string | undefined
  readonly status: UsersListStatus | undefined
  readonly onSearchChange: (search: string | undefined) => void
  readonly onStatusChange: (status: UsersListStatus | undefined) => void
  readonly onCreate: () => void
}) {
  const { t } = useTranslation()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const lastPropSearchRef = useRef(search)
  const lastRequestedSearchRef = useRef(search)
  const searchTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    if (search === lastPropSearchRef.current) {
      return
    }

    lastPropSearchRef.current = search

    if (search === lastRequestedSearchRef.current) {
      return
    }

    lastRequestedSearchRef.current = search

    if (searchInputRef.current) {
      searchInputRef.current.value = search ?? ''
    }
  }, [search])

  useEffect(
    () => () => {
      if (searchTimeoutRef.current !== null) {
        window.clearTimeout(searchTimeoutRef.current)
      }
    },
    [],
  )

  function handleSearchInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (searchTimeoutRef.current !== null) {
      window.clearTimeout(searchTimeoutRef.current)
      searchTimeoutRef.current = null
    }

    const normalized = event.target.value.trim()
    const currentSearch = lastPropSearchRef.current ?? ''

    if (normalized === currentSearch) {
      return
    }

    searchTimeoutRef.current = window.setTimeout(() => {
      searchTimeoutRef.current = null
      const nextSearch = normalized === '' ? undefined : normalized
      lastRequestedSearchRef.current = nextSearch
      onSearchChange(nextSearch)
    }, SEARCH_DEBOUNCE_MS)
  }

  return (
    <TableToolbar>
      <TableToolbarGroup>
        <TableSearch
          ref={searchInputRef}
          aria-label={t('admin.users.searchLabel')}
          placeholder={t('admin.users.searchPlaceholder')}
          defaultValue={search ?? ''}
          onChange={handleSearchInputChange}
        />
        <TableFilters>
          <Select
            value={status ?? 'all'}
            onValueChange={(value) =>
              onStatusChange(
                value === 'all' ? undefined : (value as UsersListStatus),
              )
            }
          >
            <SelectTrigger
              aria-label={t('admin.users.filters.statusLabel')}
              className="w-full sm:w-40"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t('admin.users.filters.allStatuses')}
              </SelectItem>
              {USER_LIST_STATUS_OPTIONS.map((item) => (
                <SelectItem key={item} value={item}>
                  {t(getStatusLabelKey(item))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TableFilters>
      </TableToolbarGroup>
      <TableToolbarActions>
        <Button type="button" onClick={onCreate}>
          <Plus className="size-4" />
          {t('admin.users.actions.create')}
        </Button>
      </TableToolbarActions>
    </TableToolbar>
  )
}

export function UsersPage({
  page,
  search,
  status,
  onPageChange,
  onSearchChange,
  onStatusChange,
}: UsersPageProps) {
  const { t } = useTranslation()
  const [createOpen, setCreateOpen] = useState(false)
  const [detailUserId, setDetailUserId] = useState<string | null>(null)
  const [editTarget, setEditTarget] = useState<User | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [passwordTarget, setPasswordTarget] = useState<User | null>(null)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [roleTarget, setRoleTarget] = useState<User | null>(null)
  const [roleOpen, setRoleOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<User | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const selectionKey = JSON.stringify([page, search ?? '', status ?? ''])

  const listSearch: UsersListSearch = {
    page,
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
  }
  const listQuery = useAdminUsersList(listSearch)
  const { data: currentUser } = useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
  const listError = listQuery.isError
    ? normalizeApiError(listQuery.error)
    : null
  const isAuthHandled =
    listError?.code === 'AUTH_REQUIRED' || listError?.code === 'ROLE_FORBIDDEN'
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

  const handleViewUser = useCallback((user: User) => {
    setDetailUserId(user.id)
  }, [])

  const handleEditUser = useCallback(
    (user: User) => {
      if (user.id !== currentUser?.id && user.role !== 'admin') {
        setEditTarget(user)
        setEditOpen(true)
      }
    },
    [currentUser?.id],
  )

  const handleResetPassword = useCallback(
    (user: User) => {
      if (user.id !== currentUser?.id) {
        setPasswordTarget(user)
        setPasswordOpen(true)
      }
    },
    [currentUser?.id],
  )

  const handleEditRole = useCallback(
    (user: User) => {
      if (user.id !== currentUser?.id) {
        setRoleTarget(user)
        setRoleOpen(true)
      }
    },
    [currentUser?.id],
  )

  const handleEditStatus = useCallback(
    (user: User) => {
      if (user.id !== currentUser?.id) {
        setStatusTarget(user)
        setStatusOpen(true)
      }
    },
    [currentUser?.id],
  )

  const handleDeleteUser = useCallback(
    (user: User) => {
      if (user.id !== currentUser?.id) {
        setDeleteTarget(user)
        setDeleteOpen(true)
      }
    },
    [currentUser?.id],
  )

  const isOutOfRange =
    listQuery.isSuccess &&
    listQuery.data.total > 0 &&
    listQuery.data.items.length === 0 &&
    page > listQuery.data.totalPages

  let content: ReactNode

  if (isAuthHandled) {
    content = <UsersStatus message={t('admin.users.loading')} />
  } else if (isPaginationOutOfRange && page !== 1) {
    content = <UsersStatus message={t('admin.users.loading')} />
  } else if (listQuery.isPending) {
    content = <UsersStatus message={t('admin.users.loading')} />
  } else if (listQuery.isError) {
    content = (
      <UsersErrorState
        title={t('admin.users.loadErrorTitle')}
        description={t(
          (listError && getUsersErrorMessageKey(listError)) ??
            'admin.users.errors.requestFailed',
        )}
        retryLabel={t('admin.users.retry')}
        onRetry={() => {
          void listQuery.refetch()
        }}
      />
    )
  } else if (isOutOfRange) {
    content = <UsersStatus message={t('admin.users.loading')} />
  } else {
    content = (
      <UsersTable
        data={listQuery.data}
        selectionKey={selectionKey}
        currentUserId={currentUser?.id}
        onViewUser={handleViewUser}
        onEditUser={handleEditUser}
        onEditRole={handleEditRole}
        onEditStatus={handleEditStatus}
        onResetPassword={handleResetPassword}
        onDeleteUser={handleDeleteUser}
        onPageChange={onPageChange}
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          {t('admin.users.title')}
        </h1>
        <p className="text-muted-foreground">{t('admin.users.description')}</p>
      </div>

      <UsersToolbar
        search={search}
        status={status}
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
        onCreate={() => setCreateOpen(true)}
      />

      {content}

      <UserCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <UserDetailSheet
        userId={detailUserId}
        currentUserId={currentUser?.id}
        open={detailUserId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDetailUserId(null)
          }
        }}
      />
      <UserEditDialog
        user={editTarget}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <UserPasswordDialog
        user={passwordTarget}
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
      <UserRoleDialog
        user={roleTarget}
        open={roleOpen}
        onOpenChange={setRoleOpen}
      />
      <UserStatusDialog
        user={statusTarget}
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
      <UserDeleteDialog
        user={deleteTarget}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </div>
  )
}
