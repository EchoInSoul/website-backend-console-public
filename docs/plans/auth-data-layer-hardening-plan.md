# Auth Data Layer Hardening 实施计划

> 范围：Auth 数据层、Session 状态、认证失效与登出语义
>
> 日期：2026-12-12
>
> 状态：已实施（2026-12-12）；实施记录见 `docs/plans/stage-3-implementation-record.md` 的 Task 7D
>
> 不包含：登录/注册表单接线、路由守卫、登录后跳转、完整 Auth Flow UI

## 1. 背景与范围

上一轮已完成 CSRF Interceptor Hardening。本轮处理 Auth Data Layer 的三个数据层缺陷：

1. CSRF Token 同时存在于内存 Module 和 TanStack Query Cache。
2. `useAuthSession` 把“已认证”和“Session 可执行写操作”混为一谈。
3. 登出失败、`AUTH_REQUIRED` 和 Query Cache 清理没有统一职责。

登录/注册表单接线与路由守卫留到后续 **Auth Flow Integration**。

### 职责边界

| 状态                   | 唯一归属                           |
| ---------------------- | ---------------------------------- |
| 认证身份状态与用户缓存 | Auth Feature + TanStack Query      |
| CSRF Token             | `integrations/auth/csrf-token.ts`  |
| 服务端业务数据         | 各 Feature 的 TanStack Query       |
| 认证失效通知           | `integrations/auth/auth-events.ts` |
| 认证缓存清理           | Auth Feature 的应用层 Bridge       |

Axios 基础设施不得直接依赖 `QueryClient`。

## 2. CSRF Token 单一数据源

- 保留 `integrations/auth/csrf-token.ts` 作为 Token 的获取后存储、读取、更新和清理唯一入口。
- 删除 Query Data 中的 Token：
  - `useCsrfSync` 的 Query Data 只保存同步完成标记（`true`），不保存 Token 字符串。
  - `useLoginMutation` 不再写入 `result.csrfToken`。
- CSRF Query 仍然可以管理：
  - 是否正在同步；
  - 是否同步成功；
  - 同步错误。
- `syncCsrfToken()` 保留既有 API 返回值供调用方使用，但 Query 层丢弃该返回值。
- 刷新、登录、登出、Session 失效后的 Token 状态必须来自同一 Module。

## 3. Session 状态语义

`useAuthSession` 明确返回：

| 字段              | 含义                                          |
| ----------------- | --------------------------------------------- |
| `isAuthenticated` | 当前用户已经由服务端确认；CSRF 失败不影响该值 |
| `isPending`       | 当前用户或 Session 初始化仍在加载             |
| `isSessionReady`  | 用户状态已确定，且已认证时 CSRF 同步成功      |
| `csrfError`       | CSRF 同步失败错误；未认证时为 `null`          |
| `error`           | 当前用户查询错误                              |

状态规则：

- 用户查询成功且有用户 + CSRF 同步成功：`isAuthenticated=true`，`isSessionReady=true`。
- 用户查询成功且有用户 + CSRF 同步失败：`isAuthenticated=true`，`isSessionReady=false`，`csrfError` 有值。
- 用户查询成功且无用户：`isAuthenticated=false`，`isSessionReady=true`（无需 CSRF）。
- 用户查询未完成：`isAuthenticated=false`，`isPending=true`，`isSessionReady=false`。
- 用户查询失败：`isSessionReady=false`，`error` 有值。

## 4. 认证失效与登出

### 4.1 AUTH_REQUIRED

- Axios 响应拦截器只在可信 API 响应且错误码为 `AUTH_REQUIRED` 时：
  - 清除 CSRF Token；
  - 发出认证失效通知。
- `INVALID_CREDENTIALS` 和未知业务 401 不清除 Token，也不发失效通知。
- 应用层增加 `AuthSessionBridge`：
  - 订阅认证失效通知；
  - `currentUser` 设为 `null`；
  - 移除 CSRF 同步 Query；
  - 不依赖 Axios 直接操作 QueryClient。
- Bridge 位于 `app/providers`，随 `AppProviders` 挂载，不产生可见 UI。

### 4.2 登出策略

| 情况                  | 本地处理                             |
| --------------------- | ------------------------------------ |
| 服务端登出成功        | 清除 Token 和认证 Query              |
| `AUTH_REQUIRED`       | 视为已登出；清除 Token 和认证 Query  |
| 网络错误              | 保留 Token 和认证状态，Mutation 报错 |
| 服务端 5xx            | 保留 Token 和认证状态，Mutation 报错 |
| `INVALID_CREDENTIALS` | 保留现有状态，Mutation 报错          |

`logout()` API 负责 Token 处理；`useLogoutMutation` 负责认证 Query 清理。网络错误和 5xx 不允许假装本地登出完成。

## 5. 登录与用户切换

- 登录成功：
  - 开始新 Session generation；
  - 写入登录响应 Token；
  - Query Cache 只写入 `currentUser` 和 CSRF 同步完成标记。
- 登录失败：
  - 不改写 Token；
  - 不改写当前用户和认证 Query；
  - `INVALID_CREDENTIALS` 保留既有认证状态。
- 用户身份变化：
  - 当前 Auth Query 必须清理或覆盖；
  - 当前项目没有其他 Feature 私有缓存，因此本轮只清理 Auth 命名空间。
  - 后续新增用户私有 Query 时，必须通过统一的用户作用域缓存清理机制处理，不允许各 Feature 自行假设登出会清空全部缓存。

## 6. 测试清单

### Token 单一数据源

- `useCsrfSync` 成功后 Query Data 不是 Token 字符串。
- 登录成功后 Query Cache 中没有 Token 副本。
- Token 只从 `csrf-token.ts` 读取。
- Session 恢复、登录、登出、刷新后的 Token 一致。

### Session 状态

- 已认证 + CSRF 成功：`isSessionReady=true`。
- 已认证 + CSRF 失败：`isAuthenticated=true`，`isSessionReady=false`，`csrfError` 有值。
- 已认证 + CSRF 加载中：`isAuthenticated=true`，`isSessionReady=false`，`isPending=true`。
- 未认证：`isAuthenticated=false`，`isSessionReady=true`。
- 用户查询失败：`isSessionReady=false`。

### 认证失效

- `AUTH_REQUIRED` 清理 Token、`currentUser` 和 CSRF Query。
- `INVALID_CREDENTIALS` 不清除 Token，不触发失效通知。
- 未知 401 不擅自改变认证状态。
- Axios 不导入 Auth Feature 或 QueryClient。

### 登出

- 成功：Token 清除，Auth Query 清理。
- `AUTH_REQUIRED`：Token 和 Auth Query 清理，Mutation 不误报失败。
- 网络错误：保留 Token 和 Auth Query，Mutation 失败。
- 500：保留 Token 和 Auth Query，Mutation 失败。

### 登录

- 登录成功写入 Token 和用户，CSRF Query 只是完成标记。
- 登录失败保留现有认证状态。
- 用户切换时旧 Auth Query 不残留。

### 跨层集成

- 真实 Axios 适配器 + Auth API：
  - 登录后 Token 被写入；
  - 后续写请求自动携带 Token；
  - `AUTH_REQUIRED` 后 Token 被清理；
  - 登出成功和登出 401 的行为符合上表。

## 7. 验收

- `pnpm check` 通过。
- `pnpm check:full` 通过。
- 不接入登录/注册表单、路由守卫或跳转。
- 不修改后端和生成代码。
