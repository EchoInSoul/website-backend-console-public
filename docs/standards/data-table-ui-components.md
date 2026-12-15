# 表格与 DataTable UI 组件规范

> **状态：** 基础 Table、工具栏、旧组合式 DataTable UI 与 TanStackDataTable（TanStack Table V9）入口均已实现；演示页面已移除。
>
> **适用范围：** Console 中不包含业务领域语义的列表与数据表格 UI。
>
> **实现位置：** `src/components/ui/table.tsx`、`src/components/ui/table-toolbar.tsx`、`src/components/ui/data-table/`（含 `tanstack-data-table*.ts(x)`）
>
> **关联规范：** [React 组件规范](react-components.md)、[项目结构规范](project-structure.md)、[命名与导入规范](naming-and-imports.md)

## 1. 目标与核心边界

本组件集合包含两种并存入口：

- **旧 `DataTable` 组合入口**：负责基础 HTML 表格结构、工具栏、通用外观和回调接口，不是数据表格引擎，也不是业务列表实现。其公开 API 保持兼容，继续服务尚未迁移的页面（例如会话管理）。
- **新 `TanStackDataTable` 统一入口**：基于 TanStack Table V9 无头引擎，封装项目列定义、行选择、列显隐和服务端分页；不包含业务领域语义、API 请求或业务弹窗。

必须保持以下分工：

- 旧 `DataTable` 组合组件继续只负责结构、样式、通用交互外观及明确的回调接口；不接管 TanStack Table 状态。
- `TanStackDataTable` 负责数据模型和通用表格状态：列可见性、当前页行选择和服务端分页；不请求 API、不管理路由查询状态和业务动作。
- 业务页面负责业务数据、列内容、行操作、批量操作、业务权限和业务弹窗；搜索关键字、状态筛选、排序等影响 URL/后端请求的状态继续由 Router Search Params 与 TanStack Query 管理。
- 数据请求、服务端排序、服务端筛选、缓存和 API 错误处理属于 Feature / 数据层，不属于 `components/ui`。
- 通用组件不得内置用户、文章、媒体等领域数据、列名、权限或业务操作。
- 文案默认值通过项目既有 `react-i18next` 资源读取；业务列名、搜索说明和业务动作文案由调用方提供。
- 列显隐和当前页行选择只能在 `TanStackDataTable` 实例内部维护一份，业务页面不得复制第二份 visibility 或 selection state。

## 2. 抽象层级

```text
业务页面 / Feature
  ├── 业务数据与列定义
  ├── 排序 / 选择 / 列显隐 / 分页状态
  └── 搜索筛选和业务动作
          │
          ▼
DataTable 功能组件
  ├── DataTableColumnHeader
  ├── DataTableViewOptions
  ├── DataTableBulkActions
  ├── DataTableRowActions
  └── DataTablePagination
          │
          ▼
DataTable 结构组合层
  ├── DataTable
  ├── DataTableHeader / DataTableHeaderRow / DataTableHead
  └── DataTableBody / DataTableRow / DataTableCell
          │
          ▼
基础 UI 层
  ├── Table 系列
  ├── Checkbox
  ├── Button / DropdownMenu / Separator
  └── Input
```

搜索筛选工具栏 `TableToolbar` 是与 DataTable 并列的组合组件，不是 DataTable 内部状态管理器。

`TanStackDataTable` 与旧结构组合层并存：

```text
业务页面 / Feature
  ├── 旧方式：DataTable 结构组合 + 页面维护选择/列显隐/分页
  │       └── 旧 DataTable 功能组件保持不变
  └── 新方式：TanStackDataTable（V9）+ 页面提供列定义/业务动作
          │
          ▼
       TanStackDataTable 内部唯一维护列显隐、当前页行选择、服务端分页；
       复用旧 DataTable 结构组件、DataTablePagination、DataTableBulkActions
```

## 3. 基础 Table 组件

文件：`src/components/ui/table.tsx`

| 导出           | 对应结构  | 职责                           |
| -------------- | --------- | ------------------------------ |
| `Table`        | `table`   | 表格主体；外层提供横向滚动容器 |
| `TableHeader`  | `thead`   | 表头区域                       |
| `TableBody`    | `tbody`   | 数据主体                       |
| `TableFooter`  | `tfoot`   | 表格页脚                       |
| `TableHead`    | `th`      | 表头单元格                     |
| `TableRow`     | `tr`      | 表格行                         |
| `TableCell`    | `td`      | 数据单元格                     |
| `TableCaption` | `caption` | 表格说明                       |

组件使用原生表格语义并透传对应元素属性，支持 `className` 合并。它不提供数据、排序、选择、分页或列定义。

## 4. TableToolbar 工具栏

文件：`src/components/ui/table-toolbar.tsx`

| 导出                  | 职责               | 关键行为                                        |
| --------------------- | ------------------ | ----------------------------------------------- |
| `TableToolbar`        | 工具栏外层布局     | 小屏纵向，较宽视口横向                          |
| `TableToolbarGroup`   | 搜索与筛选组合区域 | 允许换行和伸缩                                  |
| `TableSearch`         | 搜索输入框容器     | 复用 Input，默认 `type="search"` 并显示搜索图标 |
| `TableFilters`        | 筛选控件容器       | 提供 `role="group"`                             |
| `TableToolbarActions` | 右侧操作区域       | 排列视图设置、创建等由调用方传入的操作          |

工具栏只提供排版和输入控件外壳。搜索行为、筛选选项、按钮文案、`aria-label`、placeholder 和动作回调都必须由调用页面提供。

## 5. DataTable 结构组合层

文件：`src/components/ui/data-table/data-table.tsx`

| 导出                 | 职责               | 默认表现                                                                      |
| -------------------- | ------------------ | ----------------------------------------------------------------------------- |
| `DataTable`          | 外层边框与圆角容器 | `overflow-hidden rounded-md border`；可分别传 `className` 与 `tableClassName` |
| `DataTableHeader`    | 表头区域           | 透传 TableHeader 属性                                                         |
| `DataTableHeaderRow` | 表头行             | 不设置固定高度，继承 TableHead 默认 `h-10`（40px）                            |
| `DataTableHead`      | 表头单元格         | 默认背景、水平内边距和行悬停背景；支持 `sortDirection` 设置排序语义           |
| `DataTableBody`      | 数据主体           | 透传 TableBody 属性                                                           |
| `DataTableRow`       | 数据行             | 最小高度 `h-11`（44px），内容更高时自然撑开；单元格 `px-3 py-1.5`             |
| `DataTableCell`      | 数据单元格         | 默认背景、内边距和行悬停背景                                                  |

这些组件是基础 Table 的样式组合，不管理列和行的数据模型。调用方可通过原生属性和 `className` 覆盖局部样式。

`DataTableHead` 的 `sortDirection` 可选值为 `asc`、`desc` 或 `false`：分别映射为 `aria-sort="ascending"`、`aria-sort="descending"` 和 `aria-sort="none"`。省略该属性时不输出 `aria-sort`，适用于不参与排序的列头。排序列应由调用方同时把同一列的排序状态传给 `DataTableHead` 和 `DataTableColumnHeader`，确保表头语义与可见图标一致。

## 6. DataTable 功能组件

### 6.1 `DataTableColumnHeader`

文件：`data-table-column-header.tsx`

职责：显示列标题、当前排序方向图标和排序下拉菜单。

关键属性：

| 属性             | 说明                                             |
| ---------------- | ------------------------------------------------ |
| `title`          | 调用方提供的列标题                               |
| `sortDirection`  | `asc`、`desc` 或 `false`                         |
| `onSort`         | 接收 `asc` / `desc` 的回调                       |
| `onResetSorting` | 可选的重置排序回调；存在时显示重置选项           |
| `canSort`        | 是否允许排序，默认允许                           |
| `labels`         | 可选覆盖文案：`ascending`、`descending`、`reset` |
| `className`      | 外层样式扩展                                     |

图标状态：未排序使用双向尖括号，升序使用向上尖括号，降序使用向下尖括号。

组件只发出排序意图，不比较行数据、不维护排序状态。调用方负责计算并传回 `sortDirection`；并将对应方向传入外层 `DataTableHead` 的 `sortDirection`，使 `<th>` 正确暴露 `aria-sort`。

### 6.2 `DataTableViewOptions`

文件：`data-table-view-options.tsx`

职责：显示列显隐菜单。

`columns` 数组每项包含：

| 字段      | 说明                                                   |
| --------- | ------------------------------------------------------ |
| `id`      | 稳定列标识                                             |
| `label`   | 调用方提供的显示名称                                   |
| `visible` | 当前可见状态                                           |
| `canHide` | 是否允许隐藏，默认允许；`false` 的列不显示在切换菜单中 |

其他属性：`onColumnVisibilityChange(columnId, visible)`、`buttonLabel`、`menuLabel`、`className`。

组件不保存列状态，也不直接修改表格列。调用方接收回调并控制列渲染。默认按钮和菜单标题来自 i18n；列名仍由调用方提供。列视图按钮在桌面和移动端均可见，移动端直接复用相同的菜单，无需单独的移动版状态或组件。

### 6.3 `DataTableBulkActions`

文件：`data-table-bulk-actions.tsx`

职责：有选中行时显示底部批量操作工具栏。

关键属性：

| 属性                  | 说明                                    |
| --------------------- | --------------------------------------- |
| `selectedCount`       | 当前选中数量；小于等于 0 时不渲染工具栏 |
| `onClearSelection`    | 清空选择的回调                          |
| `children`            | 调用方传入的批量操作控件                |
| `entityName`          | 被选择对象的通用名称，可覆盖默认翻译    |
| `selectedLabel`       | 选择数量旁的显示文案覆盖                |
| `clearSelectionLabel` | 清空按钮的 accessible name / title 覆盖 |
| `className`           | 外层样式扩展                            |

组件提供 `role="toolbar"`、状态播报区域，以及方向键、Home、End 的按钮焦点导航。Escape 在焦点不处于 DropdownMenu 内时触发清空选择；具体业务动作仍由 `children` 决定。

组件不知道当前选中的是用户还是文章，不执行删除、停用或其他业务操作。

### 6.4 `DataTableRowActions`

文件：`data-table-row-actions.tsx`

职责：显示行末三个点按钮和下拉菜单容器。

关键属性：

- `children`：调用方提供的菜单项。
- `label`：必填的触发按钮 accessible name，应由调用方根据当前行上下文生成并国际化。
- `align`：菜单对齐方式，默认 `end`。
- `modal`：DropdownMenu 模式，默认 `false`。
- `triggerClassName` / `contentClassName`：触发按钮和菜单样式扩展。

组件不预设编辑、删除、封禁或权限相关菜单项。

### 6.5 `DataTablePagination`

文件：`data-table-pagination.tsx`

职责：提供首页、上一页、页码、下一页和末页按钮。

关键属性：

| 属性           | 说明                                                   |
| -------------- | ------------------------------------------------------ |
| `currentPage`  | 当前页，从 1 开始                                      |
| `totalPages`   | 总页数                                                 |
| `onPageChange` | 用户选择页码时回调，参数从 1 开始                      |
| `summary`      | 调用方提供的分页摘要 ReactNode                         |
| `labels`       | 覆盖首页、上一页、下一页、末页和 `goToPage(page)` 文案 |
| `className`    | 外层样式扩展                                           |

页码显示算法最多展示 5 个连续页码位置（必要时以省略号压缩），当前页会限制在有效范围内。组件只呈现页码与发出 `onPageChange`，不请求数据、不计算记录总数，也不负责服务端分页。

### 6.6 `TanStackDataTable`

文件：`tanstack-data-table.tsx`、`tanstack-data-table-types.ts`、`tanstack-data-table-features.ts`

职责：基于 TanStack Table V9 的无头能力，封装统一的项目列定义和通用表格状态。当前只注册：

- Core 行模型；
- `rowSelectionFeature`：当前页行选择；
- `columnVisibilityFeature`：列显示/隐藏；
- `rowPaginationFeature`：受控服务端分页状态，不注册客户端分页 row model；
- `rowSortingFeature`：受控服务端排序状态，不注册客户端排序 row model。

关键属性：

| 属性                                    | 说明                                                                                                                                    |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `data`                                  | 当前页数据，来自 TanStack Query；组件不请求数据                                                                                         |
| `columns`                               | 项目列定义：`id`、`header`、`label`、`cell(row)`、`enableHiding`、`sortable` 和单元格类名                                               |
| `getRowId`                              | 稳定行 ID，用于数据顺序变化时保持选择正确                                                                                               |
| `emptyText`                             | 空状态文案，由业务页面提供                                                                                                              |
| `pagination`                            | `page / pageSize / pageCount / total / onPageChange / renderSummary`；组件内部转换为 1-based/0-based 并复用 `DataTablePagination`       |
| `sorting`                               | `sortBy / sortOrder / onSortChange / onResetSorting`；业务页面控制 URL 排序状态，组件只渲染 `DataTableColumnHeader` 并发出排序意图      |
| `selection`                             | `enabled / canSelectRow / resetKey / entityName / selectAllLabel / selectRowLabel / renderBulkActions`；组件内部唯一维护 `rowSelection` |
| `columnVisibility`                      | `initial` 初始可见性；组件内部唯一维护列显隐状态                                                                                        |
| `renderColumnOptions`                   | 接收 `{ columns, onColumnVisibilityChange }` 的 render prop，业务通常返回 `DataTableViewOptions`                                        |
| `renderBulkActions`（位于 `selection`） | 接收 `{ selectedRows, clearSelection }`，只返回业务操作按钮；外层 `DataTableBulkActions` 由组件渲染                                     |

行为约定：

- 只选择当前页；`canSelectRow` 决定哪些行可选，管理员等不可选行跳过全选并禁用 checkbox。
- `enableRowRangeSelection` 固定为 `false`，不启用 Shift 范围选择。
- 表头选中状态使用 `getIsAllPageRowsSelected()`；半选使用 `getIsSomePageRowsSelected() && !getIsAllPageRowsSelected()`，不沿用 V8 语义。
- `resetKey` 变化时清空内部行选择，避免翻页、搜索或筛选后保留旧选择。
- `manualPagination: true`、`autoResetPageIndex: false`；不注册 `createPaginatedRowModel()`，不对后端返回的当前页数据二次分页。
- 服务端排序通过 `sorting` 受控配置接入：注册 `rowSortingFeature` 并设置 `manualSorting: true`，不注册 `createSortedRowModel()`，不对当前页数据做客户端排序；排序状态仍由 Router Search Params 管理。
- 不注册筛选 feature，也不建立 table 内部 filter 状态；搜索与状态筛选始终由 Router Search Params 和 Query 管理。
- 通过 `renderColumnOptions` 暴露列选项，业务层不得保存第二份列显隐状态。

## 7. 国际化约定

组件内部默认的用户可见文案使用 `react-i18next` 的 `useTranslation()`，翻译资源位于：

- `src/integrations/i18n/locales/zh-CN.json`
- `src/integrations/i18n/locales/en.json`

当前新增键：

| Key                                    | 用途                                                          |
| -------------------------------------- | ------------------------------------------------------------- |
| `dataTable.sort.ascending`             | 升序                                                          |
| `dataTable.sort.descending`            | 降序                                                          |
| `dataTable.sort.reset`                 | 重置排序                                                      |
| `dataTable.view.button`                | 视图按钮                                                      |
| `dataTable.view.menu`                  | 切换列菜单标题                                                |
| `dataTable.bulkActions.entityName`     | 批量选择对象的通用默认名称                                    |
| `dataTable.bulkActions.selected`       | 选择数量旁的文字                                              |
| `dataTable.bulkActions.clearSelection` | 清空选择                                                      |
| `dataTable.bulkActions.announcement`   | 无障碍选择状态播报，使用 `count` 和 `entityName` 插值         |
| `dataTable.bulkActions.toolbarLabel`   | 批量工具栏 accessible name，使用 `count` 和 `entityName` 插值 |
| `dataTable.pagination.firstPage`       | 首页                                                          |
| `dataTable.pagination.previousPage`    | 上一页                                                        |
| `dataTable.pagination.nextPage`        | 下一页                                                        |
| `dataTable.pagination.lastPage`        | 末页                                                          |
| `dataTable.pagination.goToPage`        | 跳转到指定页，使用 `page` 插值                                |

`labels`、`buttonLabel`、`menuLabel` 等覆盖属性仍然有效。传入的列标题、列选项名称、行操作标签、分页摘要和批量动作内容属于调用方文案，应由调用方负责国际化。

## 8. 统一导出与目录

DataTable 组件由 `src/components/ui/data-table/index.ts` 统一导出：

```tsx
import {
  DataTable,
  DataTableHeader,
  DataTableHeaderRow,
  DataTableHead,
  DataTableBody,
  DataTableRow,
  DataTableCell,
  DataTableColumnHeader,
  DataTableViewOptions,
  DataTableBulkActions,
  DataTableRowActions,
  DataTablePagination,
  TanStackDataTable,
} from '#/components/ui/data-table'
```

`TanStackDataTable` 的公共类型也从 `#/components/ui/data-table` 导出，业务组件不直接导入 TanStack Table 的复杂底层类型。

完整目录：

```text
src/components/ui/
├── checkbox.tsx
├── table.tsx
├── table-toolbar.tsx
└── data-table/
    ├── index.ts
    ├── data-table.tsx
    ├── data-table-column-header.tsx
    ├── data-table-view-options.tsx
    ├── data-table-bulk-actions.tsx
    ├── data-table-row-actions.tsx
    ├── data-table-pagination.tsx
    ├── tanstack-data-table.tsx
    ├── tanstack-data-table-types.ts
    ├── tanstack-data-table-features.ts
    └── tanstack-data-table*.test.tsx
```

`table-toolbar.tsx` 使用具名导出；基础 Table 从 `#/components/ui/table` 导入；DataTable 功能组件从 `#/components/ui/data-table` 导入。

## 9. 典型组合方式

下面仅展示职责组合，数据、列和状态由页面提供：

```tsx
<TableToolbar>
  <TableToolbarGroup>
    <TableSearch aria-label={t('users.search.label')} placeholder={t('users.search.placeholder')} />
    <TableFilters aria-label={t('users.filters.label')}>
      {/* 页面自己的筛选控件 */}
    </TableFilters>
  </TableToolbarGroup>
  <TableToolbarActions>
    <DataTableViewOptions
      columns={columnOptions}
      onColumnVisibilityChange={handleColumnVisibilityChange}
    />
  </TableToolbarActions>
</TableToolbar>

<DataTable>
  <DataTableHeader>
    <DataTableHeaderRow>
      <DataTableHead>
        <DataTableColumnHeader
          title={t('users.columns.name')}
          sortDirection={sorting.name}
          onSort={handleNameSort}
        />
      </DataTableHead>
    </DataTableHeaderRow>
  </DataTableHeader>
  <DataTableBody>
    {rows.map((row) => (
      <DataTableRow key={row.id}>
        <DataTableCell>{row.name}</DataTableCell>
        <DataTableCell>
          <DataTableRowActions label={t('users.rowActions', { name: row.name })}>
            {/* 页面自己的菜单项 */}
          </DataTableRowActions>
        </DataTableCell>
      </DataTableRow>
    ))}
  </DataTableBody>
</DataTable>

<DataTablePagination
  currentPage={page}
  totalPages={totalPages}
  onPageChange={setPage}
  summary={t('users.pagination.summary', { page, totalPages })}
/>

<DataTableBulkActions
  selectedCount={selectedIds.length}
  onClearSelection={clearSelection}
  entityName={t('users.entityName')}
>
  {/* 页面自己的批量操作 */}
</DataTableBulkActions>
```

示例中的 `t`、`rows`、列状态和事件处理都是调用页面的实现，不属于 DataTable 内部 API。

新统一入口 `TanStackDataTable` 的组合方式（服务端分页、选择、列显隐由组件内部统一维护）：

```tsx
<TanStackDataTable
  data={users}
  columns={userColumns}
  getRowId={(user) => user.id}
  emptyText={t('admin.users.empty')}
  pagination={{
    page,
    pageSize,
    pageCount: totalPages,
    total,
    onPageChange,
    renderSummary: ({ page, totalPages, total }) =>
      t('admin.users.paginationSummary', { page, totalPages, total }),
  }}
  selection={{
    enabled: true,
    canSelectRow: (user) => user.role === 'user',
    resetKey: selectionKey,
    entityName: t('admin.users.bulk.entityName'),
    selectAllLabel: t('admin.users.selectAll'),
    selectRowLabel: (user) =>
      t('admin.users.selectRow', { name: user.nickname }),
    renderBulkActions: ({ selectedRows, clearSelection }) => (
      <UsersBulkActions
        selectedRows={selectedRows}
        clearSelection={clearSelection}
      />
    ),
  }}
  columnVisibility={{ initial: { updatedAt: false } }}
  renderColumnOptions={({ columns, onColumnVisibilityChange }) => (
    <DataTableViewOptions
      columns={columns}
      onColumnVisibilityChange={onColumnVisibilityChange}
    />
  )}
/>
```

业务层只提供列定义、业务操作按钮、批量弹窗和分页摘要；列显隐、当前页行选择和分页状态由 `TanStackDataTable` 内部唯一维护。

## 10. 当前能力与明确限制

### 已实现

- 基础表格结构、横向滚动容器与统一视觉。
- 响应式搜索 / 筛选工具栏布局。
- 旧 `DataTable` 组合入口：结构组合组件、排序菜单外观、受控列显隐菜单、批量操作栏、行操作容器、分页 UI 和国际化默认文案。
- 新 `TanStackDataTable` 入口：基于 TanStack Table V9 的完整列定义渲染、稳定行 ID、当前页行选择、列显隐、受控服务端分页和受控服务端排序。
- 新入口只注册 Core、Row Selection、Column Visibility、Row Pagination、Row Sorting；不注册客户端排序/筛选/分页 row model。
- 新旧入口并存：旧 `DataTable` 及功能组件 props/children API 保持不变，未迁移页面无需修改。
- 所有组件内部的按钮显式设置 `type="button"`，避免被放入表单时意外提交。

### 不属于当前实现

- 旧 `DataTable` 结构组合层和功能组件没有接入 TanStack Table 或其他表格数据引擎；只有新 `TanStackDataTable` 使用 TanStack Table V9。
- `TanStackDataTable` 只支持受控服务端排序，不提供客户端排序、列筛选 feature、跨页选择、分组、聚合、虚拟滚动或列拖拽/列固定。
- 不实现搜索过滤、筛选状态管理或服务端查询；搜索与筛选状态仍归 Router Search Params 和 TanStack Query。
- 不实现跨页全选策略；选择范围仅限当前页，并由 `resetKey` 在查询条件变化时清空。
- 不请求 API、不管理 Query Cache、不执行真实业务动作。
- 分页摘要由调用方通过 `renderSummary` 提供，组件不计算总记录数或每页数量。
- 旧 `DataTablePagination` 仍只是分页 UI；服务端分页由 `TanStackDataTable` 的受控适配层负责。

不得将旧组件的“排序菜单”描述成已实现数据排序引擎，也不得将“分页 UI”描述成已经完成后端分页。

## 11. 测试覆盖与后续维护

当前工作区包含：

| 测试文件                                   | 覆盖内容                                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `src/components/ui/table.test.tsx`         | 基础 Table 结构、属性和样式                                                                                               |
| `src/components/ui/table-toolbar.test.tsx` | 工具栏组合、搜索输入事件与样式扩展                                                                                        |
| `src/components/ui/checkbox.test.tsx`      | Checkbox 半选语义、状态切换和禁用状态                                                                                     |
| `data-table.test.tsx`                      | `DataTableHead` 的 `aria-sort` 映射                                                                                       |
| `data-table-column-header.test.tsx`        | 排序方向、重置回调、不可排序状态和按钮类型                                                                                |
| `data-table-view-options.test.tsx`         | 移动端入口可见性、列显隐回调和不可隐藏列                                                                                  |
| `data-table-bulk-actions.test.tsx`         | 无障碍播报、隐藏状态、键盘焦点导航、Escape 与下拉菜单冲突保护                                                             |
| `data-table-pagination.test.tsx`           | 中间页窗口、首页 / 末页导航、页码钳制和禁用边界                                                                           |
| `data-table-row-actions.test.tsx`          | 可访问触发名称、按钮类型与调用方菜单插槽                                                                                  |
| `tanstack-data-table.test.tsx`             | TanStackDataTable 渲染、列显隐、选择/半选、Shift 范围禁用、稳定行 ID、`resetKey` 清空、服务端分页、受控排序和批量操作插槽 |

以上测试验证关键组件行为与交互边界；新增更复杂的选择策略、列拖拽或服务端数据能力时，仍应单独设计测试，不应把未实现的功能视为已覆盖。

## 12. 相关工作区记录

- 用户管理表格演示路由 `/_authenticated/users/table-demo` 已删除，不作为正式 API 或业务示例入口。
- `src/routeTree.gen.ts` 由 TanStack Router 自动生成；新增 / 删除路由后应通过生成流程更新，禁止手工编辑。
- Checkbox 与 Select 依赖分别由 `@radix-ui/react-checkbox`、`@radix-ui/react-select` 提供；版本以 `package.json` / `pnpm-lock.yaml` 为准。
- `TanStackDataTable` 依赖 `@tanstack/react-table` V9；版本以 `package.json` / `pnpm-lock.yaml` 为准。
- 用户管理与会话管理表格已迁移到 `TanStackDataTable`；尚未迁移页面继续使用旧 `DataTable` 组合 API。
- 表格组件的当前文案资源位于 `locales/en.json` 与 `locales/zh-CN.json` 的 `dataTable` 命名空间。
