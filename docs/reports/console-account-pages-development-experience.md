# Console 账户相关页面开发经验

> 日期：2026-12-14
>
> 状态：经验总结，供后续账户模块 UI 占位、组件复用和目录调整参考
>
> 适用范围：`src/features/account/` 下的个人资料、账户安全、会话管理页面，以及对应的 `/account/*` 路由

## 1. 背景

本轮在 Console 前端完成了三个账户相关页面的 UI：

| 页面     | 路由                | Feature 目录                    |
| -------- | ------------------- | ------------------------------- |
| 个人资料 | `/account/profile`  | `src/features/account/profile`  |
| 账户安全 | `/account/security` | `src/features/account/security` |
| 会话管理 | `/account/sessions` | `src/features/account/sessions` |

三个页面当前都只做 UI 占位：使用静态示例数据、本地状态和 Toast 提示，不调用后端接口，不修改真实账户数据。

> 2026-12-15 更新：个人资料页顶部 Header 已接入真实当前用户与当前用户会话数据；下方资料编辑表单、账户安全页和会话管理页仍保持 UI 占位。接入边界见 [Account / Profile Header 真实数据接入计划](../plans/account-profile-real-data-integration-plan.md)。

本文记录本轮实施中形成的做法和踩过的边界，后续同类页面可以直接沿用。

## 2. 核心经验

### 2.1 先确认范围：UI 占位不等于接通接口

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
4. **数据列表**：复用 `DataTable` 组件族和 `TableToolbar`，调用方只提供列、数据、状态和回调。
5. **反馈**：使用全局已挂载的 `sonner` Toast。

反面做法：在 `SettingsRow` 内嵌表单、使用 ConfirmDialog 承载编辑表单、复制一份 Dialog 基础组件、把业务组件放进 `components/ui`。

### 2.3 参照项目时做的是“组件映射”，不是整段复制

会话管理 UI 参照了同级目录 `shadcn-admin` 的会话页。移植时需要做映射：

| 参照项目                | Console 当前项目               |
| ----------------------- | ------------------------------ |
| Radix 图标              | Lucide 图标                    |
| `LongText` + `Popover`  | `truncate` + `title`           |
| `Badge` 计数            | 纯文字                         |
| TanStack Table `column` | 当前 `DataTable*` 的受控 props |
| `useLocaleText()`       | `useTranslation()`             |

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

## 3. 推荐实施顺序

后续再做类似账户页面时，按这个顺序推进：

1. 读需求和现有页面，确认只做 UI 还是接接口。
2. 查后端契约，记录“能做/不能做”，但不擅自接入。
3. 选定现有组件：Settings / Form / DataTable / DialogFrame / ConfirmDialog / Toast。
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
