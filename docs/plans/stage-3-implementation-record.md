# Stage 3 实施记录

> 对应计划：`docs/plans/stage-3-openapi-and-api-integration-plan.md`
>
> 开始时间：2026-12-11
>
> 状态：API 基础设施、P0 契约确认、CSRF Hardening、Auth Data Layer Hardening 与最小 Auth Flow Integration 已完成（2026-12-12）；运行时验证、登出 UI 与业务页面未开始

---

## Task 0：固定当前 OpenAPI 基线

### 执行结果

- 快照文件：`openapi/backend.openapi.json`
- 来源：`http://localhost:3001/api/v1/openapi.json`
- 获取日期：2026-12-11
- 后端提交：`f6e452e`
- 契约版本：OpenAPI `3.1.0` / `info.version` `1.0.0`
- 统计：24 paths / 31 operations / 5 tags
- `components.schemas`：0
- `components.securitySchemes`：0
- `servers`：未声明
- SHA256：`92b97933af661e272e42b1fff4b5d12c53c6a77a3da6cbda6c6d38fc9120e474`

### 验证结果

- 快照 JSON 可解析，`openapi` 字段为 `3.1.0`。
- 路径与 operation 统计与 `current-api-domain-map.md` 一致。

---

## 文档拆分与修订

### 新增文件

- `docs/architecture/api-integration-architecture.md`
- `docs/standards/api-contract-conventions.md`
- `docs/architecture/current-api-domain-map.md`
- `docs/plans/stage-3-openapi-and-api-integration-plan.md`
- `docs/plans/stage-3-implementation-record.md`

### 删除文件

- `docs/plans/Stage-3-OpenAPI-and-API-Integration-Design.md`（未跟踪草稿，内容已完整拆分并修订）。

### 关键修订

- 契约快照从“建议路径”更新为已建立的 `openapi/backend.openapi.json`，并记录来源、后端提交、日期与 SHA256。
- 补充生成代码治理：纳入 Git、ESLint / Prettier 忽略、`orval.config.ts` 纳入类型检查、`api:check` 逐文件比较。
- 补充 `.env.example` 与 `VITE_API_BASE_URL` 校验要求。
- 明确 P0 门禁：Tasks 3–6 与 Health 切片可先行；Task 7 Auth/CSRF 必须等待后端 P0 答案。
- 将 Axios 参考链接修正为官方 `axios-http.com`。
- `.prettierignore` 新增 `openapi`，保护契约快照不被格式化。
- `docs/README.md` 已纳入 API 架构、契约规范、当前契约审查与 Stage 3 计划/记录。

### 契约确认状态

- API-001 至 API-022 全部标记为“待后端确认”。
- P0（API-001 至 API-006）是 Auth/Account 集成与 CSRF 的阻塞项。
- P1 / P2 影响生成质量与字段准确性，但不阻塞 API 基础设施与生成工作。

---

## 依赖安装与 API 基础设施（2026-12-12）

### 依赖

- `axios@1.22.0`（dependencies）
- `@tanstack/react-query@5.108.7`（dependencies）
- `orval@8.53.0`（devDependencies）
- `msw@3.0.10`（devDependencies，已安装，尚未接入测试）
- Orval 8 要求 Node ≥22.18.0；`engines.node` 已由 `^22.13.0` 调整为 `^22.18.0 || ^24.0.0 || ^26.0.0`。
- pnpm 12 自动在 `pnpm-workspace.yaml` 添加 Orval 8.53.0 的 `minimumReleaseAgeExclude` 条目，用于满足供应链发布年龄策略；保留该配置以允许固定版本安装。

### 新增文件

- `orval.config.ts`
- `src/integrations/api/axios-instance.ts`
- `src/integrations/api/orval-mutator.ts`
- `src/integrations/api/api-error.ts`
- `src/integrations/api/generated/`（Orval 生成，146 个文件）
- `src/integrations/query/query-client.ts`
- `src/integrations/query/query-provider.tsx`
- `src/vite-env.d.ts`
- `.env.example`

### 接入与规则

- `src/router.tsx` 通过 Router Context 注入 `queryClient`。
- `src/routes/__root.tsx` 使用 `QueryProvider` 包裹路由内容，不增加任何可见 UI。
- `src/integrations/api/generated/` 纳入 Git，ESLint 与 Prettier 已忽略。
- `orval.config.ts` 纳入 TypeScript 类型检查。
- `.env.example` 提供 `VITE_API_BASE_URL` 示例；实际 `.env` 仍被 Git 忽略。
- 未编写任何调用后端接口的脚本或测试，也未实现任何 API 展示 UI。

### 验证

- `pnpm api:generate`：成功，生成 health / user / admin / settings / media 分组与 model。
- `pnpm install --frozen-lockfile`：通过。
- `pnpm typecheck`：通过。
- `pnpm lint`：通过。
- `pnpm test`：现有 2 个测试通过。
- `pnpm build`：通过，`_shell.html` 正常生成。
- `pnpm peers check`：仅保留既有 ESLint 9 与 `@eslint/js@10` 的 peer 提示。
- `pnpm api:check`：通过（146 个文件）；人为注入生成代码漂移后正确失败（exit 1），恢复后再次通过；检查过程不修改工作区。
- Node 22.18.0（官方 portable，SHA256 校验）下执行 install、`api:generate`、typecheck、test、build，全部通过。
- 连续两次 `api:generate` 的生成目录哈希一致，生成结果可重复。

---

## 前置工作验证

- 所有本地文档链接与锚点：已校验，全部有效。
- `pnpm format:check`：通过。
- 快照 SHA256 在格式化后保持不变。
- `git diff --check`：通过。
- 变更范围：`docs/`、`openapi/` 与 `.prettierignore`；未修改 `src/`、依赖或构建配置。

---

## 后端契约确认（2026-12-12）

- 只读检查后端仓库 `E:/full-stack/backend`；后端分支 `main`、提交 `f6e452e`，工作区干净；未修改后端。
- P0（API-001 至 API-006）已按后端实现确认，详见 `current-api-domain-map.md` §7.3：
  - Session Cookie：`__Host-website_session`，7 天，`Path=/`、`HttpOnly`、`Secure`、`SameSite=Lax`、无 `Domain`。
  - CSRF Header：`X-CSRF-Token`；安全方法跳过；受保护写操作清单已记录。
  - CORS：精确 Origin 白名单，允许 Credentials，允许 `Content-Type` 与 `X-CSRF-Token`。
  - 401：`INVALID_CREDENTIALS` 与 `AUTH_REQUIRED` 可区分。
  - 403：`CSRF_TOKEN_INVALID` 与 `ROLE_FORBIDDEN` 等可区分。
  - 错误体：`{ error: { code, message, details: [] } }`，无 `requestId`。
  - API-003：注册/登录不要求 CSRF；登录成功响应返回后续写请求所需 Token；登录路由无显式 Origin/Referer 校验，残余风险见 API 集成架构。
- P1 / P2 结果见 `current-api-domain-map.md` §7.4：分页、时间戳、Settings、Storage 行为已确认；operationId、`components.schemas`、错误 Schema 仍是 OpenAPI 质量缺口。
- 前端仍未调用任何后端接口，未实现 UI。

---

## Task 7A：CSRF Token 适配层（2026-12-12）

### 实现

- 新增 `src/integrations/auth/csrf-token.ts`：内存保存、读取、清除 CSRF Token，不写 localStorage。
- `src/integrations/api/axios-instance.ts` 增加请求拦截器：
  - 仅对非安全方法附加 `X-CSRF-Token`。
  - 登录/注册路径不附加 CSRF。
- 增加响应处理：
  - 401 清理 CSRF Token（Task 7C 修正为仅 `AUTH_REQUIRED`）。
  - `403 CSRF_TOKEN_INVALID` 时重新获取 `/api/v1/user/auth/csrf`，更新 Token 后重试一次。
- 新增 `src/integrations/api/csrf-interceptor.test.ts`，覆盖安全/不安全方法、登录/注册豁免、403 重试和 401 清理。

### 验证

- `pnpm typecheck`：通过。
- `pnpm lint`：通过。
- `pnpm test`：8 个测试文件 / 26 个测试通过。
- `pnpm check`：通过。

未开始：登录/注册 Mutation、当前用户 Query、Session 恢复、路由守卫和真实 UI 提交。

---

## Task 7B：Auth API / Query / Mutation（2026-12-12）

### 实现

- `src/features/auth/api/auth-api.ts`：
  - 封装生成客户端中的登录、注册、登出、当前用户和 CSRF 请求。
  - 登录成功写入 CSRF Token。
  - 当前用户 401 归一化为未认证。
- `src/features/auth/api/auth-queries.ts`：
  - `authKeys`、`currentUserQueryOptions`、`useCurrentUser`。
  - `useAuthSession` 在存在用户时同步 CSRF Token。
- `src/features/auth/api/auth-mutations.ts`：
  - `useLoginMutation`：写入当前用户和 CSRF Query。
  - `useRegisterMutation`：注册不建立 Session。
  - `useLogoutMutation`：清除 CSRF 和 auth Query。
- 新增 API 与 Query/Mutation 测试，覆盖登录 Token、401、注册、登出和 Session 恢复。

### 验证

- `pnpm typecheck`：通过。
- `pnpm lint`：通过。
- `pnpm test`：10 个测试文件 / 36 个测试通过。
- `pnpm check:full`：通过。

未开始：真实表单提交、登录后跳转、`_authenticated` 路由守卫和运行时后端联调。

---

## Task 7C：CSRF Interceptor Hardening（2026-12-12）

### 实现

- `src/integrations/auth/csrf-token.ts`：
  - 增加 `sessionGeneration`、`beginSession()`、`clearCsrfToken()` 递增规则和 `getSessionGeneration()`。
  - 登录成功开始新 generation；登出、`AUTH_REQUIRED` 和认证重置递增 generation。
- `src/integrations/api/axios-instance.ts`：
  - 401 仅在错误码为 `AUTH_REQUIRED` 且目标可信时清除 Token；`INVALID_CREDENTIALS` 保留 Token。
  - 仅对相对 API 路径或实例配置的绝对 Base URL + 相对路径附加 CSRF；拒绝调用方绝对 URL、协议相对 URL、请求级 `baseURL` 覆盖及 API 前缀边界外路径。
  - 路径匹配使用 URL 规范化并按下一段边界判断，拒绝 `/api-evil` 和 `..` 越界。
  - 自动重试前检查请求体：JSON、FormData、Blob/File、ArrayBuffer 等允许；Stream / ReadableStream 不重试。
  - CSRF 刷新按 generation single-flight；并发 403 共享同一刷新 Promise。
  - 刷新成功仅在 generation 未变化时写入 Token；旧请求不会在新 Session 中重试。
  - 旧刷新 Promise 的 `finally` 只清理自身，不清理新 generation 的刷新 Promise。
  - 刷新错误和重试错误分别传播，不再用原始 403 掩盖后续错误。
- `src/features/auth/api/auth-api.ts`：
  - 登录成功调用 `beginSession()` 后写入响应 Token。
  - 当前用户 401 归一化为未认证；Token 失效由 Axios 拦截器统一处理。
  - `syncCsrfToken()` 在请求前记录 generation，写入响应 Token 前再次比对；Session 恢复期间发生登出/登录时拒绝迟到写入。
- `src/features/auth/api/auth-mutations.ts`：
  - 登出清理 Token 的唯一职责保留在 `logout()` API，Mutation 只移除 Auth Query，避免重复递增 generation。

### 验证

- 新增/调整测试覆盖：
  - 401 错误码语义、登录失败保留 Token。
  - Origin、协议相对 URL、请求级 baseURL、路径前缀与规范化边界。
  - JSON / FormData / Blob / File 重试；Stream 不重试。
  - 刷新 401/500、重试 500、最多重试一次。
  - 并发刷新共享、并发失败共享、登出/重置后旧刷新失效、旧 Promise 不清理新 Promise。
  - Session 恢复期间登出，`syncCsrfToken` 不写回旧 Token。
- `pnpm test`：10 个测试文件 / 59 个测试通过。
- `pnpm check`：通过。
- `pnpm check:full`：通过。

未开始：运行时后端联调、登录后跳转与路由守卫。

---

## Task 7D：Auth Data Layer Hardening（2026-12-12）

### 实现

- CSRF Token 单一数据源：
  - `src/integrations/auth/csrf-token.ts` 继续独占 Token 存储、读取、更新与清理。
  - `useCsrfSync` 的 Query Data 改为布尔同步完成标记，不保存 Token 字符串。
  - `useLoginMutation` 只写入 `currentUser` 和同步完成标记，不写入 `csrfToken`。
- Session 状态拆分：
  - `useAuthSession` 区分 `isAuthenticated`、`isPending`、`isSessionReady`、`csrfError` 和 `error`。
  - CSRF 同步失败不再伪装成未登录；用户已确认但 CSRF 未完成时 `isAuthenticated=true`、`isSessionReady=false`。
- 统一认证失效：
  - 新增 `src/integrations/auth/auth-events.ts`，只提供认证失效订阅/通知，不依赖 QueryClient。
  - Axios 在可信 API 返回 `AUTH_REQUIRED` 时清除 Token 并发出通知；`INVALID_CREDENTIALS` 和未知 401 不触发。
  - 新增 `AuthSessionBridge`，位于 `app/providers`，订阅通知并清理 `currentUser` 和 CSRF 同步 Query。
  - Bridge 随 `AppProviders` 挂载，不产生可见 UI，也避免把 Auth API/页面拖入主 chunk。
  - 认证失效通知隔离单个监听器异常；Bridge 的取消查询 Promise 捕获拒绝，避免未处理拒绝。
  - CSRF 刷新失败清除内存 Token 时发出 CSRF 清除通知，Bridge 同步移除同步标记，避免 `isSessionReady` 乐观误报。
- 登出策略：
  - 服务端成功和 `AUTH_REQUIRED`：清除本地认证状态。
  - 网络错误、5xx、`INVALID_CREDENTIALS`：保留状态并向 Mutation 抛错，允许重试。
  - `useLogoutMutation` 只在成功（包括 `AUTH_REQUIRED`）后清理 Auth Query。
- 登录：
  - 登录成功写入 Token、用户和同步标记。
  - 登录失败不修改既有 Token、用户和 Query Cache。
  - 当前没有其他 Feature 私有缓存；后续用户私有缓存清理约束已记录在计划中。

### 验证

- 新增/调整测试覆盖：
  - Query Cache 不保存 Token，登录后只存在同步标记。
  - `useAuthSession` 的已认证、未就绪、CSRF 失败、未登录和用户查询失败状态。
  - `AUTH_REQUIRED` 清理 Token、currentUser 和 CSRF Query；`INVALID_CREDENTIALS` 不清理。
  - 登出成功、`AUTH_REQUIRED`、网络错误、500 和 `INVALID_CREDENTIALS`。
  - 登录失败保留认证状态。
  - 真实 Axios 拦截器 + Auth API 的登录写 Token、AUTH_REQUIRED、登出错误路径。
- `pnpm test`：12 个测试文件 / 78 个测试通过。
- `pnpm check`：通过。
- `pnpm build`：通过。
- `pnpm check:full`：通过。

未开始：登录/注册表单接线、登录后跳转和路由守卫（由 Task 7E 完成）。

---

## Task 7E：Auth Flow Integration（最小范围，2026-12-12）

### 实现

- 登录表单接入 `useLoginMutation`：
  - 成功后以 `replace` 跳转 `/`，导航完成后弹出一次 `toast.success`。
  - `INVALID_CREDENTIALS`、`RATE_LIMITED`、账号封禁/停用/删除和通用失败分别映射文案，统一使用 `toast.info`。
  - 使用 Mutation pending 状态禁用提交。
- 注册表单接入 `useRegisterMutation`：
  - 成功后以 `replace` 回到 `/login`；当前后端注册不建立 Session。
  - `EMAIL_TAKEN`、`REGISTRATION_DISABLED`、`RATE_LIMITED` 和通用失败分别映射文案。
- `/` 增加登录守卫：
  - Router Context 使用 `createRootRouteWithContext<RouterContext>`，路由代码不再使用 `context as`。
  - 守卫逻辑抽为 `requireAuthenticatedRoute` / `requireGuestRoute`，测试直接调用纯函数，不使用 `as never`。
  - 未认证以 `replace` 重定向 `/login`。
  - 已认证后继续执行 `csrfSyncQueryOptions`，页面刷新恢复用户时同步 CSRF Token。
  - 已认证渲染空白根页面，不包含用户状态组件。
- `_public` 增加已登录跳走守卫：已认证用户访问 `/login` 或 `/register` 时以 `replace` 跳转 `/`。
- 公开页会话探测遇到网络失败时：
  - 不阻断登录/注册页渲染；
  - 通过 Sonner `info` 提示“API 请求失败”；
  - Toast 在公开布局挂载后经 Effect 延迟发出，使用 `useTranslation` 当前语言，避免 Toaster 未挂载或冷启动语言未切换。
  - 登录/注册提交按钮保持灰色禁用并显示“服务不可用”，直到页面重新加载。
  - `onSubmit` 入口同时检查 `apiUnavailable`，防止回车或程序化提交绕过禁用按钮。
  - 当前不可用状态按导航结果定格；网络恢复后需重新加载页面，MVP 接受该限制。
- 保留现有字段校验与“只提示第一个失败字段”的 `toast.info` 行为。
- `api-error.ts` 改为鸭子类型识别 Axios 错误，移除 Axios 静态依赖，避免根路由守卫把 Axios 拉入主包。
- 未实现登出 UI、路由守卫之外的权限控制、业务页面或用户状态组件。

### 验证

- 表单测试：
  - 登录成功跳转 `/`。
  - 登录失败提示且不跳转。
  - 注册成功跳转 `/login`。
  - 注册邮箱冲突提示且不跳转。
  - 原有登录/注册字段校验顺序保持。
  - 公开 API 初始化失败时登录/注册提交按钮禁用并显示“服务不可用”。
  - API 不可用时程序化提交也不会调用 Mutation。
- 根路由守卫测试：
  - 未认证重定向 `/login`。
  - 已认证允许进入。
  - 刷新恢复用户后自动请求 `/user/auth/csrf` 并写入 Token。
  - CSRF 同步返回 `AUTH_REQUIRED` 时重定向登录。
  - CSRF 同步返回非 401 错误时向上抛出。
  - 当前用户恢复返回 `AUTH_REQUIRED` 时重定向登录。
  - 当前用户恢复返回 500 时向上抛出。
- Public 路由守卫测试：
  - 未认证允许访问登录/注册。
  - 已认证以 `replace` 跳转 `/`。
  - 当前用户恢复返回 `AUTH_REQUIRED` 时允许访问公开页。
  - 会话探测遇到网络错误时返回 `network-error`，不阻断公开页。
- `pnpm test`：15 个测试文件 / 106 个测试通过。
- `pnpm check`：通过。
- `pnpm build`：通过。

未开始：登出 UI、业务页面、完整权限体系和运行时后端联调。

---

## 未开始事项

- Feature Query Key / Options / Mutation 规范（等待首批业务模块）。
- 真实登录/注册表单提交、登录后跳转、`_authenticated` 路由守卫与运行时后端联调。
- 任何后端接口的运行时调用验证与 UI 实现（明确不做）。

## 下一步门禁

1. Auth API 与 CSRF Hardening 已完成；新增受保护写接口必须复用统一 Axios 实例，不得绕过 CSRF 目标与重试策略。
2. 首个业务模块创建后，补充 Feature Query Key / Options / Mutation。
3. 本阶段继续不调用后端接口、不做 UI。

---

## OpenAPI 安全契约补全（2026-12-13）

后续阶段已完成 OpenAPI 安全契约补全，最终状态见 `docs/architecture/current-api-domain-map.md` §7.5。

- Backend：`development` HEAD `9cd3790`；32 operations / 20 schemas / 1 securityScheme。
- Console：`master` HEAD `747c56d`；`pnpm api:check` 通过，80 个生成文件一致。
- 已覆盖 Cookie Session、可选 CSRF Header、429/405/415/413、Settings/Media 缺失状态、Storage GET/HEAD binary/Range。
- ErrorDetail 已恢复字段级稳定 `code`；ADR-0005 已相应修订。
- 验证：Backend 665 个测试通过；Console 175 个测试通过，`pnpm check` 与 `pnpm build` 通过。
