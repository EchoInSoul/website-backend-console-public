# TanStack Table 统一表格系统与用户管理迁移计划

> 文档类型：实施计划（已实施）
>
> 目标项目：`E:\\full-stack\\console`
>
> 首个迁移对象：后台用户管理（`UsersTable`）
>
> 当前基线分支：`development`
>
> 状态：已实施完成；阶段 0 → E 已完成并通过验证。
>
> 后续说明（2026-12-16）：本计划完成后，SessionsTable 也已迁移到 `TanStackDataTable` 并接入服务端排序；旧 children 组合式 `DataTable` API 已移除，见 [旧 DataTable children API 收敛与移除计划](legacy-data-table-removal-plan.md)。下文关于“Sessions 不迁移”“旧 DataTable 保持兼容”的描述保留为当时计划边界，最终状态以当前代码和后续计划为准。

---

## 1. 本次要解决什么问题

目前项目已经有一套 Shadcn 风格的 DataTable 外观组件，但它主要负责把表格画出来。排序、分页状态、行选择、列显示隐藏等行为，仍然由各个业务表格自己维护。

例如用户管理表格需要自己维护：

- 哪些用户可以勾选、当前勾选了哪些用户；
- 全选、部分选中、清空选择；
- 哪些列显示或隐藏；
- 当前页码和分页按钮；
- 表格行、表头、空状态的 JSX 结构。

会话管理又重复写了一套相似逻辑，只是它还多了服务端排序、当前设备不能撤销等业务规则。继续这样增加页面，会让每个表格越来越像，却又各自有细节差异，后续修复也要重复修改。

本次希望把重复的表格通用能力集中起来：

**TanStack Table 负责表格的数据模型和通用交互状态；新增的 `TanStackDataTable` 负责把这些能力封装成简单、统一的组件；现有 `DataTable` 结构组合组件和 Shadcn UI 继续负责旧页面兼容与视觉样式；业务页面只负责业务规则和业务操作。**

第一步先把用户管理迁移到这套新结构。完成后，后续会话、媒体、文章等管理表格可以沿用相同的底层能力，而不必重新实现一套表格逻辑。

## 2. 本次实施目标

1. 引入并接入 `@tanstack/react-table`，以官方当前稳定版 V9 为基线。
2. 新增独立的 `TanStackDataTable` 统一表格入口，隐藏 TanStack Table 的大部分底层类型和配置细节；不改变旧 `DataTable` 的 children API。
3. 保留现有 Shadcn Table 的 HTML 结构和视觉样式，不重新设计表格 UI。
4. 将用户管理表格改为通过项目列定义描述列、通过 `TanStackDataTable` 渲染行和单元格。
5. 将用户管理的行选择、列显示隐藏、分页展示和表格状态接入统一底层。
6. 保留现有用户管理的搜索、状态筛选、URL 参数、API 请求、批量操作、单行操作、弹窗和错误处理。
7. 第一阶段只实现用户管理实际需要的核心行模型、当前页选择、列可见性和服务端分页；排序与筛选不提前注册。
8. 同步修订 DataTable UI 规范，并检查状态管理规范中表格状态归属的描述。
9. 补齐单元测试、类型检查、格式检查、Lint、API 生成检查和构建验证。

## 3. 明确不做的事情

本次不做以下工作，避免把表格迁移扩大成整个用户管理页面重构：

- 不更换 TanStack Query；它继续负责请求、缓存、请求取消和数据刷新。
- 不更换 Orval 生成的 API 函数，不修改后端接口和 OpenAPI 契约。
- 不改用户管理路由的 URL 参数结构。
- 不改搜索框的 300ms 防抖行为。
- 不为用户管理新增后端并不存在的排序能力。
- 不把用户管理的业务弹窗、Mutation、权限判断和错误码处理塞进通用 DataTable。
- 不迁移会话管理、媒体管理或文章管理；旧 `DataTable` 及其子组件 API 必须继续可用，确保未迁移页面不受影响。
- 不重做表格视觉设计，不替换现有 Shadcn Table。
- 不增加跨页全选；选择范围仍然是当前已加载页面。
- 第一阶段不做列拖动排序、列固定、列宽拖拽、虚拟滚动、树形表格、分组和聚合。
- 不为了“通用”而建立复杂 Provider、插件注册体系或多层抽象。
- 不修改与本次迁移无关的文件。

## 4. 已核对的现状

### 4.1 项目依赖

当前项目已经安装：

- `@tanstack/react-query`：负责服务端数据请求与缓存。
- React 19、TypeScript 6、TanStack Router。
- Shadcn 风格的基础 Table、Checkbox、DropdownMenu、Select 等 UI 组件。

当前尚未安装 `@tanstack/react-table`，全项目也没有发现 `useReactTable` 等 TanStack Table 的使用。

本计划选择 TanStack Table V9，而不是照搬旧版 V8 示例。官方文档已提供 V9 稳定版迁移说明；当前核对到的 npm 最新版本为 **9.3.1**。实施阶段安装时仍应再核对一次 registry 版本，并将实际解析版本写入 lockfile。V9 的主要入口已从 V8 的 `useReactTable` 变为 `useTable`，并通过 `features` 显式注册需要的能力，不能把 V8 示例直接复制过来。

参考：

- 官方 React 快速开始：https://tanstack.com/table/latest/docs/framework/react/quick-start
- 官方 V9 迁移指南：https://tanstack.com/table/latest/docs/framework/react/guide/migrating
- 官方服务端分页指南：https://tanstack.com/table/latest/docs/framework/react/guide/pagination
- 官方客户端/服务端处理说明：https://tanstack.com/table/latest/docs/guide/client-side-vs-server-side
- 官方 npm 包：https://www.npmjs.com/package/@tanstack/react-table

### 4.2 现有基础 Table

文件：`src/components/ui/table.tsx`

这是项目的基础 HTML Table 封装，负责：

- Table 外层横向滚动容器；
- table、thead、tbody、tfoot、tr、th、td 等语义结构；
- 已有的边框、间距、文字和响应式样式。

**该文件继续保留，不用 TanStack Table 替换它。** TanStack Table 本身是无头表格逻辑库，不负责项目视觉样式；最终仍由这里的组件输出 HTML 表格。

### 4.3 现有 DataTable 组件

目录：`src/components/ui/data-table/`

现有组件包括：

- `data-table.tsx`
- `data-table-pagination.tsx`
- `data-table-column-header.tsx`
- `data-table-view-options.tsx`
- `data-table-bulk-actions.tsx`
- `data-table-row-actions.tsx`
- `index.ts`
- 对应测试文件。

现有实现主要是 UI 封装：

- 表头排序组件接收排序状态和回调，本身不计算排序；
- 分页组件负责展示页码和触发翻页回调；
- 列显示菜单接收业务方整理好的列可见性；
- 批量操作栏负责显示已选数量和操作内容；
- 行操作组件负责统一操作菜单的外观。

迁移时优先复用这些组件的外观和交互，不因引入 TanStack Table 就全部推倒重写。**旧组件的 props、children 结构和导出名称在本次保持不变**；新表格通过适配层使用必要的 UI 组件，不修改旧页面依赖的接口。

### 4.4 用户管理表格

文件：`src/features/admin/users/components/users-table.tsx`

当前文件在基线提交 `9dc8a3e8fe0c35fa416a29c2a47c50a64a441afc` 中为 438 行（其中非空行 418 行；当前工作区复核也是 438 行），主要问题是：

- 手动逐行写出表格 JSX；
- 手动维护列显示隐藏状态；
- 手动维护选中用户 ID 的 Set；
- 手动计算全选和部分选中；
- 手动处理不同查询条件下的选择失效；
- 手动拼装空状态的列跨度；
- 分页器由业务表格接收数据并传递回调。

用户管理已有的业务规则必须原样保留：

- 只有 `role === 'user'` 的普通用户可以被勾选；
- 管理员账号不能参与批量选择；
- 批量状态修改和批量删除只针对当前选中的普通用户；
- 查看、编辑、重置密码、单行状态修改、删除等操作继续由原来的业务回调执行；
- `updatedAt` 列默认隐藏，其余列保持当前默认显示；
- 用户头像、显示名称、用户名、邮箱、角色、状态、时间格式和行操作菜单保持当前内容；
- 空列表和分页的显示条件保持一致。

### 4.5 用户管理页面和数据请求

涉及：

- `src/features/admin/users/pages/users-page.tsx`
- `src/features/admin/users/api/users-queries.ts`
- `src/routes/_authenticated/users/index.tsx`

当前页面通过 TanStack Query 请求用户列表，查询条件包含页码、关键字和状态。路由负责 URL 参数校验、规范化，以及搜索/状态变化时回到第一页。搜索框有 300ms 防抖。

这些属于页面和数据请求职责，不应该被 DataTable 接管。迁移后仍由当前页面与路由维护这些状态，并继续通过现有 Query Hook 请求后端。

## 5. 目标结构与职责边界

### 5.1 三层结构

建议形成以下分工：

| 层                     | 负责什么                                                                     | 不负责什么                         |
| ---------------------- | ---------------------------------------------------------------------------- | ---------------------------------- |
| TanStack Table         | 行列模型、列可见性、行选择、分页/排序/筛选状态和表格能力                     | 页面布局、业务 API、业务权限和弹窗 |
| 新 `TanStackDataTable` | 对 TanStack Table 做统一封装，提供简洁 Props、项目列定义、状态连接和渲染入口 | 用户管理、会话管理等具体业务       |
| 旧 `DataTable`         | 保持现有结构组合 API，继续服务尚未迁移的会话管理等页面                       | 不接管 TanStack Table 状态         |
| Shadcn UI + 业务页面   | Table 负责视觉；业务页面提供列内容、工具栏、行操作、批量操作和业务弹窗       | 重复实现通用表格状态计算           |

### 5.2 计划新增或调整的文件

预计在以下目录内完成，实际文件名可在阶段 0 根据现有导出习惯微调。**新旧入口明确分开，不复用同一个 `DataTable` 名称承载两套不兼容 Props：**

`src/components/ui/data-table/`

- `data-table.tsx`：保留旧结构组合组件及其现有 API，不改为 TanStack Table 主组件。
- `tanstack-data-table.tsx`：新增的 TanStack 表格主入口。
- `tanstack-data-table-features.ts`：只注册第一阶段实际使用的 V9 features。
- `tanstack-data-table-render.tsx` 或等价内部文件：统一表头、行、单元格渲染。
- `tanstack-data-table-types.ts`：项目自己的列定义、服务端分页、列显隐和行选择类型；第一阶段不定义排序/筛选状态。
- `data-table-pagination.tsx`：原样保留现有 props 和分页 UI；新入口负责适配。
- `data-table-view-options.tsx`：原样保留现有 props 和菜单 UI；新入口通过 render prop 提供唯一 visibility 状态。
- `data-table-column-header.tsx`：原样保留现有排序 UI，用户管理本次不启用。
- `data-table-bulk-actions.tsx`、`data-table-row-actions.tsx`：原样保留现有 UI API。
- `index.ts`：只导出项目允许业务使用的公共 API。
- 相应测试文件。

用户管理：

- `src/features/admin/users/components/users-table.tsx`：改为列定义 + DataTable 配置，不再手写完整表格结构和选择计算。
- 如确有必要，可增加 `users-table-columns.tsx`，把列定义与主表格组件分开；是否拆分以可读性为准，不为拆分而拆分。
- `users-page.tsx`、`users-queries.ts`、路由原则上不改业务行为；只有接线确实需要时才做最小调整。

不预先创建大量空目录或抽象文件。每个新增文件都必须有清晰职责。

### 5.3 业务页面使用时应当有多简单

目标使用方式是业务页面只需要描述：

1. 数据行是什么类型；
2. 有哪些列，以及每列怎么显示；
3. 哪些列允许隐藏、默认是否显示；
4. 哪些行允许选择；
5. 当前服务端分页数据和总数；
6. 业务工具栏、批量操作和行操作。

业务页面不应该需要直接调用 `useTable`、拼装 feature、操作内部 row model，或自行计算全选、半选和列可见性。

下面是表达目标的伪代码，仅用于说明方向，不是要求照抄的最终 API：

```tsx
<TanStackDataTable
  data={users}
  columns={userColumns}
  getRowId={(user) => user.id}
  pagination={{
    page: currentPage,
    pageSize: 20,
    pageCount: totalPages,
    total: totalUsers,
    onPageChange,
    renderSummary: ({ page, totalPages, total }) => (
      <>{t('admin.users.paginationSummary', { page, totalPages, total })}</>
    ),
  }}
  selection={{
    enabled: true,
    canSelectRow: (user) => user.role === 'user',
    resetKey: selectionKey,
    entityName: t('admin.users.bulk.entityName'),
    renderBulkActions: ({ selectedRows, clearSelection }) => (
      <UsersBulkActions users={selectedRows} onCompleted={clearSelection} />
    ),
  }}
  columnVisibility={{
    initial: { updatedAt: false },
  }}
  renderColumnOptions={({ columns, onColumnVisibilityChange }) => (
    <DataTableViewOptions
      columns={columns}
      onColumnVisibilityChange={onColumnVisibilityChange}
    />
  )}
/>
```

最终 API 以实施阶段的类型设计和测试为准。重点是：业务组件只传业务信息，不暴露底层 TanStack Table 的复杂配置。

分页和批量操作栏的 UI 接线契约固定为：

- `TanStackDataTable` 内部统一渲染 `DataTablePagination` 和 `DataTableBulkActions`，业务层不直接渲染这两个外层容器，也不保存第二份分页摘要或选择状态。
- `pagination` 提供 `page / pageSize / pageCount / total / onPageChange / renderSummary`；新组件负责转换成 `DataTablePagination` 现有 props（`currentPage / totalPages / onPageChange / summary`），并按既有规则在无数据时隐藏分页器。
- `selection` 提供 `enabled / canSelectRow / resetKey / entityName / renderBulkActions`；新组件负责把内部选中的 `selectedCount`、`onClearSelection` 和 `entityName` 传给 `DataTableBulkActions`，`renderBulkActions` 只返回业务操作按钮。
- `renderBulkActions` 接收 `{ selectedRows, clearSelection }`：`selectedRows` 已从当前页已加载数据中取出并再次按 `canSelectRow` 过滤；业务成功后调用 `clearSelection`，不自行维护另一份选中集合。

## 6. 状态管理方案

采用已经讨论确认的混合方式：**影响 URL 和后端请求的状态由页面/路由管理；纯表格界面状态由新 `TanStackDataTable` 内部管理。旧 `DataTable` 仍然只是结构组合组件。**

### 6.1 外部管理的状态

| 状态             | 所属位置                                   | 原因                                |
| ---------------- | ------------------------------------------ | ----------------------------------- |
| 当前页码         | 路由/用户管理页面                          | 必须与 URL 和 API 请求保持一致      |
| 每页数量         | 当前固定为 20，沿用现有配置                | 不在本次开放可调页大小              |
| 搜索关键字       | 路由/页面                                  | URL、搜索框和 API 参数需要同步      |
| 用户状态筛选     | 路由/页面                                  | URL 和 API 参数需要同步             |
| 服务端排序       | 本次不启用；未来有明确需求时再设计受控状态 | 不提前增加未使用的表格状态          |
| 服务端数据和总数 | TanStack Query                             | 请求缓存与数据获取继续由 Query 管理 |

### 6.2 DataTable 内部管理的状态

| 状态                 | 管理方式                                           |
| -------------------- | -------------------------------------------------- |
| 列显示/隐藏          | `TanStackDataTable` 内部，允许传入初始可见性       |
| 当前页行选择         | `TanStackDataTable` 内部                           |
| 表头展开等纯 UI 状态 | 有真实需求再增加，不提前扩展                       |
| 选中状态重置         | `TanStackDataTable` 根据业务传入的 `resetKey` 清理 |

列可见性和行选择无需写入 URL，也不参与 API 请求，所以没有必要把它们提升到路由层。两者由 `TanStackDataTable` 内部唯一维护；业务层只通过列选项 render prop 读取列列表并发出显隐意图，不保存第二份 visibility state。

### 6.3 页码转换

当前用户管理 URL/API 使用从 **1 开始** 的页码，而 TanStack Table 的分页状态使用从 **0 开始** 的 `pageIndex`。

必须在 `TanStackDataTable` 适配层统一转换：

- 页面传入 `page: 1`，内部对应 `pageIndex: 0`；
- 内部请求跳到下一页时，回调页面的页码为 `pageIndex + 1`；
- 分页器展示的仍然是用户熟悉的 1、2、3……。

禁止在多个业务组件里各自转换，避免出现第一页/第二页错位。

### 6.4 查询条件变化时清理选择

沿用当前 `selectionKey` 思路。搜索、状态、页码等导致数据集合或当前页变化时，选择状态必须按约定失效，不能把上一页勾选的用户带到新页面。

`TanStackDataTable` 提供统一的 `resetKey` 或等价机制。用户管理继续生成能代表当前选择范围的 key，并由新组件负责清理内部 rowSelection。

选择只覆盖当前页，不做跨页保留。批量操作获取的用户也必须来自当前页数据，且再次过滤 `role === 'user'`，不能只依赖 UI 禁用复选框。

## 7. TanStack Table V9 接入原则

### 7.1 版本和 API

本计划按 V9 稳定版设计。实施时使用当前 registry 的稳定版本，并在依赖和 lockfile 中锁定实际解析结果。

V9 与 V8 的关键区别：

- 使用 `useTable`，不是旧版 `useReactTable`；
- 通过 `tableFeatures(...)` 或明确的 feature 组合注册需要的能力；
- 只引入项目当前需要的能力，不为未来可能用到的功能一次性启用全部模块；
- 按 V9 官方文档使用新的状态和 feature API，不照搬 V8 的类型或 API 名称。

### 7.2 第一阶段实际需要的能力

- V9 内置 Core：基础行列模型，不额外注册客户端排序/筛选/分页计算模型。
- `rowSelectionFeature`：当前页行选择。
- `columnVisibilityFeature`：列显示/隐藏。
- `rowPaginationFeature`：提供受控分页状态和分页 API；**不注册 `createPaginatedRowModel()`**。

第一阶段不注册 `columnFilteringFeature`、`globalFilteringFeature` 或排序 feature，也不建立 table 内部 filter/sorting 状态。用户管理的关键字与状态筛选继续只由 Router Search Params 和 TanStack Query 管理。未来某个列表确实需要排序或表内筛选时，再单独评估并按需注册对应 feature。

### 7.3 服务端分页与客户端计算边界

用户管理的数据已经由后端按页返回。因此：

- 必须设置 `manualPagination: true`；
- 只注册 `rowPaginationFeature`，不注册 `createPaginatedRowModel()`；
- 将后端返回的 `totalPages` 传为 `pageCount`（若接口只有总记录数，则传 `rowCount`，二者按真实响应字段择一，不重复推算）；
- 不再对当前 20 条记录进行第二次分页；
- 不把当前页的 20 条用户拿来做“全体用户排序”；
- 用户管理目前没有后端排序参数，因此不展示可点击排序表头。

分页状态由路由/页面受控传入，内部统一映射为 `{ pageIndex: page - 1, pageSize: 20 }`，翻页回调再转换回 1-based。`manualPagination` 在 V9 下默认关闭自动 pageIndex reset；仍显式设置 `autoResetPageIndex: false`，并由现有路由/页面在搜索、状态变化时主动回第一页。数据刷新、Mutation 成功或 Query 缓存更新不得无故把当前页重置为第一页。`totalPages === 0`、`total === 0` 和空列表时，沿用现有隐藏分页器规则；越界页继续由现有页面/API 错误处理逻辑解决。

本次新入口不实现排序状态，也不注册排序 feature。未来列表确实需要服务端排序时，再新增明确的受控 sorting 契约，由页面映射到后端实际支持的参数；没有 API 支持的排序不能伪装成全量排序。

### 7.4 V9 行选择实现约定

- 设置 `enableRowRangeSelection: false`，明确关闭 Shift 范围选择。
- 设置 `enableRowSelection: row => row.original.role === 'user'`，管理员行不可选择。
- 当前页全选使用 V9 当前页选择 API；官方 V9 API 定义为选择当前页可选择的行，实施时仍需用“普通用户 + 管理员混合行”的测试验证不会选中管理员。
- 表头 checked 使用 `getIsAllPageRowsSelected()`；indeterminate 使用 `getIsSomePageRowsSelected() && !getIsAllPageRowsSelected()`。V9 的 `getIsSomePageRowsSelected()` 表示“至少有一行选中”，不是“部分选中”。
- 若 V9 的全选 API 在实际集成中未按 `enableRowSelection` 跳过管理员，表头 handler 必须改为显式遍历当前页可选行后调用 `row.toggleSelected()`，不能接受错误选择。
- 行 checkbox 使用 `row.getCanSelect()` 控制 disabled；普通行切换可使用 `row.toggleSelected()` 或已关闭范围选择的 handler。
- 批量操作向业务层交付数据前，再按 `role === 'user'` 过滤一次。

以上约定以 V9 官方迁移指南和 Row Selection API 为依据，不沿用 V8 的半选语义。

## 8. 用户管理迁移后的具体行为

### 8.1 列定义

用户管理列仍然是：

1. 选择列；
2. 用户信息（头像、显示名称、用户名）；
3. 邮箱；
4. 角色；
5. 状态；
6. 创建时间；
7. 更新时间（默认隐藏，可显示/隐藏）；
8. 行操作菜单。

列定义只负责描述列的 ID、标题、单元格渲染、是否允许隐藏和初始可见性。复选框列和操作列属于显示列，不应被用户随意隐藏。

### 8.2 行选择和批量操作

`TanStackDataTable` 负责：

- 每行 checkbox 的选中状态；
- 表头全选 checkbox 的选中/半选/未选状态；
- 只选择当前页；
- 根据 `canSelectRow` 判断用户行是否允许选择；
- 暴露当前页选中的原始用户数据；
- 清空选择；
- 在 `resetKey` 改变时重置选择。

用户管理继续负责：

- 将选中用户转换成 ID；
- 打开批量状态修改弹窗；
- 打开批量删除弹窗；
- 执行已有 Mutation；
- 成功后清空选择并刷新数据；
- 批量操作按钮和业务确认内容。

通用 DataTable 不知道什么叫“封禁用户”或“批量删除用户”。

### 8.3 列显示选项

保留现有 `DataTableViewOptions` 外观和 props。`TanStackDataTable` 通过 `renderColumnOptions` 提供 `{ columns, onColumnVisibilityChange }`，业务页面只负责把它交给 `DataTableViewOptions` 渲染；列可见性状态仍只有新表格内部这一份，UsersTable 不再自行维护 visibility。

更新时间默认隐藏必须通过统一列配置表达，不能通过额外的条件 JSX 重复控制。

### 8.4 分页

保留现有分页器的样式、摘要文案和交互习惯：

- 仍显示当前页、总页数和总用户数；
- 仍由后端分页数据决定页数；
- 首页、上一页、下一页、末页的禁用状态准确；
- 无数据时按当前页面既有规则隐藏分页器；
- `TanStackDataTable` 统一处理 0-based 与 1-based 页码转换。

### 8.5 搜索和状态筛选

搜索框和状态下拉目前位于 `users-page.tsx`，不是 `users-table.tsx`。本次不强行把它们搬进 DataTable。

本次不建立 TanStack Table 的 Column Filters 或 Global Filter 状态。搜索关键字和状态筛选继续只有 Router Search Params 这一份状态来源，TanStack Query 只根据这些参数请求后端数据。

映射关系：

- 关键字输入 → 页面维护搜索值 → 300ms 防抖 → 现有 URL search 更新 → Query Hook → 现有 API keyword 参数；
- 状态下拉 → 对应的筛选值 → 页面更新 URL search → Query Hook → 现有 API status 参数；
- 清除任一筛选条件 → 回到第一页；
- 筛选状态改变不能导致 DataTable 在浏览器里只筛当前 20 条数据，真正的数据过滤仍由后端完成。

因此不会把 URL 筛选条件复制进表格内部，也不会在当前页 20 条数据上执行客户端过滤。

## 9. 预计实施阶段

### 阶段 0：实施前基线与契约核对

目标：确认现有代码和测试基线，避免迁移时遗漏现有行为。

步骤：

1. 确认当前分支、工作区状态和依赖锁文件；当前基线提交为 `9dc8a3e8fe0c35fa416a29c2a47c50a64a441afc`，分支为 `development`。
2. 当前工作区唯一未跟踪文件是本计划本身。实施前由用户决定将计划单独提交，或保留为未跟踪文档；不得把它误认为源码改动，也不得要求在未处理它的情况下工作区必须完全 clean。
3. 重新读取 DataTable、基础 Table、UsersTable、UsersPage、用户列表 Query 和路由相关实现。
4. 盘点用户管理列、空状态、分页、选择、批量操作和行操作的当前行为。
5. 记录用户管理路由的 page/search/status 参数规则。
6. 确认后端列表接口的分页参数、筛选参数和返回字段；不新增接口需求。
7. 盘点现有 DataTable 组件测试和用户管理测试。
8. 确认 V9 当前稳定版本及所需 feature API。
9. 复核 `docs/standards/data-table-ui-components.md` 与 `docs/standards/state-management.md`，形成规范变更对照表。

交付结果：

- 一份实施基线清单；
- 明确哪些旧组件可原样复用，哪些只需调整接线；
- 不改源码、不安装依赖。

### 阶段 A：安装 V9 并建立统一核心

目标：先搭好可被业务使用的表格底层，不迁移用户页面；同步完成规范文档变更，避免代码与规范长期冲突。

步骤：

1. 安装 `@tanstack/react-table` 的 V9 稳定版本。
2. 使用当前包管理器更新 `package.json` 和 `pnpm-lock.yaml`。
3. 建立项目自己的 TanStackDataTable 类型，不让业务组件直接依赖 TanStack 的复杂类型。
4. 实现 V9 feature 组合，明确只包含当前需要的能力。
5. 新增 `TanStackDataTable` 主组件和内部渲染层；旧 `DataTable`、`DataTableHeader`、`DataTableBody` 等 children 组合 API 保持原样。
6. 让新入口继续使用 `src/components/ui/table.tsx` 输出真实 HTML 表格。
7. 接入统一的行 ID、列定义、列可见性、行选择和服务端分页状态，并由新组件内部统一渲染 `DataTablePagination` 和 `DataTableBulkActions`。
8. 在 `index.ts` 新增 `TanStackDataTable` 公共导出，不覆盖旧导出、不修改旧组件 props。
9. 同步更新 `docs/standards/data-table-ui-components.md` 和 `docs/standards/state-management.md`：记录新旧两种入口的职责边界、状态归属、兼容约定和列显隐/选择单一状态来源。
10. 为新核心增加独立单元测试。

阶段验收：

- 可以用最小测试数据渲染表格；
- 列定义能正确渲染表头和单元格；
- 列隐藏能正确影响表头和单元格；
- 行选择和半选状态正确；
- 传入服务端分页数据时不会二次分页；
- 业务调用方不需要直接配置 V9 features。
- 现有 `SessionsTable` 不修改即可通过类型检查；旧 `DataTable` 及分页、列显隐、排序、批量操作、行操作组件的 props/children API 保持兼容。
- `data-table-ui-components.md` 与 `state-management.md` 已按本次架构变更更新，后续阶段实现与该规范一致。

### 阶段 B：统一分页、列菜单和选择 UI 接线

目标：为新入口提供必要的 UI 适配，但不改变旧组件 API，避免影响尚未迁移的会话管理页。

步骤：

1. `DataTablePagination` 保持 `currentPage / totalPages / onPageChange` 原 API；新入口只在调用处把受控分页状态适配成这些属性。
2. 保留现有页码窗口、摘要和禁用样式。
3. `DataTableViewOptions` 保持 `columns / onColumnVisibilityChange` 原 API；新入口通过 `renderColumnOptions` 把内部唯一的 visibility 状态映射成它所需的 props。
4. `renderColumnOptions` 是唯一列菜单状态通道：DataTable 内部持有 visibility；业务层只负责放置菜单，不得创建第二份 visibility state。
5. 统一全选、半选、单行选择、不可选行的 checkbox 连接。
6. 明确选择范围仅为当前页。
7. 统一 `resetKey` 变化后的选择清理行为。
8. `DataTableBulkActions`、`DataTableRowActions`、`DataTableColumnHeader` 保持现有 props 和 children API。

阶段验收：

- 现有 UI 组件测试仍通过；
- 会话管理页面及其页面测试不因共享组件变更而失败；
- `TanStackDataTable` 不再要求业务组件自己计算全选/半选；
- 不可选行不会进入选中数据；
- 列隐藏不会造成表头和行单元格数量不一致。

### 阶段 C：迁移用户管理表格

目标：让 UsersTable 真正使用新的 `TanStackDataTable`。

步骤：

1. 定义用户管理列，迁移用户信息、邮箱、角色、状态、时间和操作菜单的单元格内容。
2. 将 `updatedAt` 默认隐藏迁移为列配置。
3. 将用户 ID 设置为稳定行 ID。
4. 配置 `role === 'user'` 才能选择的业务规则。
5. 将原来的 selection Set 及全选/半选计算迁移到 `TanStackDataTable`。
6. 使用 selection reset key，保持切换页码、搜索、状态后的选择失效行为。
7. 将 `TanStackDataTable` 返回的当前页已选用户交给原来的批量状态修改和批量删除逻辑。
8. 保留现有行操作菜单及其所有业务回调。
9. 使用统一分页能力连接当前后端页码和 `totalPages`。
10. 删除迁移后不再需要的手写表格 JSX、重复 selection 计算和列可见性状态。
11. 保留现有空状态文案、列宽、最小表格宽度、横向滚动和行高等外观。
12. 检查业务组件是否还在直接使用 TanStack Table 类型；如有，应继续通过项目类型封装隐藏。

阶段验收：

- 用户管理页面视觉和原有操作一致；
- 管理员行不能选择；
- 普通用户可以单独选择和当前页全选；
- 批量操作只作用于当前页选中的普通用户；
- 更新时间可显示/隐藏且默认隐藏；
- 分页、搜索、状态筛选、路由 URL 和 API 请求均保持原行为；
- 无新增客户端假排序。

### 阶段 D：回归测试与质量检查

目标：确保迁移没有破坏用户管理和既有 UI。

步骤：

1. 补齐 `TanStackDataTable` 核心单测。
2. 补齐用户管理表格行为测试。
3. 测试搜索、状态筛选和分页状态改变时的选择重置。
4. 测试当前页选择、管理员不可选、全选/半选/清空。
5. 测试列显示隐藏和默认列状态。
6. 测试空数据、加载中、错误状态与原页面的衔接。
7. 测试批量操作弹窗仍收到正确用户 ID。
8. 测试分页 1-based / 0-based 转换。
9. 运行格式、Lint、TypeScript、全部 Vitest、API 生成文件检查和生产构建。
10. 检查最终 diff，确认只改动计划范围内的文件。

阶段验收：

- 所有新增和现有相关测试通过；
- `pnpm check` 通过；
- `pnpm build` 通过；
- 用户管理关键行为无回归；
- 没有修改 Backend、Consumer 或其他项目。

### 阶段 E：整理与交付

步骤：

1. 清理迁移后不再使用的旧状态和重复辅助函数。
2. 检查公共导出，避免把底层 TanStack 类型泄漏给业务。
3. 复核 `docs/standards/data-table-ui-components.md` 与阶段 A 更新后的规范内容是否与最终实现一致，补齐 TanStackDataTable 的最终使用方式和兼容边界。
4. 复核 `docs/standards/state-management.md` 与最终实现是否一致，确认表格状态归属、禁止重复状态和全局 Store 的约定没有偏差。
5. 补充 TanStackDataTable 简短使用说明或类型注释，说明服务端分页、选择和列定义的使用方式。
6. 汇总新增文件、修改文件、依赖变化、测试结果和剩余事项。
7. 等待用户确认后再考虑迁移下一张表格。

## 10. 测试矩阵

| 测试范围       | 场景                               | 预期结果                                                                |
| -------------- | ---------------------------------- | ----------------------------------------------------------------------- |
| 基础渲染       | 传入数据和列定义                   | 表头、单元格正确显示                                                    |
| 稳定行 ID      | 数据顺序变化                       | 选择不会错误落到其他行                                                  |
| 当前页选择     | 勾选一个普通用户                   | 只选中该用户                                                            |
| 不可选行       | 勾选管理员                         | checkbox 禁用，不能进入选中集合                                         |
| 当前页全选     | 页面有普通用户和管理员             | 只选普通用户                                                            |
| Shift 范围选择 | 按住 Shift 切换行                  | 不产生范围选择，只切换当前行                                            |
| 半选状态       | 只选择部分普通用户                 | 表头显示半选；全选后半选状态清除                                        |
| 全选状态       | 当前页所有可选用户已选中           | 表头显示 checked，不能因 V9 some-page 语义而继续显示 indeterminate      |
| 清空选择       | 点击清除                           | 所有当前页选择清空                                                      |
| 查询切换       | page/search/status 变化            | 旧选择失效                                                              |
| 列显示         | 显示更新时间                       | 对应表头和单元格同时出现                                                |
| 默认列         | 首次进入用户管理                   | 更新时间默认隐藏                                                        |
| 分页转换       | URL page=1                         | 内部 pageIndex=0                                                        |
| 翻页转换       | 内部进入下一页                     | 页面回调 page=2                                                         |
| 服务端分页     | 后端返回 20 条和总页数             | `manualPagination: true`，按 `pageCount` 告知总页数，不对当前页再次分页 |
| 自动重置       | Query 刷新当前页数据               | 不自动跳回第一页；筛选变化仍由 Router 主动设为第一页                    |
| 空分页         | `totalPages=0` 或 `total=0`        | 沿用现有规则隐藏分页器                                                  |
| 旧页面兼容     | SessionsTable 继续使用旧 DataTable | 无需改业务源码，类型与页面测试通过                                      |
| 空数据         | 当前筛选无结果                     | 空状态显示正确                                                          |
| 批量状态       | 选择普通用户后执行                 | 传递正确的用户 ID                                                       |
| 批量删除       | 选择普通用户后执行                 | 传递正确的用户 ID                                                       |
| 行操作         | 查看/编辑/重置密码/状态/删除       | 原回调行为不变                                                          |
| 搜索防抖       | 连续输入                           | 仍按 300ms 防抖后更新查询                                               |
| 状态筛选       | 选择 active/banned/disabled        | URL 和 API 参数正确                                                     |
| 无排序 API     | 用户管理表头                       | 不显示虚假的排序交互                                                    |

## 11. 风险与处理办法

### 风险 1：新旧 DataTable API 冲突

处理：

- 旧 `DataTable` 保留结构组合 children API；
- 新增 `TanStackDataTable`，不让一个组件名称同时承载两套不兼容 Props；
- 保持旧分页、列显隐、排序、批量操作和行操作组件 API 不变；
- 阶段 A 必须验证 `SessionsTable` 无需修改即可通过类型检查与相关测试。

### 风险 2：V9 API 与旧示例不同

处理：

- 以 V9 官方文档为准；
- 不使用 V8 的 `useReactTable` 和旧 feature 配置；
- 先用最小表格测试验证，再做业务迁移。

### 风险 3：TanStack Table 与 TanStack Query 职责混淆

处理：

- Query 继续请求和缓存；
- Table 只接收已经请求到的数据并维护表格模型；
- 不在 DataTable 内部发请求，也不把 Query Hook 搬进通用组件。

### 风险 4：服务端分页被误做成客户端分页

处理：

- 明确开启服务端分页模式；
- 总数来自 API；
- 不对当前页数据二次分页；
- 所有 URL/API 页码转换只在适配层进行。

### 风险 5：选择状态在切页后残留

处理：

- 使用稳定的用户 ID；
- 使用 reset key 清理选择；
- 只允许当前页选择；
- 批量操作前再按业务规则过滤。

### 风险 6：通用组件变得过于复杂

处理：

- 只抽象本次确实重复的表格能力；
- 业务操作通过 children/render props 注入；
- 不让通用层知道用户、会话等业务实体；
- 不创建不必要的全局 Context 或插件机制。

### 风险 7：视觉迁移造成细节回归

处理：

- 保留基础 Table 和现有 UI 组件；
- 迁移前记录列宽、最小宽度、空状态、分页和工具栏表现；
- 通过测试和浏览器检查确认视觉没有明显变化。

## 12. 文件范围预估

### 预计修改

- `package.json`
- `pnpm-lock.yaml`
- `src/components/ui/data-table/**`（新增 TanStackDataTable 文件；旧组件 API 不变）
- `src/features/admin/users/components/users-table.tsx`
- `docs/standards/data-table-ui-components.md`（在阶段 A 更新：明确旧结构组合 API 与新 TanStackDataTable 引擎入口并存的职责边界，阶段 E 最终校订）
- `docs/standards/state-management.md`（在阶段 A 更新：现有规范尚未明确表格状态归属，补充 URL 查询状态由 Router 管理、纯展示状态由 TanStackDataTable 实例内部管理，不建立全局 Store 或第二份状态，阶段 E 最终校订）
- 新增 `src/components/ui/data-table/tanstack-data-table*.test.tsx` 测试文件；保留并运行 `src/components/ui/data-table/*.test.tsx` 现有测试
- 用户管理表格测试：优先在现有 `src/features/admin/users/pages/users-page.test.tsx` 中覆盖；如阶段 0 判断需要独立测试文件，再新增 `src/features/admin/users/components/users-table.test.tsx`，不重复建立两套测试
- 回归覆盖 `src/features/account/sessions/pages/account-sessions-page.test.tsx`（证明旧共享 API 兼容）

### 视实现需要少量修改

- `src/features/admin/users/pages/users-page.tsx`
- `src/features/admin/users/api/users-queries.ts`
- `src/routes/_authenticated/users/index.tsx`

上述三个页面/请求/路由文件原则上只核对和复用现有行为；如果不需要改，不要为了“统一”而改。

### 明确不修改

- Backend 项目；
- Consumer 项目；
- 用户管理 API 契约；
- 其他业务表格；
- 旧 `DataTable` 和现有功能子组件的公开 API（本次只新增入口，不破坏旧入口）；
- 与 DataTable 无关的 UI 组件和页面。

## 13. 回滚策略

- 迁移前确认基线提交为 `9dc8a3e8fe0c35fa416a29c2a47c50a64a441afc`，并核对工作区状态。当前唯一未跟踪文件为本计划；是否单独提交由用户决定，不能把它误算为源码变更。
- 依赖变更、规范更新、TanStackDataTable 核心建设和用户管理迁移分阶段提交，避免所有修改混在一个巨大提交中。
- 用户管理迁移完成前，保留旧实现的可回退提交边界。
- 如果新 TanStackDataTable 核心验证失败，先回退新入口或用户表格迁移，不修改旧 DataTable API，也不修改后端接口来迁就前端。
- 不删除旧 UI 组件，直到确认没有其他页面依赖且用户批准清理。

## 14. 当时的最终验收标准（历史记录）

以下为计划当时确定的验收清单，保留原始状态；后续 Sessions 迁移与旧 DataTable 移除见 [旧 DataTable children API 收敛与移除计划](legacy-data-table-removal-plan.md)。

- [ ] 项目安装并使用 TanStack Table V9 稳定版。
- [ ] 新增独立 `TanStackDataTable` 入口，旧 `DataTable` children API 和所有既有子组件 API 保持兼容。
- [ ] `SessionsTable` 不迁移、不修改，并通过 TypeScript 与相关页面测试。
- [ ] 统一 DataTable 已封装底层 API，业务页面不需要直接操作 V9 实例。
- [ ] 原有 Shadcn Table 视觉层继续工作。
- [ ] 用户管理已通过统一 DataTable 渲染。
- [ ] 用户管理列内容、默认可见性和操作菜单保持一致。
- [ ] 当前页选择、管理员不可选、批量操作规则完全保留。
- [ ] 分页、搜索、状态筛选和 URL 行为完全保留。
- [ ] 没有虚构用户管理的服务端排序。
- [ ] `TanStackDataTable` 核心和用户管理测试覆盖关键行为。
- [ ] `src/features/admin/users/pages/users-page.test.tsx` 回归通过。
- [ ] `src/features/account/sessions/pages/account-sessions-page.test.tsx` 回归通过，证明旧共享 API 兼容。
- [ ] 格式、Lint、类型检查、测试、API 检查和构建全部通过。
- [ ] 没有修改 Backend、Consumer 或无关业务页面。
- [ ] `data-table-ui-components.md` 已更新，明确新旧 DataTable 两种入口的职责与兼容边界。
- [ ] `state-management.md` 已更新，明确表格状态归属与禁止重复状态的规则。
- [ ] 最终变更清单和验证结果已交付。

---

## 15. 本计划的执行边界

本文件目前只是供审查的计划。**在用户明确批准之前，不安装依赖、不修改任何源码、不执行迁移。**

用户审查时，重点确认：

1. 是否同意以 TanStack Table V9 作为统一表格底层；
2. 是否同意先建设通用 DataTable，再迁移用户管理；
3. 是否同意本次只迁移用户管理，其他表格留待后续；
4. 是否接受本计划明确保留现有 UI、API、路由和业务行为的边界。
5. 是否批准同步调整 `data-table-ui-components.md` 与 `state-management.md`，把原来“业务页面维护选择/列显隐状态”的规范正式改为新旧两种表格入口各自有明确边界的规范。

用户批准后，再按阶段 0 → A → B → C → D → E 执行；每个阶段完成后先核对结果，再进入下一阶段。
