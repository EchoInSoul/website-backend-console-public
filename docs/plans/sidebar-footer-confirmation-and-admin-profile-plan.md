# Console Sidebar Footer — 退出确认与当前登录用户资料展示实施计划

> 项目：Console
> 阶段：Sidebar Footer — Logout Confirmation & Current User Profile
> 日期：2026-12-13
> 状态：已实施（2026-12-13），包含头像存储 URL 解析补充记录
> 前置阶段：`docs/plans/sidebar-footer-actions-integration-plan.md`
> 实施基准：当前 `E:\\full-stack\\console` 仓库已完成 Sidebar 语言切换、主题切换和直接 Logout 接入

---

## 1. 目标

在现有 Sidebar Footer Actions 的基础上完成两个增量：

1. **退出登录二次确认**：点击 Logout 先打开项目现有 `ConfirmDialog`，只有用户明确确认后才调用现有 Logout Mutation。
2. **当前登录用户资料展示**：Sidebar 左下角显示 `/api/v1/user/me` 返回的当前登录用户 `nickname` 和 `avatar.url`；没有有效值时分别回退到现有默认名称和头像占位。

本阶段不开发全站作者设置，不使用 `SiteSettings` 作为数据来源，也不实现个人资料编辑或头像上传。

## 2. 已确认的源码基线

### 2.1 当前登录用户资料 API 已存在

认证 Feature 的当前用户 API：

- Endpoint：`GET /api/v1/user/me`
- 生成调用：`getCurrentUser()`
- API 适配：`src/features/auth/api/auth-api.ts` 中的 `fetchCurrentUser()`
- Query：`currentUserQueryOptions`，位于 `src/features/auth/api/auth-queries.ts`
- Feature 公共导出：`src/features/auth/index.ts` 已导出 `currentUserQueryOptions`

当前 OpenAPI / 生成模型中的 `User` 包含：

```ts
interface User {
  nickname: string
  avatar: {
    mediaId: string
    url: string
  } | null
}
```

`nickname` 在当前 API 类型中是必需字符串；`avatar` 可以为 `null`。运行时仍应对空字符串、纯空格和空头像 URL 做防御性回退。

根路由认证守卫已经执行 `requireAuthenticatedRoute(context.queryClient)`，并通过 `currentUserQueryOptions` 获取当前登录用户。需要注意：守卫只验证登录态，不验证 `role === 'admin'`；当前用户模型允许 `role: 'user'`。本阶段按“当前登录用户资料”实现，不新增角色限制，也不把当前用户数据源描述为管理员身份校验。若产品要求 Console 仅允许管理员访问，应另行明确并实施路由角色守卫，不能由本阶段的资料展示逻辑隐式承担。

### 2.2 当前 Sidebar 占位 UI

文件：`src/app/layouts/console-sidebar/console-sidebar-footer.tsx`

目前：

- 名称来自 `layout.author.placeholderName`。
- 头像来自 `AvatarFallback`，没有真实图片。
- 中文默认名称 / fallback：`管理员` / `管`。
- 英文默认名称 / fallback：`Administrator` / `A`。
- `src/components/ui/avatar.tsx` 已导出 `Avatar`、`AvatarImage`、`AvatarFallback`。
- Radix AvatarImage 加载失败时会让 AvatarFallback 接管展示，因此可以继续复用原有占位。

### 2.3 ConfirmDialog 已存在

文件：

- `src/components/shared/dialogs/confirm-dialog.tsx`
- `src/components/shared/dialogs/confirm-dialog.test.tsx`

现有 API：

```ts
type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  confirmText?: string
  cancelText?: string
  destructive?: boolean
  loading?: boolean
  disabled?: boolean
  children?: ReactNode
  onConfirm: () => void | Promise<void>
}
```

已具备：

- AlertDialog 的模态确认交互。
- 取消和关闭按钮。
- `destructive` 危险操作样式。
- `loading` 时禁用确认、取消和关闭。
- 异步 `onConfirm`。

当前 ConfirmDialog 尚无业务页面生产调用，本阶段只复用，不重写它的 UI 或样式。

重要实现细节：ConfirmDialog 内部会捕获 `onConfirm` 的 Promise rejection，避免未处理异常。因此，路由层的确认处理函数必须自行 `try/catch` 并负责错误 Toast；不能依赖 rejection 自动向上传播。

### 2.4 现有 Logout 接入

当前：

- `src/routes/-console-page.tsx` 负责 `useLogoutMutation()`、Toast 和 Router 导航。
- `src/app/layouts/console-shell.tsx` 将 Logout props 传给 Footer。
- 当前 Footer 的 Logout 菜单项直接调用 `onLogout`，并通过 `event.preventDefault()` 保持 DropdownMenu 打开。实施后保留 `onLogout` 名称，但语义调整为“请求显示确认弹窗”；同时移除 Logout 项上的 `event.preventDefault()`，让菜单正常关闭。
- 现有 Logout Mutation 处理认证 API、CSRF / Session 状态和认证 Query 清理。
- 路由层在 Mutation 成功后执行 `router.navigate({ to: '/login', replace: true })`。

本阶段只改变触发顺序：Footer 的 `onLogout` 表示“请求打开确认弹窗”；真正调用 Mutation 仅发生在 ConfirmDialog 的确认回调。

## 3. 关键架构决策

### 3.1 数据来源：当前登录用户，而非全站作者配置

唯一数据来源采用当前登录 Session 对应的用户：

- 名称：`User.nickname`
- 头像：`User.avatar?.url`

明确不使用：

- `GET /api/v1/admin/users/{id}`（这是管理其他用户的 API，不是当前会话身份入口）。
- `SiteSettings` / `GET /api/v1/admin/settings`（当前 OpenAPI 没有明确作者名称/头像字段契约，前端也没有对应业务消费者）。
- 固定写在 Sidebar Footer 内的名称或头像图片。

### 3.2 Route 层负责业务组装，App 层只接收 props

继续遵守 Architecture Guard：

- `src/routes/-console-page.tsx` 可以从 `#/features/auth` 公共入口读取 `currentUserQueryOptions`、`useLogoutMutation`。
- Route 层通过 `useQuery({ ...currentUserQueryOptions, staleTime: 30_000 })` 读取认证守卫刚写入的用户数据。
- Route 层管理 ConfirmDialog 的打开状态，并处理 Logout Mutation 与导航。
- `ConsoleShell` 和 `ConsoleSidebarFooter` 只接收展示数据和事件回调。
- `src/app/**` 不得导入 Feature 或 Router。
- 不在 Footer 内直接发请求，不在 Footer 内实现认证逻辑。

不新增 Feature、Query Key、API endpoint、Provider 或全局 Store。

## 4. 功能一：Logout 二次确认

### 4.1 目标交互

```text
点击 Sidebar 账号菜单中的「退出登录」
                 ↓
Footer 通知 Route 打开 ConfirmDialog
                 ↓
DropdownMenu 正常关闭，显示确认弹窗
                 ↓
          用户选择
            ├── 取消 / 关闭 / Escape
            │          ↓
            │     只关闭弹窗
            │     不调用 Logout Mutation
            │
            └── 确认退出
                       ↓
                调用现有 Logout Mutation
                       ↓
                 ConfirmDialog 显示 Loading
                 禁止重复确认和关闭
                       ↓
                 ┌─────┴─────┐
                 ↓           ↓
                成功         失败
                 ↓           ↓
              关闭弹窗     留在当前弹窗
                 ↓         显示失败 Toast
           replace 导航     允许用户重试
              /login
```

### 4.2 Route 组装组件

文件：`src/routes/-console-page.tsx`

由该组件新增并管理确认弹窗状态，例如：

- `logoutConfirmOpen`
- `handleRequestLogout()`：只负责打开确认弹窗，不发起网络请求。
- `handleConfirmLogout()`：真正执行 Logout Mutation。
- `logoutMutation.isPending`：作为 ConfirmDialog 的 Loading 来源。
- `logoutSubmissionRef`：通过 `useRef(false)` 建立同步提交锁，防止 React 完成 pending 状态重渲染前的极快速双击；成功后由路由切换卸载页面，失败时在 `finally` 中释放锁以允许重试。现有 Auth API 的 Logout single-flight 仍作为网络层最后一道并发保护。

要求：

1. 用户点击 Footer Logout 时，只打开弹窗；此时 `mutateAsync` 调用次数必须为 0。
2. 点击取消、关闭按钮或通过允许的关闭手势关闭弹窗时，不调用 Mutation。
3. 确认 handler 在请求前同时检查 `logoutMutation.isPending` 和 `logoutSubmissionRef.current`；通过 ref 同步锁阻止同一渲染周期内的重复提交。
4. 在开始请求前将 `logoutSubmissionRef.current = true`，然后调用 `await logoutMutation.mutateAsync()`；失败时在 `finally` 中释放锁，确保用户可以重试。
5. 成功后通过父组件直接执行 `setLogoutConfirmOpen(false)`，再执行 `router.navigate({ to: '/login', replace: true })`；导航完成后使用 `toast.success(i18n.t('auth.logout.success'))` 显示退出成功提示。ConfirmDialog 的 `loading` 只拦截用户事件触发的 `onOpenChange(false)`，不会阻止父组件受控 `open` 状态直接变为 `false`。
6. 失败时通过 `toast.info(i18n.t('auth.logout.failed'))` 显示本地化错误，保持确认弹窗打开，不导航；Mutation pending 结束后允许重试。
7. 错误必须由 handler 自己捕获。不要把未处理 rejection 交给 ConfirmDialog 内部吞掉。
8. 成功后继续复用现有 Mutation 的认证 Query 清理和 Auth API 的 Session / CSRF 处理，不额外手动清理。
9. 不改变 `401 AUTH_REQUIRED` 被现有 Auth API 视为已完成退出的行为。

失败 Toast 使用全局 `i18n.t`，避免在异步请求期间界面语言发生变化后仍显示旧语言文案。

### 4.3 ConfirmDialog 接入方式

在 `ConsolePage` 的 JSX 中与 `ConsoleShell` 一起渲染现有 ConfirmDialog。

属性建议：

| 属性           | 值 / 行为                               |
| -------------- | --------------------------------------- |
| `open`         | Route 管理的 `logoutConfirmOpen`        |
| `onOpenChange` | 更新弹窗打开状态                        |
| `title`        | `t('auth.logout.confirmTitle')`         |
| `description`  | `t('auth.logout.confirmDescription')`   |
| `confirmText`  | `t('auth.logout.confirmAction')`        |
| `cancelText`   | 使用 ConfirmDialog 默认 `common.cancel` |
| `destructive`  | `true`                                  |
| `loading`      | `logoutMutation.isPending`              |
| `onConfirm`    | Route 层的 `handleConfirmLogout`        |

在中文和英文资源中新增：

| Key                              | 简体中文建议               | English 建议                                              |
| -------------------------------- | -------------------------- | --------------------------------------------------------- |
| `auth.logout.confirmTitle`       | 确认退出登录？             | Sign out?                                                 |
| `auth.logout.confirmDescription` | 确定要退出当前登录账号吗？ | Are you sure you want to sign out of the current account? |
| `auth.logout.confirmAction`      | 确认退出                   | Sign out                                                  |
| `auth.logout.success`            | 登录已退出。               | You have been signed out.                                 |

取消文案继续复用已有的 `common.cancel`，失败文案继续复用已有的 `auth.logout.failed`。

### 4.4 Footer 下拉菜单行为

文件：`src/app/layouts/console-sidebar/console-sidebar-footer.tsx`

当前 Logout 的 `onSelect` 会调用 `event.preventDefault()`，这是为了在直接请求过程中保持 DropdownMenu 打开。本阶段需要调整：

- 点击 Logout 时调用 Route 传入的确认请求回调。
- **不要对 Logout 项调用 `event.preventDefault()`**，让 DropdownMenu 正常关闭。
- 确认弹窗由 Route 层接管，避免 DropdownMenu 和 AlertDialog 同时停留在前台。
- 不直接调用 Mutation，也不在 Footer 内控制确认弹窗状态。

现有 `logoutPending` 可以继续作为防御性禁用条件传入，避免在 pending 时再次触发 Logout；实际请求状态和主要 Loading 反馈由 ConfirmDialog 显示。不得为了展示 pending 而重新打开 DropdownMenu。

### 4.5 失败和异常边界

| 情况                            | 预期行为                                   |
| ------------------------------- | ------------------------------------------ |
| 点击 Logout                     | 只打开 ConfirmDialog，不发请求             |
| 点击取消                        | 关闭弹窗，不发请求                         |
| 点击关闭 / Escape（非 pending） | 关闭弹窗，不发请求                         |
| 点击确认                        | 发起一次 Logout Mutation                   |
| Mutation pending                | 确认、取消、关闭按钮均禁用                 |
| Logout 成功                     | 关闭弹窗，replace 导航至 `/login`          |
| 返回 `401 AUTH_REQUIRED`        | 按现有 Auth API 语义视为退出成功           |
| 网络错误 / 服务端其他错误       | 保留当前页面与会话，提示失败，弹窗保持打开 |
| 失败后重试                      | 允许重新提交                               |
| pending 时重复触发              | 不产生第二次请求                           |

导航完成后显示 `auth.logout.success` Toast；提示使用全局 `i18n.t`，避免异步期间语言变化后仍使用旧语言。

## 5. 功能二：Sidebar 显示当前登录用户资料

### 5.1 数据获取

在 `src/routes/-console-page.tsx` 中复用：

```ts
import { useQuery } from '@tanstack/react-query'
import { currentUserQueryOptions } from '#/features/auth'
```

通过显式设置展示查询的 freshness window：

```ts
const { data: currentUser } = useQuery({
  ...currentUserQueryOptions,
  staleTime: 30_000,
})
```

当前 `src/integrations/query/query-client.ts` 的全局 Query 默认值是 `staleTime: 30_000`。根路由守卫的 `getSessionStatus()` 显式使用 `staleTime: 0` 执行认证检查，并将查询结果写入同一 Query Cache。ConsolePage 挂载时显式使用 `staleTime: 30_000`，因此守卫刚完成且未超过 30 秒的用户数据被视为 fresh，不会立即重复请求 `/api/v1/user/me`。把该值写在展示查询本身，可避免未来修改全局默认值后悄悄产生额外请求。

读取当前用户。

理由：

- 认证守卫已经请求并缓存相同 Query。
- 页面展示 Query 显式设置 `staleTime: 30_000`，不隐式依赖全局默认值；前提是守卫在页面挂载前刚完成查询。
- Query Provider 已在全局挂载。
- 使用同一个 Query Key 和 Query Function，避免重复实现缓存和 API。
- 不新增 `useCurrentUser`（已有 `currentUserQueryOptions`）、Settings Query 或独立 axios 请求。
- 不直接读取登录时暂存的临时对象，也不把用户资料复制到 LocalStorage。
- `useLogoutMutation` 成功后的 `removeQueries` 在该 Query 存在 active observer 时不会额外触发 `/api/v1/user/me` 请求；无需为 Footer 的用户资料订阅增加手动 refetch 或额外 Query。

### 5.2 名称处理

Route 层归一化显示名称：

```ts
const authorName =
  currentUser?.nickname.trim() || t('layout.author.placeholderName')
```

规则：

- `nickname` 存在且 trim 后非空：显示真实昵称。
- `nickname` 缺失、空字符串或纯空格：显示现有本地化默认名称。
- 不显示邮箱、username、用户 ID 作为昵称的替代值。
- 不在 Footer 内重复处理 User 模型或调用翻译 Hook。

当前 API TypeScript 类型要求 nickname 为字符串，但 trim 回退仍用于处理异常数据或未来数据迁移。

### 5.3 头像处理

Route 层归一化头像 URL：

```ts
const rawAvatarUrl = currentUser?.avatar?.url.trim() || null
const authorAvatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null
```

规则：

- `avatar.url` 为有效非空字符串：先经 `resolveStorageUrl()` 按 API origin 解析，再传给 Footer。
- `avatar === null`：传入 `null`。
- URL 为空或纯空格：传入 `null`。
- 图片加载失败：由 Radix Avatar 回退到现有 `AvatarFallback`。
- 名称与头像独立处理：有昵称但没有头像时，仍显示昵称。

不在本阶段新增远程图片代理、图片转换、头像上传、URL 白名单或存储 API 逻辑；若后端未来改变头像访问策略，另行按 API 契约处理。

### 5.4 Props 透传

数据流：

```text
currentUserQueryOptions
        ↓
src/routes/-console-page.tsx
        ↓ authorName / authorAvatarUrl
src/app/layouts/console-shell.tsx
        ↓
src/app/layouts/console-sidebar/console-sidebar-footer.tsx
        ↓
显示昵称 + AvatarImage / AvatarFallback
```

建议新增简单 Props：

- `authorName: string`
- `authorAvatarUrl: string | null`

由 `ConsolePage` 传给 `ConsoleShell`，再由 `ConsoleShell` 原样透传给 `ConsoleSidebarFooter`。

Footer 内：

- 用 `authorName` 替换原先直接读取 `layout.author.placeholderName` 的显示值。
- 用 `authorName` 作为 SidebarMenuButton 的 tooltip。
- 头像有 URL 时渲染 `AvatarImage`。
- 保留 `AvatarFallback`，其内容仍使用 `layout.author.avatarFallback`。
- 不改变头像尺寸、圆角、菜单布局、折叠行为或 DropdownMenu 结构。

### 5.5 展示回退矩阵

| 当前用户资料                           | 名称展示         | 头像展示         |
| -------------------------------------- | ---------------- | ---------------- |
| nickname 有值，avatar 有 URL           | 真实昵称         | 真实头像         |
| nickname 有值，avatar 为 null          | 真实昵称         | 原有默认头像占位 |
| nickname 有值，avatar URL 为空         | 真实昵称         | 原有默认头像占位 |
| nickname 为空 / 纯空格，avatar 有 URL  | 默认名称         | 真实头像         |
| nickname 为空 / 纯空格，avatar 为 null | 默认名称         | 原有默认头像占位 |
| 头像 URL 加载失败                      | 按 nickname 规则 | 原有默认头像占位 |
| 当前用户数据暂时不可用                 | 默认名称         | 原有默认头像占位 |

默认翻译继续使用：

- 中文：现有默认占位名称 `管理员`，头像 fallback `管`。这只是保留的 UI fallback 文案，不代表路由守卫已经验证管理员角色。
- 英文：现有默认占位名称 `Administrator`，头像 fallback `A`。这只是保留的 UI fallback 文案，不代表路由守卫已经验证管理员角色。

## 6. 文件变更清单

| 文件                                                              | 变更 | 目的                                                                                                    |
| ----------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------- |
| `src/routes/-console-page.tsx`                                    | 修改 | 读取当前用户 Query；归一化显示名称 / 头像并解析 storage URL；管理 ConfirmDialog 状态；确认后执行 Logout |
| `src/routes/-console-page.test.tsx`                               | 修改 | 测试当前用户 props、确认弹窗、取消、确认、Loading、成功 / 失败分支、同步提交锁与缓存复用                |
| `src/app/layouts/console-shell.tsx`                               | 修改 | 增加 `authorName`、`authorAvatarUrl`、`onLogout` props 并向 Footer 透传                                 |
| `src/app/layouts/console-sidebar/console-sidebar-footer.tsx`      | 修改 | 显示当前登录用户昵称和头像；Logout 改为请求打开确认弹窗                                                 |
| `src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx` | 修改 | 覆盖真实头像 / 名称、回退、图片加载失败、Logout 请求回调                                                |
| `src/integrations/api/storage-url.ts`                             | 新增 | 将后端 `/storage/...` 根相对地址解析为 API origin 下的完整 URL                                          |
| `src/integrations/api/storage-url.test.ts`                        | 新增 | 覆盖 storage URL 解析、origin 拼接与边界值                                                              |
| `src/integrations/i18n/locales/zh-CN.json`                        | 修改 | 增加确认退出标题、描述和确认按钮文案                                                                    |
| `src/integrations/i18n/locales/en.json`                           | 修改 | 增加对应英文文案                                                                                        |

### 明确不需要修改

- `src/components/shared/dialogs/confirm-dialog.tsx`：复用现有能力，不重写。
- `src/components/shared/dialogs/confirm-dialog.test.tsx`：已有通用组件测试；业务流程测试放在 Route assembler。
- `src/features/auth/api/auth-api.ts`：复用现有 `fetchCurrentUser` 和 `logout`。
- `src/features/auth/api/auth-queries.ts`：复用已有 Query。
- `src/features/auth/api/auth-mutations.ts`：复用现有 Logout Mutation。
- `src/features/auth/index.ts`：当前已导出 `currentUserQueryOptions` 和 `useLogoutMutation`，无需重复导出。
- `src/integrations/api/generated/**`、`openapi/backend.openapi.json`：不改生成代码和 API 契约。
- `src/integrations/auth/**`：不改 Session / CSRF 实现。
- `src/app/providers/**`：不改 Provider 和 AuthSessionBridge。
- `src/routeTree.gen.ts`：生成文件，不手工修改。
- `SiteSettings` 及 Settings API：不接入全站作者配置。

若实施时源码已演进，应重新检查后按实际代码调整，不应为了匹配本表而覆盖无关修改。

## 7. 测试计划

### 7.1 Route assembler 测试

文件：`src/routes/-console-page.test.tsx`

当前登录用户资料：

- 当前用户 nickname 与 avatar URL 被传入 ConsoleShell。
- nickname 为空字符串时使用默认名称。
- nickname 为纯空格时使用默认名称。
- avatar 为 null 时传入 null。
- avatar URL 为空或纯空格时传入 null。
- Query 无数据时能安全使用默认资料，不抛异常。
- 将近期的 current user fixture 写入 Query Cache 后挂载 ConsolePage，断言 `currentUserQueryOptions.queryFn` 没有再次执行，验证显式 `staleTime: 30_000` 能复用守卫刚完成的查询结果。

退出确认：

- 点击 Footer Logout 回调后 ConfirmDialog 打开。
- 仅打开弹窗时 `mutateAsync` 未调用。
- 点击取消后弹窗关闭，Mutation 仍未调用。
- 点击关闭按钮或 Escape（允许关闭时）不调用 Mutation。
- 点击确认后只调用一次 Mutation。
- 极快速双击确认时，`logoutSubmissionRef` 同步锁保证 `mutateAsync` 只调用一次。
- Mutation 尚未 resolve 时 ConfirmDialog 处于 loading。
- loading 时确认、取消、关闭均禁用，不能二次提交。
- Mutation resolve 后关闭弹窗，并导航到 `/login`，`replace: true`。
- Mutation reject 时显示 `toast.info`，不导航，弹窗保持打开。
- 失败后 pending 解除，能够再次确认重试。
- Route handler 捕获异常，不产生未处理 Promise Rejection。

测试夹具和 Mock 更新要求：

- 当前 `-console-page.test.tsx` 对 `#/features/auth` 使用整体 `vi.mock`；新增 Query 后，这个 mock 必须同时导出 `currentUserQueryOptions` 与 `useLogoutMutation`，否则会出现缺少导出的运行时错误。
- `currentUserQueryOptions` mock 保留稳定的 `queryKey` 和可控 `queryFn`。测试组件使用真实 `QueryClientProvider` wrapper；每个场景通过测试 QueryClient 的 `setQueryData(currentUserQueryOptions.queryKey, userFixture)` 注入用户资料，再渲染 `ConsolePage`，无需真实 API 请求。
- ConsoleShell 的测试 mock 要同步接收并暴露 `authorName`、`authorAvatarUrl`、`onLogout`、`logoutPending`，这样可以分别验证数据透传和确认回调。

### 7.2 Footer 测试

文件：`src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx`

- Footer 测试的 `renderFooter` helper 必须接受并传入 `authorName`、`authorAvatarUrl`、`onLogout` 和 `logoutPending`；默认 fixture 应显式给出名称和 `null` 头像，避免测试依赖组件内部隐式默认值。
- 传入的真实 `authorName` 显示在菜单触发区域。
- tooltip 只有在 Sidebar 处于折叠状态且实际触发 hover / focus 后才会挂载；测试应先执行 `userEvent.hover()` 或键盘 focus，再等待并断言 Tooltip 内容。
- 有头像 URL 时，通过 mock `window.Image` 并主动触发 `onload` 后，再断言 Radix 渲染的 `<img>` 和对应 `src`。
- `window.Image` mock 应记录每次创建的预加载实例，并提供可控的 `onload` / `onerror` 回调；测试显式触发回调并等待 React 状态更新。测试结束必须恢复原始 `window.Image`。Radix `AvatarImage` 只有在预加载成功后才挂载真实 `<img>`，因此不能依赖 jsdom 自动加载远程图片。
- 没有头像 URL 时显示本地化 fallback。
- 有头像 URL 但加载失败时，通过 mock `window.Image` 并主动触发 `onerror`，断言 `AvatarFallback` 显示。不要只对 DOM `<img>` 调用 `fireEvent.error`：Radix 在预加载成功前不会把 `<img>` 挂载到 DOM，jsdom 也不会真实加载图片。
- Footer 不因头像缺失而隐藏真实昵称。
- 点击 Logout 只触发 `onLogout`，不执行 Mutation；随后断言 DropdownMenu 按默认行为关闭。
- Logout 菜单项不再调用 `event.preventDefault()`；原先“点击后菜单仍打开”的测试必须改为“点击后菜单关闭”。
- 语言和主题菜单原有测试继续通过。
- SidebarTrigger、折叠和菜单可访问性不回归。

### 7.3 认证回归测试

继续复用现有：

- `src/features/auth/api/auth-api.test.ts`
- `src/features/auth/api/auth-api.integration.test.ts`
- `src/features/auth/api/auth-queries.test.tsx`
- `src/app/providers/auth-session-bridge.integration.test.tsx`

不重复 mock 或重新测试 Auth API 内部 CSRF / Session 实现，只验证页面在 Mutation resolve / reject 时的编排行为。

### 7.4 Architecture Guard

- `src/routes/-console-page.tsx` 可以导入 Feature 公共入口和 Shared ConfirmDialog。
- `src/app/layouts/console-shell.tsx` 只接收当前登录用户资料与回调 props。
- `src/app/layouts/console-sidebar/console-sidebar-footer.tsx` 不导入 Feature、Router 或 Auth API。
- 保留 Architecture Guard 测试；不得通过放宽 ESLint 或修改 architecture fixture 绕过约束。

## 8. 实施步骤

### Step 0 — 实施前复核

- 确认当前分支和工作区状态。
- 保留已有工作区更改，不覆盖或回退用户代码。
- 重新读取 ConsolePage、ConsoleShell、Footer、ConfirmDialog、auth Query / Mutation 和对应测试。
- 确认 `currentUserQueryOptions` 与 `useLogoutMutation` 仍由 Feature 公共入口导出。
- 确认 ConfirmDialog 当前 API 没有变化。

### Step 1 — 接入当前登录用户资料

- Route 层通过 `useQuery({ ...currentUserQueryOptions, staleTime: 30_000 })` 读取当前用户，避免依赖全局 Query 默认值。
- 将 `authorName` 和 `authorAvatarUrl` 归一化，处理空值；根相对 `/storage/...` 地址经 `resolveStorageUrl()` 按 API origin 解析。
- 给 ConsoleShell 和 Footer 增加 `authorName`、`authorAvatarUrl` 资料 props；Logout 回调统一使用 `onLogout`。
- Footer 使用 AvatarImage，保留原 AvatarFallback。
- 增加 Route 与 Footer 的资料展示、默认值和图片失败回退测试。

### Step 2 — 接入 Logout 二次确认

- Route 层新增确认弹窗 open state。
- Footer Logout 点击只请求打开弹窗。
- 修改 Logout onSelect，不调用 `preventDefault()`，让下拉菜单正常关闭。
- 在 ConsolePage 渲染 ConfirmDialog，使用 destructive 样式和多语言文案。
- 将现有 Mutation handler 调整为只在 ConfirmDialog 的 onConfirm 中执行。
- 将 `isPending` 传给 ConfirmDialog 的 loading。
- 成功时关闭弹窗并 replace 导航；失败时 toast.info，保持弹窗并允许重试。
- 增加取消不请求、确认请求、Loading、成功、失败和重试测试。

### Step 3 — 回归与验收

- 执行 ConsolePage、Footer、ConfirmDialog 相关测试。
- 执行 auth 相关回归测试和 Architecture Guard。
- 执行完整检查：

```bash
pnpm check:full
```

- 在真实浏览器手动验证：
  - 点击 Logout 先显示确认弹窗，不立即发送请求。
  - 取消后保持登录且无 Logout API 请求。
  - 确认后才发送 `POST /api/v1/user/auth/logout`。
  - Loading 期间不能关闭弹窗或重复确认。
  - 请求成功后转到登录页。
  - 请求失败后留在当前页面，弹窗可重试。
  - Sidebar 显示当前登录用户昵称和头像。
  - nickname 为空 / 纯空格、avatar 为 null / 空 URL 的组合优先通过 Query fixture 自动化验证。本阶段没有资料编辑功能；浏览器手动验收如需检查这些组合，必须预先准备相应的后端测试账号或数据库 fixture，不得临时增加个人资料编辑 UI。
  - 图片 URL 加载失败时回退到默认头像；浏览器手动验证使用无效测试图片 URL，自动化测试通过 `window.Image` mock 主动触发 `onerror`。
  - 切换语言后默认名称和确认文案同步本地化。

## 9. 风险与防护

| 风险                                   | 防护                                                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 点击 Logout 后仍立即发请求             | Footer 仅请求打开弹窗；Mutation 只放在 ConfirmDialog onConfirm                                  |
| DropdownMenu 与 AlertDialog 同时打开   | Logout onSelect 不 preventDefault，让菜单正常关闭                                               |
| 取消操作触发 Logout                    | Route 测试明确断言取消后 mutateAsync 未调用                                                     |
| 用户在请求期间重复确认                 | ConfirmDialog loading + Route isPending guard + `useRef` 同步提交锁                             |
| 请求中仍能关闭弹窗                     | 复用 ConfirmDialog loading 行为                                                                 |
| ConfirmDialog 吞掉 onConfirm rejection | Route handler 自己 try/catch 并显示 toast.info                                                  |
| 退出失败仍然跳转                       | 只有 Mutation resolve 分支允许导航                                                              |
| 头像没配置导致没有头像节点             | 始终渲染 AvatarFallback；仅在有效 URL 存在时增加 AvatarImage                                    |
| 头像加载失败显示破图                   | 复用 Radix AvatarImage / AvatarFallback 机制                                                    |
| 头像 URL 是根相对 `/storage/...` 路径  | Route 层统一经 `resolveStorageUrl()` 按 `VITE_API_BASE_URL` 的 origin 拼接后再传给图片组件      |
| nickname 是空字符串导致空白 UI         | Route 层 trim 后使用本地化默认名称                                                              |
| 头像缺失导致昵称也被替换               | 名称和头像独立归一化、独立回退                                                                  |
| 为显示当前登录用户资料又请求一次 API   | 复用根路由认证守卫写入的 currentUserQueryOptions 缓存，并在展示查询显式设置 `staleTime: 30_000` |
| App 层违反架构依赖方向                 | 所有 Feature Query / Mutation 和 Router 操作保留在 src/routes                                   |
| 把当前登录用户昵称误当成管理员角色证明 | 资料只用于展示；根路由守卫只验证登录态，不负责 `role` 授权                                      |
| 手工修改 Orval 生成文件                | 不改 generated 和 OpenAPI                                                                       |
| 改动破坏 Sidebar 原有 UI               | 保持 DOM 结构、尺寸、Tailwind 类和菜单行为，仅替换数据与增加弹窗                                |

## 10. 最终验收清单

### Logout 确认

- [x] 点击 Logout 只打开 ConfirmDialog。
- [x] 未确认前没有 Logout API 请求。
- [x] 取消 / 关闭弹窗不执行 Logout。
- [x] 确认按钮使用 destructive 样式。
- [x] 请求期间显示 Loading。
- [x] 请求期间无法重复提交、取消或关闭。
- [x] 成功后关闭弹窗并 replace 导航到 `/login`。
- [x] 成功后显示退出成功 Toast。
- [x] 失败显示本地化 Toast，保留弹窗和当前页面。
- [x] 失败后允许重试。
- [x] 复用原有 Auth API、Mutation、CSRF 和 Session 清理逻辑。

### 当前登录用户资料

- [x] 名称读取当前用户 `nickname`。
- [x] 头像读取当前用户 `avatar.url`。
- [x] 不重复创建 current user API 请求或 Query。
- [x] 昵称空值 / 纯空格时回退到默认名称。
- [x] 头像 null / 空 URL 时回退到默认头像。
- [x] 头像加载失败时回退到默认头像。
- [x] 头像 `/storage/...` 地址已按 API origin 解析，不直接作为 `<img src>`。
- [x] 昵称与头像独立回退。
- [x] 中文和英文默认值正确。
- [x] 不把邮箱、username 或用户 ID 作为备用显示名称。

### 架构与质量

- [x] Feature 数据查询和 Logout Mutation 仅由 Route 层组装。
- [x] App Shell / Footer 只依赖 props。
- [x] ConfirmDialog 复用现有 Shared 组件。
- [x] 不修改 API 契约和 Orval 生成文件。
- [x] 不新增依赖、Provider 或全局 Store。
- [x] 现有语言、主题、Sidebar 折叠与导航不回归。
- [x] Architecture Guard、TypeScript、Lint、Tests、API Check 和 Build 全部通过。
- [x] `pnpm check:full` 通过。
- [ ] 浏览器手动验收通过（需在真实后端登录会话下执行）。

## 11. 本阶段交付边界

本阶段只交付：

- Logout 二次确认弹窗及其完整成功 / 取消 / 失败交互。
- 当前登录用户昵称和头像的真实展示。
- 缺失数据与图片加载失败时的默认回退。
- Route 到 ConsoleShell / Footer 的数据和回调 props 透传。
- 对应中英文文案、单元测试和工程验收。

本阶段不实现 Profile 页面、用户个人资料编辑、头像上传、全站作者设置或 Settings API 接入。

## 12. 实施补充记录：头像存储 URL 解析（2026-12-13）

### 12.1 问题现象

Sidebar 能读取到当前用户的 `nickname`，头像区域却始终显示 Radix Avatar 的占位内容。浏览器 Network 中的头像请求没有到达后端，而是落到了 Console 自身的 `/storage/...` 路径。

### 12.2 根因

后端返回的 `UserAvatar.url` 是**根相对路径**，不是完整 URL：

```ts
// backend: src/features/users/service/userMapper.ts
avatarUrl: record.avatarStorageKey
  ? `/storage/${record.avatarStorageKey}`
  : null
```

后端注释明确说明：文件访问地址固定为 `/storage/` + `storage_key`，**完整域名由前端按部署环境拼接**。

开发环境中 Console 与后端不同源：

- Console：`http://localhost:3002`
- 后端 API / 文件存储：`http://localhost:3001`

如果把 `/storage/...` 直接传给 `<AvatarImage src>`，浏览器会相对 Console 当前 origin 解析：

```text
http://localhost:3002/storage/...
```

该请求不会到达后端，图片加载失败，Avatar 回退到 `AvatarFallback`。

该问题与 CSRF / Session 无关：

- 后端要求头像媒体必须是 `public`（`resolveAvatarMediaId` 校验 `access === 'public'`）。
- 公开存储响应的 `Cross-Origin-Resource-Policy` 为 `cross-origin`，允许跨源 `<img>` 展示。
- `<img>` 无法附加 `X-CSRF-Token`，但公开头像不需要 CSRF。

### 12.3 修复方式

新增 `src/integrations/api/storage-url.ts` 的 `resolveStorageUrl()`：

- 以 `/storage/` 开头的根相对路径按 `VITE_API_BASE_URL` 的 origin 解析为完整 URL。
- 绝对 URL、协议相对 URL、非 `/storage/` 根相对路径、普通相对路径和空值保持不变。
- 无浏览器 origin 时保持原值，避免 SSR / 预渲染写入错误域名。

Route 层在把用户资料传给 Shell / Footer 前完成解析：

```ts
const rawAvatarUrl = currentUser?.avatar?.url.trim() || null
const authorAvatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null
```

当 `VITE_API_BASE_URL=http://localhost:3001` 时，头像最终请求为：

```text
http://localhost:3001/storage/...
```

### 12.4 验证

- `src/integrations/api/storage-url.test.ts`：覆盖绝对 API origin、空 / 根相对 base URL、绝对 URL、协议相对 URL、空值以及 query / fragment。
- `src/routes/-console-page.test.tsx`：覆盖 `/storage/...` 在传给 Footer 前被解析、显式 `staleTime` 复用、同步提交锁和确认交互。
- `pnpm check:full` 通过：29 个测试文件 / 209 个测试，生产构建通过。

### 12.5 后续约束

- 后端返回的所有 `/storage/...` 资源地址（头像、附件、媒体预览、下载链接）在使用前都必须经过 `resolveStorageUrl()` 或同等 origin 拼接。
- 不要在组件中硬编码 `localhost:3001` 或后端域名；统一依赖 `VITE_API_BASE_URL`。
- 不要通过修改后端 `UserAvatar.url` 契约来返回绝对地址；后端已明确由前端按部署环境拼接。
- `<img>` / `<video>` 的跨源展示依赖存储响应的 `Cross-Origin-Resource-Policy`；若后端调整该响应头，需要重新验证。

**本文件记录已实施的计划与补充修复；后续新增业务改动仍需按项目流程重新取得实施授权。**
