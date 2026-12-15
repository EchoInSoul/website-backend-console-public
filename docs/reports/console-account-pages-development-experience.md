# Console 账户相关页面开发经验

> 日期：2026-12-14
>
> 状态：经验总结（保留历史实现记录）；当前实现状态见顶部 2026-12-16 更新
>
> 适用范围：`src/features/account/` 下的个人资料、账户安全、会话管理页面，以及对应的 `/account/*` 路由

## 1. 背景

本轮在 Console 前端完成了三个账户相关页面的 UI：

| 页面     | 路由                | Feature 目录                    |
| -------- | ------------------- | ------------------------------- |
| 个人资料 | `/account/profile`  | `src/features/account/profile`  |
| 账户安全 | `/account/security` | `src/features/account/security` |
| 会话管理 | `/account/sessions` | `src/features/account/sessions` |

三个页面在 2026-12-14 初次实现时都只做 UI 占位：使用静态示例数据、本地状态和 Toast 提示，不调用后端接口，不修改真实账户数据。

> 2026-12-15 更新：个人资料页顶部 Header 已接入真实当前用户与当前用户会话数据；下方资料编辑表单、账户安全页和会话管理页仍保持 UI 占位。接入边界见 [Account / Profile Header 真实数据接入计划](../plans/account-profile-real-data-integration-plan.md)。
>
> 2026-12-15 追加：个人资料页昵称改为「文本展示 + 铅笔按钮 + 通用弹窗」编辑，此前常驻输入框与脏保存实现已移除；设置页标题、描述与底部间距收口到 Settings 组件；经验见 2.12、2.13。
>
> 2026-12-16 更新：个人资料页已接入真实资料/头像/昵称接口；会话管理页已接入真实会话列表、单会话撤销和批量撤销接口；账户安全页的邮箱/密码修改仍为 UI 演示（未接后端保存接口）。表格已统一迁移到 `TanStackDataTable`（TanStack Table V9），旧 children 组合式 `DataTable` API 已移除。

本文记录本轮实施中形成的做法和踩过的边界，后续同类页面可以直接沿用。

## 2. 核心经验

### 2.1 先确认范围：UI 占位不等于接通接口

> 本节保留 2026-12-14 当时的实现背景与经验；账户页当前真实接口接入状态见顶部 2026-12-16 更新。

用户多次强调“只做 UI”。这类页面的正确边界是：

- 可以查看现有 OpenAPI / 生成客户端，确认后端是否支持，但**不因为接口存在就擅自接入**。
- 表单提交只做本地校验和 UI 反馈，例如 `toast.info('当前为 UI 演示，尚未接入保存接口。')`。
- 不模拟真实成功：不清除列表行、不修改本地“用户数据”、不提示“修改成功”。
- 后端事实需要单独核对，本轮确认过：
  - 当前没有自助修改邮箱接口；
  - 修改密码接口存在，但会撤销所有会话并清除 Cookie；
  - 当前用户会话列表/单条撤销接口存在，但没有“撤销其他所有会话”接口。

这些事实只作为是否接接口的依据，不影响 UI 占位实现。

### 2.2 优先复用现有组件，不造轮子

账户页面的组件选择顺序：

1. **设置类页面**：使用 `#/components/ui/settings` 公共入口导出的 `SettingsPageHeader`、`SettingsGroup`、`SettingsCard`、`SettingsCardContent`、`SettingsRow` 系列。不要自己写设置列表、分隔线和响应式布局。
2. **表单类弹窗**：复用 `DialogFrame`，内部组合 `Form`、`FormField`、`FormItem`、`FormLabel`、`FormControl`、`Input`、`Button`；校验用 `react-hook-form` + `zod`。
3. **危险操作确认**：复用 `ConfirmDialog`，不要为确认动作再写 AlertDialog 或 Dialog。
4. **数据列表**：复用 `TanStackDataTable` 和 `TableToolbar`，调用方只提供列定义、业务数据和业务回调；旧 `DataTable` children 组合 API 已移除。
5. **反馈**：使用全局已挂载的 `sonner` Toast。

反面做法：在 `SettingsRow` 内嵌表单、使用 ConfirmDialog 承载编辑表单、复制一份 Dialog 基础组件、把业务组件放进 `components/ui`。

### 2.3 参照项目时做的是“组件映射”，不是整段复制

会话管理 UI 参照了同级目录 `shadcn-admin` 的会话页。移植时需要做映射：

| 参照项目                | Console 当前项目                               |
| ----------------------- | ---------------------------------------------- |
| Radix 图标              | Lucide 图标                                    |
| `LongText` + `Popover`  | `truncate` + `title`                           |
| `Badge` 计数            | 纯文字                                         |
| TanStack Table `column` | `TanStackDataTable` 项目列定义与单元格渲染函数 |
| `useLocaleText()`       | `useTranslation()`                             |

目标是把布局、层级和交互方式搬过来，同时遵守当前项目的组件 API 和目录规范。

### 2.4 路由只做声明，页面属于 Feature

文件路由保持很薄：

```tsx
export const Route = createFileRoute('/_authenticated/account/security')({
  component: AccountSecurityPage,
})
```

规则：

- 路由文件不写页面实现。
- 页面放在 Feature 中，只通过 Feature 根 `index.ts` 暴露。
- `src/routeTree.gen.ts` 由构建生成，禁止手工修改。
- 路径别名只用 `#/`，不使用 `@/`。

本轮验证过：新增路由文件后执行 `pnpm build` 会重新生成路由树；仅替换路由组件不会改变路由树。

### 2.5 账户类 Feature 采用嵌套分组

三个账户 Feature 最终整理为：

```text
src/features/account/
├── profile/
├── security/
└── sessions/
```

注意事项：

- 路由导入改为 `#/features/account/profile` 等嵌套公共出口。
- 架构守卫 `eslint.architecture.js` 需要允许 `src/features/*/*/index.ts` 作为公共出口，否则会把嵌套后的 `index.ts` 误判为深层导入。
- 该例外只放开 `index.ts`，其他深层文件仍然禁止跨 Feature 导入。

如果后续继续增加账户子功能，应放在 `features/account/<name>/`，而不是在 `features/` 根目录再平铺一个 `account-xxx`。

### 2.6 国际化要保持成对更新

`layout.nav.security`、`layout.nav.sessions` 这类导航文案必须在 `en.json` 和 `zh-CN.json` 同时新增/修改，键名和插值占位符必须一致。`locales.test.ts` 会以中文为基线校验。

另外，导航文案和页面标题应统一。本轮把「会话」统一成「会话管理 / Session Management」，同时修改页面 h1 和相关测试。

### 2.7 无障碍细节：h1 不要重复

Profile 页曾采用“h1 sr-only + 左侧同名文本块”的组合，这在 Profile 没有问题，因为左侧显示的是用户名。账户安全页如果照搬，会让屏幕阅读器读两次“账户安全”。

正确做法：让 h1 直接可见，左侧不再放同名文本。页面上同名文本只出现一次。

### 2.8 页面文案要按确认结果收敛

用户明确要求过：

- 邮箱/密码行只保留一句描述；
- 分组标题下不要额外小字描述；
- 不要在设置行里塞状态徽章、修改时间等额外内容。

当需求是 UI 占位时，文案宜少不宜多；“不要添油加醋”比补全信息更重要。

### 2.9 测试需要随页面状态更新

- 新增页面时补页面/交互测试：渲染结构、弹窗打开、表单校验、取消、Toast 提示。
- 占位页替换为真实 UI 后，原集成测试里断言 `outlet-route-marker` 的地方要改成断言新页面标题和内容。
- 路由注册测试、侧边栏激活测试可以保留，但文案变化时要同步断言。
- 完成后执行 `pnpm check`；涉及路由文件/目录调整时再执行 `pnpm build`。

### 2.10 Git 习惯

- 在 `development` 分支工作；未经明确授权不建分支、不 push。
- 用户要求“一次性提交”时，先 `git status` / `git diff` 复核，再一次性提交。
- 提交信息使用中文，说明 UI 范围、组件复用和测试更新。

### 2.11 账户 Header 接入真实数据后的边界

- 当前用户信息复用 Auth 的 `currentUserQueryOptions`，不另建当前用户 Query；Sessions 摘要查询使用独立 Account Query Key，并把 `userId` 放入 Key 以隔离账户缓存。
- Sessions Query 以当前用户 Query 的 `isSuccess` 为启用条件，不能只看 `data?.id`：成功后的 refetch 失败会保留旧 data。
- 用户私有 Query 清理由 `src/integrations/auth/user-private-queries.ts` 统一登记，登出成功和 `AuthSessionBridge` 认证失效回调入口顶部都执行 `clearUserPrivateQueries()`。
- 头像 URL 先 `trim()`，再通过 `resolveStorageUrl()` 解析到 API origin；无头像或加载失败时使用 `AvatarFallback`。
- 相对时间展示使用独立的 `formatRelativeSessionTime()`，不修改会话表格的 `formatSessionTimestamp()`。

### 2.12 设置页标题、描述与间距由组件统一接管

2026-12-15 收口 `SettingsPageHeader` / `SettingsGroup` 的职责，页面不再用零散的工具类拼间距或覆盖标题样式：

- `SettingsPageHeader` 根据左右插槽是否实际有内容自动设置底部间距：有左/右插槽用 `mb-14`（56px），都没有用 `mb-8`（32px）。页面不再在下方 `SettingsGroup` 上写 `mt-14` / `mt-8`，也不在页面容器上用 `gap-*` 兼职 Header 留白。
- `SettingsPageHeader` 同时负责标题和副标题：`title` 渲染 h1，`description` 渲染 `text-sm text-muted-foreground` 的副标题；`titleSrOnly` 显式隐藏 h1（保留无障碍语义），替代 `[&>h1]:sr-only` 这类 CSS 选择器 hack。
- 左右插槽容器按实际内容分别渲染（只传 right 时不再生成空 left 容器；只有 right 时布局右对齐），不会让空插槽撑出多余节点。
- `SettingsGroup` 统一负责分组标题的视觉（`text-lg font-medium text-foreground select-none`）和描述；页面只传纯文本 `title`，不再传 `<span className="...">` 覆盖字号/字重/不可选中。
- `SettingsCardTitle`、`SettingsRowTitle`、`SettingsGroup` h2、`SettingsPageHeader` h1 都在组件层默认 `select-none`；Description 类组件保持可选中的默认行为。

经验：

- 布局职责放到组件后，页面只关心内容与插槽；以后新增设置页只需传 title/description/slots，间距和标题样式自动一致。
- 标题相关的全局默认（字重、select-none）变更只影响实际使用该组件的页面；改动前先查全仓调用方，确认没有第三方页面被误改。
- `hasSlotContent` 当前按 prop 是否有值判断，不是按实际渲染结果判断。若将来传入"渲染为 null 的组件"作插槽，会被视为有内容。当前三个账户页不触发，保持与 `SettingsPageHeaderLeft/Right` 同类判断一致即可。

### 2.13 昵称编辑器：文本展示 + 铅笔按钮 + 通用弹窗（2026-12-15 最终形态）

- 昵称行右侧只展示当前昵称文本 + 铅笔图标按钮（`Button` ghost + `Pencil`，项目 `Tooltip` 与 `aria-label` 均为「编辑昵称」，悬浮有 hover 背景）；无用户时显示「加载中… / 暂不可用」占位且不渲染编辑按钮。
- 点击铅笔打开项目通用 `DialogFrame` 弹窗（标题「编辑昵称」），输入框默认当前昵称；表单用 `react-hook-form` + `zodResolver` + `Form/Input`，本地与服务器校验错误都用内联 `FormMessage`；保存复用 `useUpdateNicknameMutation` + `useProfileWriteLock`，成功后 toast 并关闭，取消/关闭不提交。
- 之前尝试过的常驻输入框 / `useUnsavedChanges` 脏保存 / `UnsavedChangesBar` 悬浮保存条方案已全部移除：Hook、组件、测试、`form.unsavedChanges` 文案一并删除；历史计划文档标记为已作废保留。
- 全局 toast 位置在 `AppProviders` 的 `Toaster` 设置；当前使用 Sonner 默认位置（右下角，未配置 `position`）。

### 2.14 清理与汇报/提交的注意事项

- 清理 i18n 孤键时，用完整 key 路径 grep 确认（不能只搜 `edit` / `save` 这类通用名），中英文同步删除，保留仍在用的键。
- `select-none` 这类通用视觉默认加到共享 Title 组件（`SettingsCardTitle` / `SettingsRowTitle` / `SettingsGroup` h2 / `SettingsPageHeader` h1），Description 仍可选中；页面不再用 span 覆盖字号字重。
- 汇报间距/视觉变化必须写明对比基准（HEAD 或上一轮工作区中间态）。示例：账户安全页相对 HEAD 是 80px（`mt-14` + 空 layout 的 `gap-6`）→ 32px（Header `mb-8`）；个人资料页 56px 维持不变；会话管理页统一 32px，同时 h1 从 `font-bold` 收敛为 `font-semibold`、描述统一 `text-sm`。
- 提交信息写清相对 HEAD 的变化；测试断言若绑定类名/DOM 子节点，组件职责调整时同步更新。
- 汇报文件数前先 `git status --short` 核对。

## 3. 推荐实施顺序

后续再做类似账户页面时，按这个顺序推进：

1. 读需求和现有页面，确认只做 UI 还是接接口。
2. 查后端契约，记录“能做/不能做”，但不擅自接入。
3. 选定现有组件：Settings / Form / TanStackDataTable / DialogFrame / ConfirmDialog / Toast。
4. 路由保持薄声明，页面放入对应 Feature 分组。
5. 补 i18n（成对）、导航类型、测试。
6. 运行 `pnpm check`，必要时运行 `pnpm build`。
7. 复核工作区，按用户确认提交。

## 4. 相关文档

- [项目结构规范](../standards/project-structure.md)
- [路由规范](../standards/routing-conventions.md)
- [Settings UI 组件规范](../standards/settings-ui-components.md)
- [表单 UI 组件规范](../standards/form-ui-components.md)
- [表格与 DataTable UI 组件规范](../standards/data-table-ui-components.md)
- [模块边界与依赖规范](../standards/module-boundaries.md)
- [Architecture Guard 设计](../reports/stage-5.5-architecture-guard-design.md)
