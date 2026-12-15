# 旧 DataTable children API 收敛与移除计划

> 文档类型：实施计划（已实施）
>
> 目标项目：`E:\full-stack\console`
>
> 当前基线分支：`development`
>
> 当前基线提交：`90ebc6c`（会话管理迁移与排序规范已完成）
>
> 状态：已实施完成；旧 children 组合式 DataTable API 已移除并通过验证。

---

## 1. 本次要解决什么问题

用户管理、会话管理两张业务表格都已经迁移到 `TanStackDataTable`，旧的 children 组合式表格 API 不再被任何业务页面直接使用。

但 `src/components/ui/data-table/` 中仍保留旧的 `DataTable` children 组合 API，并且新 `TanStackDataTable` 目前还在内部复用这些结构组件和样式组合。直接删除会导致新表格无法渲染，也会丢失现有视觉细节。

本次目标是把旧 children 组合式表格 API 从公共接口和源码中移除，同时让 `TanStackDataTable` 具备独立的表格结构渲染能力，并保留必要的共享 UI 组件。

## 2. 已核对的现状

### 2.1 业务页使用情况

当前业务表格：

- `src/features/admin/users/components/users-table.tsx`
- `src/features/account/sessions/components/sessions-table.tsx`

它们已不再直接使用：

- `DataTable`
- `DataTableHeader`
- `DataTableHeaderRow`
- `DataTableHead`
- `DataTableBody`
- `DataTableRow`
- `DataTableCell`

它们仍然使用以下 UI 能力：

- `DataTableViewOptions`：通过 `renderColumnOptions` 传入 `TanStackDataTable`
- `DataTableRowActions`：作为行操作列内容
- `TanStackDataTable` 及其项目列定义/选择/排序/分页类型

### 2.2 旧结构组件当前唯一消费者

`src/components/ui/data-table/data-table.tsx` 的结构组件当前只被：

- `src/components/ui/data-table/tanstack-data-table.tsx`
- `src/components/ui/data-table/data-table.test.tsx`

引用。

也就是说，业务层已经没有直接消费者，但新表格内部仍依赖它们。

### 2.3 其他旧组件使用情况

- `data-table-pagination.tsx`：仅被 `tanstack-data-table.tsx` 及其测试使用，业务层不直接使用。
- `data-table-bulk-actions.tsx`：仅被 `tanstack-data-table.tsx` 及其测试使用，业务层不直接使用。
- `data-table-column-header.tsx`：仅被 `tanstack-data-table.tsx` 及其测试使用，业务层不直接使用。
- `data-table-view-options.tsx`：业务表格通过 `renderColumnOptions` 直接使用。
- `data-table-row-actions.tsx`：业务列定义直接使用。
- `table-toolbar.tsx`：用户页面工具栏和 `TanStackDataTable` 的列选项工具栏仍在使用。

## 3. 明确不做的事情

本次不修改：

- 后端接口和 OpenAPI；
- 用户管理、会话管理的业务逻辑；
- TanStack Query、Mutation、路由 URL 参数；
- 现有 Shadcn 视觉体系；
- 新表格的列定义 API、选择语义、分页语义、排序语义；
- 业务页面行为。

本次暂不做的额外重构：

- 不把 `DataTablePagination`、`DataTableBulkActions`、`DataTableColumnHeader` 合并进一个巨型文件；
- 不改名 `DataTableViewOptions`、`DataTableRowActions` 以及业务特征目录；
- 不引入新的表格依赖或状态管理方案；
- 不新增其他业务功能。

## 4. 目标结构

### 4.1 `TanStackDataTable` 独立渲染表格结构

把当前从旧 `data-table.tsx` 引用的结构组件和样式组合，收敛到 `TanStackDataTable` 内部的渲染层：

- 保留外层 `data-slot="data-table"` 容器和 `overflow-hidden rounded-md border`；
- 保留基础 `Table` 提供横向滚动容器及原 `tableClassName`；
- 保留各单元格的样式、行高和 hover 行为：
  - 表头：`bg-background px-3 group-hover/row:bg-muted`
  - 表头行：`group/row`
  - 数据行：`group/row h-11`
  - 数据单元格：`bg-background px-3 py-1.5 group-hover/row:bg-muted`
- 保留 `aria-sort` 映射：
  - `asc` → `ascending`
  - `desc` → `descending`
  - `false`（可排序但未激活）→ `none`
  - 不可排序列不输出 `aria-sort`
- 继续复用基础 Table 原语，不重新设计表格标签结构。

实现形式二选一，优先选择改动更小的方案：

1. 直接在 `TanStackDataTable` 内使用 `Table`、`TableHeader`、`TableRow`、`TableHead`、`TableBody`、`TableCell`，并内联对应 class 组合；或
2. 新建 `tanstack-data-table-layout.tsx` 内部文件承载这层结构样式，仅内部使用，不对外导出旧 `DataTableHeader` 等名称。

### 4.2 旧结构 API 字典清理

在 `TanStackDataTable` 完成独立渲染后删除：

- `src/components/ui/data-table/data-table.tsx`
- `src/components/ui/data-table/data-table.test.tsx`
- `src/components/ui/data-table/index.ts` 中的旧结构导出：
  - `DataTable`
  - `DataTableBody`
  - `DataTableCell`
  - `DataTableHead`
  - `DataTableHeader`
  - `DataTableHeaderRow`
  - `DataTableRow`
  - `DataTableHeadSortDirection`

### 4.3 保留的共享 UI 组件

以下文件本次保留，但需要明确它们的归属：

- `data-table-pagination.tsx`：继续作为分页 UI 组件，由 `TanStackDataTable` 内部使用。
- `data-table-bulk-actions.tsx`：继续作为批量操作栏 UI 组件，由 `TanStackDataTable` 内部使用。
- `data-table-column-header.tsx`：继续作为排序表头 UI 组件，由 `TanStackDataTable` 内部使用。
- `data-table-view-options.tsx`：继续供业务页面在 `renderColumnOptions` 中使用。
- `data-table-row-actions.tsx`：继续供业务列定义使用。
- `table-toolbar.tsx`：继续供页面工具栏和 `TanStackDataTable` 列选项工具栏使用。

这些组件后续是否需要改名或迁移目录，留到本次移除完成后再单独评估；本次先保持路径稳定，避免扩大修改范围。

## 5. 预计实施阶段

### 阶段 0：基线和引用审计

1. 确认当前分支、工作区状态和基线提交 `90ebc6c`。
2. 再次 grep 全仓确认业务层没有任何旧 `DataTable` children API 导入。
3. 确认 `data-table.tsx` 只被 `tanstack-data-table.tsx` 和 `data-table.test.tsx` 引用。
4. 记录旧结构组件的 class、`data-slot`、`aria-sort` 和空状态 `colSpan` 行为。
5. 确认现有测试中哪些断言需要迁移到 `tanstack-data-table.test.tsx`。

交付：一份简短基线核对记录，不改源码。

### 阶段 A：让 `TanStackDataTable` 独立渲染表格结构

1. 在 `tanstack-data-table.tsx` 或内部 layout 文件中直接使用基础 `Table` 原语。
2. 复刻旧结构组件的全部 class、`data-slot`、hover、行高和 `aria-sort` 行为。
3. 在 `tanstack-data-table.test.tsx` 增加/迁移 `aria-sort` 映射测试。
4. 运行相关测试和类型检查，确认用户管理、会话管理行为不变。
5. 此时旧 `data-table.tsx` 暂时保留，降低切换风险。

阶段验收：

- `TanStackDataTable` 不再依赖 `data-table.tsx`；
- 表格外层、表头、行、单元格的 styles/class 与之前一致；
- `aria-sort` 映射正确；
- 用户管理、会话管理测试全部通过。

### 阶段 B：移除旧结构 API 和导出

1. 删除 `data-table.tsx` 和 `data-table.test.tsx`。
2. 从 `index.ts` 移除旧结构组件和 `DataTableHeadSortDirection` 导出。
3. 保留其余共享 UI 组件的文件路径与导出。
4. grep 全仓确认没有遗留引用。
5. 更新 `docs/standards/data-table-ui-components.md`，移除旧 children 组合 API 文档，明确新的基础 Table + 共享 UI + `TanStackDataTable` 分层。

阶段验收：

- 旧 children 组合 API 不再存在于源码和公共导出；
- 业务页面和共享 UI 均正常编译；
- 没有遗留旧 `DataTableHeader`、`DataTableBody` 等引用。

### 阶段 C：回归与交付

1. 运行格式、Lint、TypeScript、全量 Vitest、API 生成校验和生产构建。
2. 检查最终 diff，仅包含本计划范围内的文件。
3. 汇总删除文件、修改文件、测试结果和后续可清理项。
4. 等待用户确认后再评估是否继续整理共享 UI 文件命名/目录。

## 6. 测试矩阵

| 范围     | 场景                                  | 预期结果                       |
| -------- | ------------------------------------- | ------------------------------ |
| 基础渲染 | 用户管理、会话管理表格                | 表头、行、单元格、空状态均正常 |
| 样式回归 | 表格外层、行高、hover、单元格         | class 与迁移前一致             |
| 排序语义 | 可排序列 asc/desc/未激活和不可排序列  | `aria-sort` 正确映射           |
| 选择功能 | 会话选择、当前设备排除、用户选择      | 行为不变                       |
| 列显隐   | `ipAddress`、`expiresAt`、`updatedAt` | 行为不变                       |
| 分页     | 服务端分页、空状态隐藏分页            | 行为不变                       |
| 共享组件 | 分页、批量操作、列选项、行操作        | 现有测试通过                   |
| 旧接口   | 全仓搜索旧结构 API                    | 无业务或源码残留引用           |
| 构建     | `pnpm check`、`pnpm build`            | 全部通过                       |

## 7. 风险与处理

### 风险 1：视觉 class 迁移遗漏

处理：

- 以旧 `data-table.tsx` 和当前业务表格实际样式为基准逐项复制；
- `aria-sort` 和 `data-slot` 保持原有 DOM 语义；
- 用现有表格测试和人工检查确认行高、hover、空状态一致。

### 风险 2：测试误删覆盖

处理：

- 删除 `data-table.test.tsx` 前，把 `aria-sort` 测试迁移到 `tanstack-data-table.test.tsx`；
- 其余共享 UI 组件的测试保留。

### 风险 3：误删仍被业务使用的共享 UI

处理：

- 只删除 children 组合式结构 API；
- `DataTableViewOptions`、`DataTableRowActions`、`DataTablePagination`、`DataTableBulkActions`、`DataTableColumnHeader` 保留；
- 删除前再次 grep 引用。

### 风险 4：规范文档与源码不一致

处理：

- 阶段 B 同步更新 `docs/standards/data-table-ui-components.md`；
- 明确哪些是基础 Table、哪些是 `TanStackDataTable` 内部共享 UI、哪些是业务可用的公共 UI。

## 8. 文件范围预估

### 预计修改

- `src/components/ui/data-table/tanstack-data-table.tsx`（或新增内部 layout 文件）
- `src/components/ui/data-table/index.ts`
- `src/components/ui/data-table/tanstack-data-table.test.tsx`
- `docs/standards/data-table-ui-components.md`

### 预计删除

- `src/components/ui/data-table/data-table.tsx`
- `src/components/ui/data-table/data-table.test.tsx`

### 明确保持不动

- 所有业务页面和业务组件（除非引用检查发现实际缺口）
- `src/components/ui/table.tsx`
- `src/components/ui/table-toolbar.tsx`
- 其余共享 UI 组件及测试
- 后端、Consumer 和其他项目

## 9. 回滚策略

- 基线提交 `90ebc6c` 已包含完整的用户管理和会话管理迁移。
- 阶段 A 先让 `TanStackDataTable` 独立渲染并保留旧文件，验证通过后再进入阶段 B 删除。
- 如果视觉或测试回归，直接回退阶段 A 的独立渲染改动，不影响已提交的业务迁移。

## 10. 最终验收标准

- [x] `TanStackDataTable` 不再依赖旧 `data-table.tsx`。
- [x] 旧 children 组合 API `DataTable`、`DataTableHeader`、`DataTableBody`、`DataTableRow`、`DataTableHead`、`DataTableHeaderRow`、`DataTableCell` 已从源码和公共导出移除。
- [x] `DataTableHeadSortDirection` 已从公共导出移除。
- [x] 用户管理、会话管理表格视觉和交互无回归。
- [x] 剩余共享 UI 组件路径稳定、职责清晰。
- [x] `pnpm check` 和 `pnpm build` 全部通过。
- [x] 规范文档已同步更新。
