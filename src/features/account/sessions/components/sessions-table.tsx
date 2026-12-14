import { useMemo, useState } from 'react'
import { CircleHelp, LogOut, Monitor, Smartphone, Tablet } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  DataTable,
  DataTableBulkActions,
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
import { DropdownMenuItem } from '#/components/ui/dropdown-menu'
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
import { SAMPLE_SESSIONS } from '../data/sample-sessions'
import { formatSessionTimestamp } from '../lib/format-session-timestamp'
import type {
  Session,
  SessionDeviceType,
} from '#/integrations/api/generated/model'

const PAGE_SIZE = 5
const DEMO_NOTICE = '当前为 UI 演示，尚未接入撤销接口。'

type StatusFilter = 'all' | 'active' | 'expired'
type SortBy = 'createdAt' | 'lastActivityAt'
type SortOrder = 'asc' | 'desc'

type RevokeTarget = {
  ids: string[]
  title: string
  description: string
}

function isExpired(session: Session) {
  return session.expiresAt * 1000 <= Date.now()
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

function getDeviceTypeLabel(type: SessionDeviceType) {
  switch (type) {
    case 'desktop':
      return '桌面'
    case 'mobile':
      return '手机'
    case 'tablet':
      return '平板'
    default:
      return '未知'
  }
}

export function SessionsTable() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sortBy, setSortBy] = useState<SortBy>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [columnVisibility, setColumnVisibility] = useState({
    location: true,
    expiresAt: false,
  })
  const [revokeTarget, setRevokeTarget] = useState<RevokeTarget | null>(null)

  const filteredSessions = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return SAMPLE_SESSIONS.filter((session) => {
      const matchesKeyword =
        keyword.length === 0 ||
        [
          session.device,
          session.browser,
          session.os,
          session.location ?? '',
          session.ipAddress ?? '',
        ].some((value) => value.toLowerCase().includes(keyword))

      const expired = isExpired(session)
      const matchesStatus =
        status === 'all' || (status === 'active' ? !expired : expired)

      return matchesKeyword && matchesStatus
    }).sort((left, right) => {
      const difference = left[sortBy] - right[sortBy]
      return sortOrder === 'asc' ? difference : -difference
    })
  }, [search, status, sortBy, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageSessions = filteredSessions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const selectedSet = new Set(selectedIds)
  const allPageSelected =
    pageSessions.length > 0 &&
    pageSessions.every((session) => selectedSet.has(session.id))
  const somePageSelected = pageSessions.some((session) =>
    selectedSet.has(session.id),
  )
  const revocableSelectedIds = selectedIds.filter((id) => {
    const session = SAMPLE_SESSIONS.find((item) => item.id === id)
    return session !== undefined && !session.isCurrent && !isExpired(session)
  })

  const visibleColumnOptions = [
    { id: 'device', label: '设备', visible: true, canHide: false },
    { id: 'deviceType', label: '类型', visible: true, canHide: false },
    {
      id: 'location',
      label: '位置',
      visible: columnVisibility.location,
      canHide: true,
    },
    { id: 'status', label: '状态', visible: true, canHide: false },
    { id: 'lastActivityAt', label: '最后活跃', visible: true, canHide: false },
    { id: 'createdAt', label: '创建时间', visible: true, canHide: false },
    {
      id: 'expiresAt',
      label: '过期时间',
      visible: columnVisibility.expiresAt,
      canHide: true,
    },
  ]

  function togglePageSelection(checked: boolean) {
    const pageIds = pageSessions.map((session) => session.id)

    setSelectedIds((previous) =>
      checked
        ? Array.from(new Set([...previous, ...pageIds]))
        : previous.filter((id) => !pageIds.includes(id)),
    )
  }

  function toggleRowSelection(sessionId: string, checked: boolean) {
    setSelectedIds((previous) =>
      checked
        ? Array.from(new Set([...previous, sessionId]))
        : previous.filter((id) => id !== sessionId),
    )
  }

  function handleSort(column: SortBy, direction: SortOrder) {
    if (sortBy === column && sortOrder === direction) {
      return
    }

    setSortBy(column)
    setSortOrder(direction)
    setPage(1)
  }

  function resetSorting() {
    setSortBy('createdAt')
    setSortOrder('desc')
    setPage(1)
  }

  function handleConfirm() {
    toast.info(DEMO_NOTICE)
    setRevokeTarget(null)
  }

  const emptyColSpan =
    7 + Number(columnVisibility.location) + Number(columnVisibility.expiresAt)

  return (
    <div className="flex flex-col gap-4">
      <TableToolbar>
        <TableToolbarGroup>
          <TableSearch
            aria-label="搜索会话"
            placeholder="搜索设备、浏览器或位置"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
          <TableFilters>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as StatusFilter)
                setPage(1)
                setSelectedIds([])
              }}
            >
              <SelectTrigger className="h-8 w-40" aria-label="状态筛选">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="active">活跃</SelectItem>
                <SelectItem value="expired">过期</SelectItem>
              </SelectContent>
            </Select>
          </TableFilters>
        </TableToolbarGroup>
        <TableToolbarActions>
          <DataTableViewOptions
            columns={visibleColumnOptions}
            buttonLabel="视图"
            menuLabel="切换列"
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
                aria-label="全选会话"
                checked={
                  allPageSelected
                    ? true
                    : somePageSelected
                      ? 'indeterminate'
                      : false
                }
                onCheckedChange={(checked) =>
                  togglePageSelection(checked === true)
                }
              />
            </DataTableHead>
            <DataTableHead>设备</DataTableHead>
            <DataTableHead>类型</DataTableHead>
            {columnVisibility.location ? (
              <DataTableHead>位置</DataTableHead>
            ) : null}
            <DataTableHead>状态</DataTableHead>
            <DataTableHead
              sortDirection={sortBy === 'lastActivityAt' ? sortOrder : false}
            >
              <DataTableColumnHeader
                title="最后活跃"
                sortDirection={sortBy === 'lastActivityAt' ? sortOrder : false}
                onSort={(direction) => handleSort('lastActivityAt', direction)}
                onResetSorting={resetSorting}
              />
            </DataTableHead>
            <DataTableHead
              sortDirection={sortBy === 'createdAt' ? sortOrder : false}
            >
              <DataTableColumnHeader
                title="创建时间"
                sortDirection={sortBy === 'createdAt' ? sortOrder : false}
                onSort={(direction) => handleSort('createdAt', direction)}
                onResetSorting={resetSorting}
              />
            </DataTableHead>
            {columnVisibility.expiresAt ? (
              <DataTableHead>过期时间</DataTableHead>
            ) : null}
            <DataTableHead className="w-10">
              <span className="sr-only">操作</span>
            </DataTableHead>
          </DataTableHeaderRow>
        </DataTableHeader>
        <DataTableBody>
          {pageSessions.length === 0 ? (
            <DataTableRow>
              <DataTableCell
                colSpan={emptyColSpan}
                className="h-24 text-center text-muted-foreground"
              >
                没有找到会话。
              </DataTableCell>
            </DataTableRow>
          ) : (
            pageSessions.map((session) => {
              const expired = isExpired(session)
              const canRevoke = !session.isCurrent && !expired

              return (
                <DataTableRow key={session.id}>
                  <DataTableCell className="w-10">
                    <Checkbox
                      aria-label={`选择 ${session.device}`}
                      checked={selectedSet.has(session.id)}
                      onCheckedChange={(checked) =>
                        toggleRowSelection(session.id, checked === true)
                      }
                    />
                  </DataTableCell>
                  <DataTableCell>
                    <div className="flex min-w-0 items-center gap-2">
                      {getDeviceIcon(session.deviceType)}
                      <div className="min-w-0">
                        <div
                          className="max-w-44 truncate font-medium"
                          title={session.device}
                        >
                          {session.device}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {session.browser} · {session.os}
                          {session.isCurrent ? (
                            <span className="whitespace-pre text-[11px]">
                              {' · 登录设备'}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </DataTableCell>
                  <DataTableCell>
                    {getDeviceTypeLabel(session.deviceType)}
                  </DataTableCell>
                  {columnVisibility.location ? (
                    <DataTableCell>
                      <div
                        className="max-w-44 truncate"
                        title={session.location ?? ''}
                      >
                        {session.location ?? session.ipAddress ?? '—'}
                      </div>
                      {session.location ? (
                        <div className="text-xs text-muted-foreground">
                          {session.ipAddress ?? '—'}
                        </div>
                      ) : null}
                    </DataTableCell>
                  ) : null}
                  <DataTableCell>{expired ? '过期' : '活跃'}</DataTableCell>
                  <DataTableCell className="whitespace-nowrap">
                    {formatSessionTimestamp(session.lastActivityAt)}
                  </DataTableCell>
                  <DataTableCell className="whitespace-nowrap">
                    {formatSessionTimestamp(session.createdAt)}
                  </DataTableCell>
                  {columnVisibility.expiresAt ? (
                    <DataTableCell className="whitespace-nowrap">
                      {formatSessionTimestamp(session.expiresAt)}
                    </DataTableCell>
                  ) : null}
                  <DataTableCell className="w-10">
                    <DataTableRowActions
                      label={`打开 ${session.device} 的会话菜单`}
                    >
                      <DropdownMenuItem
                        disabled={!canRevoke}
                        className="text-destructive focus:text-destructive"
                        onSelect={() =>
                          setRevokeTarget({
                            ids: [session.id],
                            title: '撤销会话',
                            description: `确定撤销 ${session.device} 上的会话吗？该设备需要重新登录。`,
                          })
                        }
                      >
                        <LogOut className="size-4" />
                        撤销会话
                      </DropdownMenuItem>
                    </DataTableRowActions>
                  </DataTableCell>
                </DataTableRow>
              )
            })
          )}
        </DataTableBody>
      </DataTable>

      <DataTablePagination
        className="mt-auto"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={(nextPage) => {
          setPage(nextPage)
          setSelectedIds([])
        }}
        summary={`第 ${currentPage} / ${totalPages} 页，共 ${filteredSessions.length} 个会话`}
      />

      {selectedIds.length > 0 ? (
        <DataTableBulkActions
          selectedCount={selectedIds.length}
          onClearSelection={() => setSelectedIds([])}
          entityName="会话"
        >
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={revocableSelectedIds.length === 0}
            onClick={() =>
              setRevokeTarget({
                ids: revocableSelectedIds,
                title: '撤销选中的会话',
                description: `确定撤销选中的 ${revocableSelectedIds.length} 个会话吗？这些设备需要重新登录。`,
              })
            }
          >
            撤销选中（{revocableSelectedIds.length}）
          </Button>
        </DataTableBulkActions>
      ) : null}

      <ConfirmDialog
        open={revokeTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setRevokeTarget(null)
          }
        }}
        title={revokeTarget?.title ?? ''}
        description={revokeTarget?.description ?? ''}
        confirmText="撤销"
        cancelText="取消"
        destructive
        onConfirm={handleConfirm}
      />
    </div>
  )
}
