# Console 管理员登录准入与全局访问控制实施计划

> 计划版本：v1.3
>
> 编写日期：2026-12-15
>
> 状态：代码与自动化测试已实施（2026-12-15）；真实浏览器联调待用户环境确认
>
> 主要工作区：`E:\full-stack\console`
>
> 联动后端：`E:\full-stack\backend`
>
> 本文只定义实施方案。本轮不修改任何源码、OpenAPI 快照、生成客户端或 Backend 文件。

## v1.3 审查修订摘要

本版根据 v1.2 复审意见修正 Query Cache 事件模型并恢复文档索引：

1. 修正 `AuthSessionBridge` 的 Query Cache 订阅规则：TanStack Query v5 的 `QueryCacheNotifyEvent` 只在 `event.type === 'updated'` 时携带 `action`；`action.type` 不存在 `'cancel'`，取消会通过 `setState` 回退并令 `fetchStatus` 回到 `idle`。等待标记必须在非 manual `success`、`error` 或 Query 回到 `idle`（覆盖取消）时清除。
2. 明确只有非 manual 的 fetch `success` 且 `data.role === 'admin'` 才复位角色拒绝锁；`queryClient.setQueryData()` 产生的 `manual: true` success 不得复位。Query 精确匹配使用 `queryHash` / QueryKey，组件卸载时取消订阅。
3. 补充公开路由读取用户缓存的类型收窄要求：使用 `getQueryData<AuthUser | null>` 或类型守卫校验 `role`，避免不安全断言。
4. 恢复 `docs/README.md` 的计划索引与修订记录条目。

本版仍为**待审核**，不代表已批准进入代码实施。

## v1.2 审查修订摘要

本版根据 v1.1 复审意见继续补齐公开路由角色分流、Query Cache 监听时序和登录 Mutation 测试契约：

1. 固定公开路由采用方案 A：`getSessionStatus()` 成功后，从 `currentUserQueryOptions.queryKey` 读取刚刷新进 Query Cache 的用户，再按 `role` 决定管理员重定向或普通用户留在公开认证页；缓存缺失/角色未知时 Fail Closed。
2. 将 `src/features/auth/api/auth-queries.test.tsx` 加入文件清单和测试要求，明确把其中的 `login` mock 改为 `loginAdmin`。
3. 明确 `AuthSessionBridge` 通过 `queryClient.getQueryCache().subscribe()` 监听角色拒绝事件之后新发起的 currentUser Query fetch，并只在该次 fetch 成功确认 admin 后复位去重锁。
4. 明确 `getAdminSessionStatus()` 在 currentUser 和 CSRF Query 两处均重新抛出 `isCancelledError`，不把取消误判为验证失败。
5. 明确 Orval 生成的 `loginAdmin` 请求函数以 `loginAdminRequest` 别名导入，包装层再导出 `loginAdmin()`，生成文件不手工改动。

本版仍为**待审核**，不代表已批准进入代码实施。

## v1.1 审查修订摘要

本版根据 v1.0 审查意见修订，实施目标和注册能力保留决策不变，主要补齐以下执行细节：

1. 明确路由测试夹具支持 `admin` / `user` 两种角色，并将 Console 页面、侧边栏导航和占位路由集成测试显式设为管理员身份。
2. 明确运行期角色拒绝只按 `403 + ROLE_FORBIDDEN` 识别，登录端点仅按规范化后的精确路径排除，不依赖 `/api/v1/admin/` 前缀。
3. 将 `src/integrations/auth/auth-events.ts` 纳入变更清单，并规定基于当前管理员身份恢复状态的并发去重机制。
4. 固定采用新增 `getAdminSessionStatus()` / `requireAdminRoute()` 的方式；普通用户在管理员路由检查中先完成角色判断，不请求 CSRF 同步接口。
5. 固定 Console 登录 API 方法为 `loginAdmin()`，不保留通用 `login()` 与后台登录双实现。
6. 将计划加入 `docs/README.md`，保留现有路由检查 Promise 的失败缓存清理行为，并补充精确 Git 暂存要求。

v1.1 / v1.2 修订内容作为历史记录保留；当前有效方案以 v1.3 各章节为准。

## 0. 本计划的决策基线

本节是本计划的硬约束。后续阶段不得擅自改变这些决定。

### 0.1 两级角色保持不变

项目继续只使用现有两种角色：

- `admin`：管理员。
- `user`：普通用户。

不新增 Owner、Super Admin、后台专用角色、权限组或动态角色表。所有新准入判断都基于当前用户记录中的 `role` 字段。

### 0.2 Console 只允许管理员完成后台登录

Console 登录表单提交以后，后端必须先验证账号密码和账号状态，再基于数据库事务锁定后的最新角色判断是否允许进入 Console。

| 账号情况               | Console 登录结果         | 是否创建新 Session | 是否设置新 Cookie |
| ---------------------- | ------------------------ | -----------------: | ----------------: |
| 正常管理员，密码正确   | 登录成功，进入后台       |                 是 |                是 |
| 正常普通用户，密码正确 | 拒绝后台准入，提示无权限 |                 否 |                否 |
| 邮箱不存在或密码错误   | 提示邮箱或密码错误       |                 否 |                否 |
| 管理员账号被封禁/停用  | 返回现有账号状态错误     |                 否 |                否 |
| 后端不可用             | 返回服务不可用           |                 否 |                否 |

普通用户的正确密码不应被误报为密码错误。后端使用现有 `403 ROLE_FORBIDDEN` 表达“凭据正确，但当前身份不具备 Console 访问资格”。

### 0.3 保留网站通用登录接口

现有通用登录接口继续保留：

```text
POST /api/v1/user/auth/login
```

它继续服务网站通用用户认证，`user` 和 `admin` 都可以通过它登录网站。不得把它改成管理员专用接口，也不得因为 Console 增加角色限制而破坏前台用户登录。

### 0.4 保留 Console 注册入口和注册能力

**本计划明确保留以下现有功能，不删除、不隐藏、不禁用，也不迁移到其他页面：**

- Console 登录页的“没有账号？立即注册”入口。
- Console 的 `/register` 页面和注册表单。
- 后端 `POST /api/v1/user/auth/register`。
- 当前注册字段、校验、注册开关及错误处理。
- 注册成功后的既有行为：创建普通用户，不自动登录、不创建 Session、不设置 Session Cookie，然后跳转登录页。

注册用户继续默认是 `role = 'user'`。注册能力与 Console 管理员登录准入是两件不同的事情：普通用户可以注册，但不能凭普通用户身份进入管理后台。

本计划不把“注册入口是否应该出现在管理后台”作为待决定事项；本次明确维持现状。

### 0.5 复用现有 Session、Cookie 和 CSRF 体系

- 继续使用当前服务端 Cookie Session，不引入 JWT。
- 继续使用现有 `__Host-website_session` Cookie，不新增第二种后台 Cookie。
- 继续使用现有 CSRF Token 派生、保存和请求拦截机制。
- 管理员登录成功后，仍由后端下发 Session Cookie，并在响应体返回 CSRF Token。
- 后台登录被拒绝时，不创建 Session、不设置 Cookie、不返回 CSRF Token，也不主动清除浏览器中已经存在的 Cookie 或 CSRF Token。
- 不因本次准入拒绝调用注销接口，不删除用户现有 Session。

### 0.6 不扩展为完整 RBAC

本次只建立“是否允许进入 Console”的管理员准入边界。进入后台后仍按现有两级角色规则执行，所有现有管理员 API 继续由 Backend 的认证中间件和 `requireRole('admin')` 守卫保护。

不增加细粒度权限表、菜单权限配置、页面级角色矩阵或权限编辑界面。

---

## 1. 背景与当前代码事实

本计划基于当前本地工作区只读检查形成。主要文件和职责如下。

### 1.1 Console 认证入口

目录：`E:\full-stack\console\src\features\auth`

| 文件                           | 当前职责                                         | 本次涉及方向                                              |
| ------------------------------ | ------------------------------------------------ | --------------------------------------------------------- |
| `components/login-form.tsx`    | 登录表单、提交状态、Sonner 错误提示、登录后导航  | 将登录请求改为 Console 专用后台登录调用；增加角色拒绝提示 |
| `components/register-form.tsx` | 注册表单与注册结果提示                           | 保持现有行为，不删改注册能力                              |
| `pages/login-page.tsx`         | 登录页与注册链接                                 | 保留注册链接                                              |
| `pages/register-page.tsx`      | 注册页                                           | 保留                                                      |
| `api/auth-api.ts`              | 登录 API、CSRF Token、Session 标记、当前用户加载 | 增加后台登录调用；确保拒绝时不变更 Session 状态           |
| `api/auth-mutations.ts`        | 登录成功后更新当前用户缓存                       | 只在管理员登录成功时写入新的用户和 CSRF 同步状态          |
| `api/auth-queries.ts`          | 当前用户和 CSRF 查询                             | 为角色准入提供已验证的当前用户信息                        |
| `api/auth-route-guards.ts`     | 当前 Session 状态检查和受保护路由守卫            | 增加管理员身份检查                                        |
| `index.ts`                     | Auth Feature 公共导出                            | 导出新的管理员准入守卫/类型（按实际需要）                 |

### 1.2 Console 路由与认证协调

| 文件                                        | 当前代码事实                                                                                      | 本次涉及方向                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `src/routes/_authenticated/route.tsx`       | 当前通过 `requireAuthenticatedRoute()` 检查有效 Session，并按 Session generation 缓存检查 Promise | 改为要求有效 Session 且角色为 `admin`                         |
| `src/routes/_public/route.tsx`              | 当前任何已认证用户都会重定向到 `/`                                                                | 区分管理员与普通用户，避免普通用户无法停留在登录页            |
| `src/app/providers/auth-session-bridge.tsx` | 统一处理认证失效和导航                                                                            | 增加后台角色被拒绝时的协调处理，但不得把它误判成 Session 过期 |
| `src/integrations/auth/auth-events.ts`      | 认证失效与 CSRF Token 清理事件发布/订阅                                                           | 增加独立的运行期角色拒绝事件及订阅接口                        |
| `src/integrations/auth/session-notice.ts`   | 通过 sessionStorage 与订阅机制处理 Session 建立/过期提示                                          | 可复用同一模式增加一次性的 Console 访问拒绝提示               |
| `src/app/layouts/public-layout.tsx`         | 集中展示公开认证页的状态提示                                                                      | 承接直达后台被拒绝后的一次性 Sonner 提示                      |

当前 `getSessionStatus()` 能够判断认证成功、未认证和身份验证失败，但它会在发现任意已认证用户后继续执行 CSRF 同步，因此不能直接用于管理员准入判断。v1.1 固定保留该函数供公开认证路由使用，并新增独立的 `getAdminSessionStatus()` / `requireAdminRoute()`；管理员路由先读取当前用户并检查 `role`，只有 `role === 'admin'` 时才同步 CSRF。

### 1.3 Axios 与 API 契约

| 文件                                                     | 当前职责                                            | 本次涉及方向                                                           |
| -------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| `src/integrations/api/axios-instance.ts`                 | 统一 Axios 实例、CSRF 注入、CSRF 重试、认证失效识别 | 将新后台登录路径列入 CSRF 豁免路径；区分登录拒绝与运行期后台权限被撤销 |
| `src/integrations/api/generated/user/user.ts` 等生成文件 | Orval 生成 API 请求函数和类型                       | 不手工编辑；由新 OpenAPI 契约重新生成                                  |
| `openapi/backend.openapi.json`                           | Orval 唯一契约快照输入                              | 同步后端新接口定义                                                     |
| `orval.config.ts`                                        | 从本地 OpenAPI 快照生成 API 客户端                  | 保持现有配置和生成流程                                                 |
| `scripts/check-api-generated.mjs`                        | 在临时目录重新运行 Orval 并校验生成结果             | 继续使用 `pnpm api:check` 验收                                         |

Console 当前登录错误映射函数为 `loginErrorKey()`，已覆盖 `INVALID_CREDENTIALS`、`RATE_LIMITED`、`ACCOUNT_BANNED`、`ACCOUNT_DISABLED`。本次增加 `ROLE_FORBIDDEN` 映射，并补充中文和英文文案。运行期角色撤销的判断不得只依赖管理员 URL 前缀，因为 Media 管理接口（例如 `/api/v1/media` 和 `/api/v1/media/:id`）也使用管理员守卫。

### 1.4 Backend 用户认证与角色守卫

目录：`E:\full-stack\backend\src\features\users`

| 文件                                 | 当前职责                                                    | 本次涉及方向                                          |
| ------------------------------------ | ----------------------------------------------------------- | ----------------------------------------------------- |
| `service/authenticationService.ts`   | 验证密码、锁定用户安全状态、创建 Session                    | 增加受角色约束的登录用例，复用相同密码与 Session 流程 |
| `service/contracts.ts`               | `UsersService`、`AuthenticationService`、`UsersFacade` 契约 | 暴露后台专用登录用例                                  |
| `service/usersService.ts`            | 组合认证、账户、Session 和管理员服务                        | 接入新增登录用例                                      |
| `service/usersUnavailableService.ts` | 数据库不可用时所有用户服务返回 503                          | 增加新方法的 503 实现                                 |
| `handler/authHandlers.ts`            | 注册、通用登录、登出、当前用户等 HTTP Handler               | 新增后台登录 Route 与 Handler                         |
| `http/authRoutes.ts`                 | 挂载用户认证与管理员用户 API                                | 注册新后台登录路径及 noStore/方法/不可用守卫          |
| `http/roleGuard.ts`                  | 已认证请求的角色守卫                                        | 现有逻辑继续复用，不用于未认证的后台登录请求          |
| `errors/userErrors.ts`               | 用户认证错误                                                | 复用现有 `RoleForbiddenError`，不创建重复错误码       |
| `schemas/authHttpSchemas.ts`         | 登录、注册请求和成功响应 Schema                             | 复用相同登录请求体与登录响应 Schema                   |

Backend 已有 `requireRole('admin')`，并保护 `/admin/users`、`/admin/sessions` 等接口。Site Settings 和 Media 管理能力也有管理员保护。现有 Backend 用户认证与管理员管理接口均已具备角色基础。

### 1.5 当前角色与 Session 决策

现有 Backend 规范已明确：

- 角色固定为 `admin` / `user`。
- 注册始终创建 `user`。
- 管理员可通过现有管理接口调整角色。
- 角色变更不删除 Session。
- 认证中间件每次请求重新读取用户角色，因此角色变更会在后续请求立即影响权限。
- 封禁、停用、改密等现有安全操作按既有规则撤销 Session。

本计划遵守这些已批准的决策，不重新讨论或修改 Session 生命周期。

---

## 2. 目标、非目标与边界

### 2.1 本次目标

1. 为 Console 增加一个只允许管理员完成的登录入口。
2. 在 Backend 创建 Session 之前完成管理员角色检查。
3. 普通用户凭据正确时，返回明确的无权限错误，但不建立后台 Session。
4. Console 登录页面使用现有 Sonner 通知展示错误，不引入新 Dialog 或独立错误页。
5. Console 的所有受保护路由均要求有效 Session 和 `admin` 角色。
6. 普通用户已有通用网站 Session 时，仍可停留在 Console 登录页尝试管理员登录；后台准入失败不得注销其普通用户 Session。
7. 后台运行期间角色被降级时，Backend 始终拒绝管理员操作；Console 在收到角色拒绝响应后退出后台视图，但保留有效普通用户 Session。
8. 同步 OpenAPI、Orval 生成客户端、测试和相关文档。

### 2.2 明确不做

- 不把 `/api/v1/user/auth/login` 改成管理员登录接口。
- 不删除、隐藏或禁用 Console 的注册入口、注册页及注册 API。
- 不改变注册成功后的默认角色、响应内容、无 Session 行为或跳转方式。
- 不新增 Cookie 名称、JWT、第二套 Session、后台专属 Token 或新的认证存储。
- 不增加第三种角色、权限表、细粒度 RBAC 或菜单权限管理。
- 不让前端成为权限安全的最终判断方；Backend 仍然是唯一可信授权方。
- 不在普通用户登录后台失败时调用 logout、删除 Session、清除 Cookie 或清理整个用户认证状态。
- 不改变账号状态、密码规则、邮箱规范、用户注册开关和现有通用 IP 限流策略。
- 不修改与本次准入无关的页面 UI、侧边栏、账户资料或其他业务功能。

---

## 3. 目标行为与核心流程

### 3.1 Console 登录表单流程

```text
用户打开 Console /login
        |
        v
输入邮箱和密码，点击登录
        |
        v
POST /api/v1/admin/auth/login
        |
        v
Backend 验证邮箱与密码
        |
        v
锁定用户安全状态并复核密码哈希、账号状态和 role
        |
        +-------------------------------+
        |                               |
        v                               v
      role=admin                     role=user
        |                               |
        v                               v
创建 Session                     返回 403 ROLE_FORBIDDEN
设置 Session Cookie              不创建 Session
返回 CSRF Token                   不设置/清除 Cookie
        |                          不返回 CSRF Token
        v                               |
Console 写入用户和 CSRF 状态             v
导航到后台首页                     停留在登录页
显示登录成功通知                   Sonner 提示无后台权限
```

### 3.2 普通用户的提示文案

中文建议：

> 当前账号无管理后台访问权限。

英文建议：

> This account does not have admin console access.

错误由现有 `loginErrorKey()` 映射到新增的 `auth.login.roleForbidden` 语言键，并继续使用 `toast.info()`。

不创建新 Dialog，不显示独立错误页面，不跳转到网站前台，不自动登出。

### 3.3 错误分类

| HTTP 状态 | 错误码                 | Console 展示/行为          | 是否属于角色拒绝 |
| --------: | ---------------------- | -------------------------- | ---------------: |
|       401 | `INVALID_CREDENTIALS`  | 邮箱或密码错误             |               否 |
|       403 | `ROLE_FORBIDDEN`       | 当前账号无管理后台访问权限 |               是 |
|       403 | `ACCOUNT_BANNED`       | 账号已封禁                 |               否 |
|       403 | `ACCOUNT_DISABLED`     | 账号已停用                 |               否 |
|       429 | `RATE_LIMITED`         | 尝试次数过多，稍后再试     |               否 |
|       503 | `DATABASE_UNAVAILABLE` | 服务不可用                 |               否 |
|      其他 | 其他错误码             | 沿用登录失败兜底提示       |               否 |

错误分类必须使用后端稳定的 HTTP 状态和错误码，不通过英文 message 文本匹配。

### 3.4 现有 Session 的保留规则

后台登录是一个独立的准入尝试，不等于浏览器当前用户 Session 的注销操作。

- 若浏览器当前没有 Session，普通用户登录拒绝后仍然没有 Session。
- 若浏览器当前持有普通用户 Session，普通用户凭据登录拒绝后，原 Cookie、CSRF Token 和服务端 Session 必须继续有效。
- 若浏览器当前存在管理员 Session，任何失败的后台登录请求也不得主动清除它。
- 管理员凭据登录成功时，后端按现有登录语义创建新 Session 并下发同名 Cookie。浏览器会使用新 Cookie；原有其他 Session 不因本次登录被批量删除。
- 不因一次 `ROLE_FORBIDDEN` 触发全局 `AUTH_REQUIRED` 流程，也不设置 Session 过期提示。

---

## 4. Backend API 契约设计

### 4.1 新增后台专用登录接口

```http
POST /api/v1/admin/auth/login
Content-Type: application/json
```

请求体复用现有登录 Schema：

```json
{
  "email": "admin@example.com",
  "password": "Correct-Password!"
}
```

成功响应复用现有 `LoginResponse` / `loginResponseSchema`：

```json
{
  "data": {
    "user": {
      "id": "user-id",
      "username": "admin_name",
      "email": "admin@example.com",
      "nickname": "Admin",
      "avatar": null,
      "role": "admin",
      "status": "active",
      "createdAt": 1796445000,
      "updatedAt": 1796445000
    },
    "csrfToken": "..."
  }
}
```

成功时设置现有 `__Host-website_session` Cookie。响应字段、时间戳和 Cookie 属性与通用登录保持一致，不创建第二套格式。

### 4.2 接口安全与中间件顺序

新接口属于“未认证凭据登录入口”，因此：

- 不声明 Session Cookie security。
- 不挂载要求已有 Session 的 `authMiddleware`。
- 不挂载 CSRF Middleware；与现有登录接口一样不要求 CSRF。
- 仍挂载 `noStore`。
- 仍挂载 `allowMethods('POST')`。
- 仍在数据库不可用时使用现有 `preAuth` / unavailable guard，保证服务不可用优先返回 503。
- 继续接受现有全局 IP/路由限流，不为新接口绕过限流。
- CORS、安全头和统一错误响应沿用 App 级中间件。

特别注意：**不能在新登录接口上直接挂载 `requireRole('admin')`。** 该接口的访问者尚未通过本次凭据登录；角色检查必须针对本次输入的账号密码所对应的数据库用户，而不是浏览器 Cookie 中可能存在的旧用户身份。

### 4.3 响应码约定

| 状态码 | 错误码                 | 含义                                                  |
| -----: | ---------------------- | ----------------------------------------------------- |
|    200 | —                      | 管理员登录成功，设置 Session Cookie 并返回 CSRF Token |
|    400 | `VALIDATION_ERROR`     | 请求体结构或字段不合法                                |
|    401 | `INVALID_CREDENTIALS`  | 邮箱不存在或密码错误                                  |
|    403 | `ROLE_FORBIDDEN`       | 密码正确、账号可用，但角色不是 `admin`                |
|    403 | `ACCOUNT_BANNED`       | 账号被封禁                                            |
|    403 | `ACCOUNT_DISABLED`     | 账号被停用                                            |
|    405 | `METHOD_NOT_ALLOWED`   | 非 POST 方法                                          |
|    429 | `RATE_LIMITED`         | 命中现有请求限流                                      |
|    503 | `DATABASE_UNAVAILABLE` | 用户/数据库服务不可用                                 |

`ROLE_FORBIDDEN` 复用现有错误类型和错误响应结构，不新建 `CONSOLE_ACCESS_DENIED` 等重复错误码。

### 4.4 角色信息的泄露边界

为了满足“密码正确的普通用户得到无后台权限提示”的产品要求，后台专用登录接口会在密码验证成功之后区分普通用户和管理员。

必须保持以下顺序：

1. 校验请求结构。
2. 查询账号。
3. 验证密码；邮箱不存在和密码错误继续统一返回 `401 INVALID_CREDENTIALS`。
4. 打开事务并锁定用户安全状态。
5. 在锁内复核密码哈希没有变化。
6. 检查账号状态。
7. 检查锁定后的最新角色。
8. 只有角色为 `admin` 才创建 Session。

不能在密码验证之前返回 `ROLE_FORBIDDEN`，否则会泄露邮箱是否存在或账号角色。不得在错误响应中返回用户对象、角色详情、Session Token 或 CSRF Token。

---

## 5. Backend Service 与 Handler 实施设计

### 5.1 Service 层复用认证逻辑

不复制一份完整登录实现，也不在 Handler 中自行查询用户或密码哈希。

建议在 `authenticationService.ts` 中提取可复用的内部登录流程，例如：

- 通用登录：允许角色集合为 `admin + user`。
- 后台登录：允许角色集合只有 `admin`。

对外 Service API 可使用明确的 `loginAdmin(input)` 方法；内部共用同一套密码验证、行锁、状态检查、Session 生成和 CSRF Token 派生逻辑。

具体命名可按现有项目命名习惯审查，但必须让通用登录和管理员登录的角色限制在类型/调用点上清晰可见。

### 5.2 复用现有行锁协议

管理员登录必须复用当前 `lockSecurityState` 机制，不得使用事务外查询得到的旧角色做授权决定。

锁内检查使用最新 `state.role`：

- `admin`：允许继续创建 Session。
- `user`：抛出既有 `RoleForbiddenError`。
- 其他状态：继续使用现有 `throwIfAccountUnavailable()` 行为。

角色检查应发生在密码哈希复核与账号状态校验之后、Session 插入之前。

这样可以覆盖登录与管理员角色修改并发的情况：

- 如果角色降级先提交，等待中的后台登录在锁内看到 `user`，不会创建 Session。
- 如果后台登录先创建 Session、随后管理员角色被降级，后续认证请求会重新读取最新角色，后台 API 不再允许该 Session 执行管理员操作。

### 5.3 Service 契约及不可用实现同步

新增方法后，需要同步更新：

- `AuthenticationService` 类型。
- `UsersService` / `UsersFacade` 类型。
- `createAuthenticationService()`。
- `createUsersService()` 组合。
- `createUnavailableUsersService()`，确保数据库不可用时新方法明确抛出 `UsersUnavailableError`。
- 使用 `UsersFacade` 的测试 Fake、测试 Harness 和 mock。

不得通过可选方法、运行时猜测或绕过类型检查让新方法只在真实服务中存在。

### 5.4 Handler 与路由

在 `handler/authHandlers.ts` 中增加后台登录 Route 和 Handler：

- 请求 Schema 复用现有登录请求体。
- 成功响应复用现有 Login Response。
- 只在 Service 成功返回后调用 `setSessionCookie()`。
- RoleForbidden、InvalidCredentials、AccountUnavailable 等异常由统一错误处理器转换。
- 失败路径不得调用 `setSessionCookie()` 或 `clearSessionCookie()`。

在 `http/authRoutes.ts` 中挂载：

```text
/admin/auth/login
  -> noStore
  -> allowMethods('POST')
  -> unavailable preAuth（若用户服务不可用）
  -> adminLogin Handler
```

该 Route 不与已认证的 `/admin/users`、`/admin/sessions` 管理操作共用 `adminAuthed` Middleware；它属于登录入口，不要求先有 Cookie Session。

---

## 6. Console API 接入与错误处理

### 6.1 OpenAPI 与 Orval

后端完成接口定义后：

1. 从 Backend 当前生成的 `/api/v1/openapi.json` 获取更新后的契约。
2. 更新 `console/openapi/backend.openapi.json`。
3. 检查新接口的 operationId、tag、requestBody、success response、403/401/429/503 响应。
4. 运行 `pnpm api:generate`。
5. 检查生成客户端函数和 Schema，不手工修改 `src/integrations/api/generated/**`。
6. 运行 `pnpm api:check`，确认生成文件与快照一致。

新接口建议使用明确的 `operationId: loginAdmin`，tag 归入现有 `admin` 分组；最终以 Backend 的 OpenAPI 生成结果为准。

### 6.2 Axios CSRF 豁免

在 `src/integrations/api/axios-instance.ts` 的 `CSRF_EXEMPT_PATHS` 中加入：

```text
/api/v1/admin/auth/login
```

保留原有：

- `/api/v1/user/auth/login`
- `/api/v1/user/auth/register`

验证新后台登录请求不会携带旧 CSRF Token。新后台登录仍然由浏览器自动发送 Cookie（如果已有 Cookie），但不依赖 Cookie 完成此次凭据认证。

### 6.3 Auth API 与 Mutation

Console 登录表单只能调用后台专用登录 API。

本计划固定采用唯一 API 方法 `loginAdmin(input: LoginInput)`：在 `auth-api.ts` 导出 `loginAdmin()` 并调用 Orval 生成的 `loginAdmin` 请求函数；现有 `useLoginMutation` 只负责调用该方法，不再保留 `login()` 的双路径选择，也不调用 `/api/v1/user/auth/login`。`LoginInput` 继续表示登录请求体，但其来源/结构必须与新后台登录 operation 的 Orval 请求类型保持一致。同步更新 `login-form.tsx`、`auth-mutations.ts`、`auth-api.test.ts`、`auth-api.integration.test.ts` 及相关 mocks，避免测试仍模拟旧通用登录函数。

成功时继续复用现有 Auth 生命周期：

1. 开始新的 Session generation。
2. 保存响应 CSRF Token。
3. 清除过期 Session 提示。
4. 标记 Session 已建立。
5. 将返回的管理员用户写入 `authKeys.currentUser`。
6. 标记 CSRF Query 同步完成。
7. Console 导航到 `/`。

失败时：

- 不写入新用户缓存。
- 不把 `currentUser` 预设为 `null`。
- 不删除现有 Auth Query。
- 不改变现有 CSRF Token。
- 不递增 Session generation。
- 不清除 Session 已建立标记。
- 不触发 Session 过期提示。
- 只把错误交给登录表单展示。

### 6.4 登录表单

在 `login-form.tsx` 的 `loginErrorKey()` 中增加：

```text
ROLE_FORBIDDEN -> auth.login.roleForbidden
```

中文和英文语言文件同时补充对应文案。

登录表单继续沿用：

- React Hook Form 与现有 Zod Schema。
- 当前提交 pending 状态。
- `waitMinimumSubmitFeedback()`。
- 现有 Sonner `toast.info()`。
- 管理员成功后的现有 `navigate('/')` 和成功提示。

不新增 Dialog、AlertDialog、全屏无权限页，也不把普通用户角色拒绝处理成通用网络错误。

---

## 7. Console 全局路由与运行期权限检查

### 7.1 受保护根路由必须验证管理员身份

本计划固定采用新增 `getAdminSessionStatus()` 和 `requireAdminRoute()`，不改变现有 `getSessionStatus()` 的公开路由职责，也不把一般认证检查改造成带角色分支的混合接口。

`getAdminSessionStatus()` 返回以下互斥状态：

- `admin`：`/api/v1/user/me` 返回有效管理员，且管理员所需 CSRF 同步成功。
- `user`：`/api/v1/user/me` 明确返回 `role === 'user'` 的有效普通用户；此状态在角色判断后立即返回，不请求 `/api/v1/user/auth/csrf`。
- `unauthenticated`：当前用户接口按现有语义确认没有有效 Session。
- `verification-failed`：用户身份或管理员 CSRF 状态无法可靠验证；不得推断为普通用户或管理员。

检查顺序固定为：

1. 以 `staleTime: 0` 读取最新 `/api/v1/user/me` 结果。
2. 若无用户，返回 `unauthenticated`；若查询失败，返回 `verification-failed`。
3. 若 `user.role === 'user'`，返回 `user`，不得先执行 CSRF 同步。
4. 若 `user.role === 'admin'`，执行现有 `csrfSyncQueryOptions`；成功返回 `admin`，失败返回 `verification-failed`。
5. 若角色不是已知的 `admin` 或 `user`，返回 `verification-failed`，不得把未知角色降格为普通用户。

两个异步步骤的取消语义必须与现有 `getSessionStatus()` 一致：在 currentUser Query 和 CSRF Query 各自的 `catch` 中，若 `isCancelledError(error)` 则原样重新抛出；只有非取消错误才转换为 `verification-failed`。`requireAdminRoute()` 不得捕获取消并将其变成 `/login` 重定向。

`requireAdminRoute()` 按状态处理：未认证时沿用现有 Session 过期 notice 和 `/login` replace 导航；普通用户时发布独立的 Console 准入拒绝 notice 并导航 `/login`；验证失败时沿用 Fail Closed 行为导航 `/login`；管理员才允许进入后台。`src/routes/_authenticated/route.tsx` 必须调用 `requireAdminRoute()`。

普通用户被路由守卫拒绝，不得调用 logout，也不得清理浏览器当前有效 Session。

`src/routes/_public/route.tsx` 固定采用方案 A，继续调用现有 `getSessionStatus()`，不新增 `getPublicSessionStatus()`，也不改造 `getSessionStatus()` 的返回类型。`getSessionStatus()` 内部会以 `staleTime: 0` 成功获取当前用户并写入 Query Cache；仅当它返回 `authenticated` 后，公开路由再读取：

```ts
const user = context.queryClient.getQueryData<AuthUser | null>(
  currentUserQueryOptions.queryKey,
)
```

这里使用从 `#/features/auth` 公共入口导出的 `currentUserQueryOptions`，不深层导入 Feature 内部文件。实现时必须显式传入 `AuthUser | null` 泛型或用局部类型守卫核验 `user` 结构与 `role`，不得使用无类型的 `unknown` 直接访问 `role`，也不得用不安全的 `as` 断言跳过校验。这个读取必须紧跟在同一次 `getSessionStatus()` 成功之后，不额外发起第二次用户请求：

- `user.role === 'admin'`：清除过期 Session notice，并按现有规则 replace 导航到 `/`。
- `user.role === 'user'`：清除过期 Session notice，留在当前 `/login` 或 `/register` 页面；普通用户可以尝试管理员登录，也可以继续使用注册页面。
- Query Cache 中没有用户，或角色不是已知的 `admin` / `user`：按身份无法可靠确认处理，返回 `sessionCheckFailed: true` 并 Fail Closed；不得默认当作 admin、user 或匿名用户，也不得重定向后台。

该方案保留公开路由既有 CSRF 行为：`getSessionStatus()` 仍先同步 CSRF，再由公开路由读取用户角色。因此，已登录普通用户访问 `/login` 或 `/register` 时仍可能请求 `/api/v1/user/auth/csrf`；这属于已存在的公开 Session 检查行为。只有 `getAdminSessionStatus()` 明确保证普通用户在管理员角色判断后跳过 CSRF 同步。

### 7.2 普通用户访问公开认证路由

按上节方案 A 调整 `src/routes/_public/route.tsx` 的身份分流。角色来源是 `getSessionStatus()` 刚完成的 currentUser Query 缓存数据，而不是 `getSessionStatus()` 的返回值；公开路由不得尝试从 `'authenticated'` 字符串推断角色。

| 当前身份         | 访问 `/login`                      | 访问 `/register`                   |
| ---------------- | ---------------------------------- | ---------------------------------- |
| 未登录           | 正常显示登录页                     | 正常显示注册页                     |
| 已登录管理员     | 重定向后台首页                     | 重定向后台首页                     |
| 已登录普通用户   | 保持登录页，允许提交管理员凭据     | 保留注册页和现有注册能力           |
| Session 验证失败 | 按既有公开页规则展示表单和验证提示 | 按既有公开页规则展示表单和验证提示 |

这个调整是为了避免“用户已经登录网站前台，但因为存在有效普通用户 Session 而无法使用 Console 管理员登录页”的问题。

管理员仍不能通过公开登录/注册页停留在认证界面；普通用户仍可以使用现有注册页面和注册 API。

### 7.3 直达后台路由的提示

普通用户直接访问 `/` 或任意 `/_authenticated/*` 路由时：

1. Backend `/user/me` 返回有效普通用户身份。
2. Console 守卫识别角色不是 `admin`。
3. 标记一次性 Console 准入拒绝提示。
4. 使用 replace 导航返回 `/login`。
5. 公共布局消费一次性提示，并使用同一条 Sonner 文案提示无管理后台权限。

建议沿用现有 `session-notice.ts` 的 sessionStorage + 订阅模式，新增独立于 Session 过期通知的 Console 准入通知。该通知只用于 UI 一次性反馈，不承载授权状态，也不参与 Backend 决策。

### 7.4 运行期间角色被降级

角色变更不删除 Session 是现有已批准决策，不能为了 Console 准入擅自改成删除所有 Session。

因此需要处理运行期的 `403 ROLE_FORBIDDEN`。识别条件必须固定为 **HTTP `status === 403` 且归一化错误码 `code === 'ROLE_FORBIDDEN'`**：

- 不得通过 `/api/v1/admin/` URL 前缀识别，因为 Media 管理接口 `/api/v1/media`、`/api/v1/media/:id` 等也可能由管理员守卫返回该错误。
- 仅排除后台登录端点 `/api/v1/admin/auth/login`，且必须先规范化请求路径再做精确路径相等比较：从 Axios `url` / `baseURL` 解析 pathname，去除 query/hash 和末尾斜线；不以前缀、子串或请求方法猜测。
- 除该精确登录路径外，只要响应同时满足 `403 + ROLE_FORBIDDEN`，就应发出运行期角色拒绝事件；不要维护 `/api/v1/admin/` 之类的 URL allowlist。
- Axios 基础设施只负责按上述状态码/错误码/精确排除规则识别并发出角色拒绝事件，不直接操作 QueryClient 或 Router。
- `src/integrations/auth/auth-events.ts` 增加独立的 Role Forbidden event type、`notifyRoleForbidden()` 和 `subscribeToRoleForbidden()`；不得复用 `AUTH_REQUIRED` 的认证失效事件类型。
- `AuthSessionBridge` 负责协调：清除/失效管理员页面的数据缓存、移除当前用户 Query 的旧缓存以便重新读取最新角色、跳转 `/login`，并生成一次性无权限提示。
- Bridge 使用独立于现有 `navigatingRef` 的 `roleForbiddenHandledRef` 去重锁：首次事件必须同步设置锁，再执行管理员缓存清理、notice 和导航；锁有效期间的并发事件直接忽略，确保不重复标记通知、清理缓存或发起导航。
- 为避免用角色拒绝事件之前已启动的 currentUser 请求解锁，Bridge 在处理事件时必须 `await queryClient.cancelQueries({ queryKey: authKeys.currentUser, exact: true })` 完成取消，再 `removeQueries({ queryKey: authKeys.currentUser, exact: true })` 移除旧结果，然后才导航 `/login`。路由后续执行的身份检查因此会发起一轮新的 currentUser fetch。
- Bridge 必须在挂载期间通过 `queryClient.getQueryCache().subscribe()` 监听 Query Cache，并在卸载时取消订阅。只处理 `event.type === 'updated'` 且精确匹配 `authKeys.currentUser` 的 Query；推荐比较 `event.query.queryHash` 与 `hashKey(authKeys.currentUser)`，不要比较 QueryKey 数组引用。
- 角色拒绝锁已设置后，只有观察到该 Query 的 `action.type === 'fetch'` 才把 `adminVerificationStartedAfterRoleForbiddenRef` 标为 true。
- TanStack Query v5 的 `QueryCacheNotifyEvent` 中 `action.type` 没有 `'cancel'`；`cancelQueries()` 会通过 `action.type === 'setState'` 回退状态并令 `query.state.fetchStatus === 'idle'`。因此等待标记在以下任一情况清除：非 manual 的 `action.type === 'success'`、`action.type === 'error'`，或处理事件时 `query.state.fetchStatus === 'idle'`（覆盖取消；匹配 Query 的 `removed` 事件也应清理挂起标记）。
- `action.type === 'success'` 且 `action.manual === true`（`queryClient.setQueryData()` 写入）时必须先于等待标记清理直接返回：不得清除仍在飞行中的真实 fetch 的等待标记，也不得复位锁。只有角色拒绝事件之后新发起的真实 fetch 产生非 manual `action.type === 'success'` 且 `query.state.data?.role === 'admin'` 时，才同时清除等待标记并复位 `roleForbiddenHandledRef`。`action.type === 'failed'` 只是重试过程中的中间状态，不得清除等待标记或复位锁。
- 角色拒绝之后的新 fetch 若返回 `user`、请求失败或被取消，只清除等待标记，不得复位角色拒绝锁；角色拒绝之前已发起的 fetch，即使之后才成功返回 admin，也不得复位。不得在导航 Promise 完成、登录 Mutation 写入缓存（manual success）或仅因旧缓存仍有 admin 数据时复位。管理员重新登录后跳转后台触发的新身份检查、或普通用户晋升后重新打开公开路由触发的新身份检查，均可按上述 fetch → 非 manual success 流程复位。
- 调用 `clearCsrfToken()` 并移除 csrf Query 缓存，使 Session generation +1，从而让 `_authenticated/route.tsx` 的 `sessionChecks` 成功缓存自然失效；回到公开页后由 `getSessionStatus()` 为仍有效的 Session 重新同步 CSRF Token。不清除 Session Cookie、不调用 logout、不标记 Session expired。
- `/api/v1/admin/auth/login` 返回 `ROLE_FORBIDDEN` 是正常的表单业务错误，应由 LoginForm 自己 toast，不能触发 Bridge 导航或运行期无权限通知。
- 不得把 `403 CSRF_TOKEN_INVALID` 当成角色拒绝；CSRF 错误继续走现有 CSRF 重试/错误处理规则。

Backend 每次认证请求重新读取角色，仍是最终安全边界。若管理员被降级，后端会立即阻止其后续管理 API；Console 在收到拒绝响应或下一次路由身份检查时退出后台界面。没有推送机制时，不承诺在无任何请求发生的瞬间自动感知角色变化。

### 7.5 角色被提升

普通用户被提升为管理员后，现有 Session 不会被删除。后续进入 Console 时，当前用户查询必须从 Backend 重新获取最新角色：

- 新角色为 `admin`：完成 CSRF 初始化后可以进入 Console。
- 不得依赖旧缓存中的 `role: 'user'` 永久阻止其进入。
- `_authenticated/route.tsx` 当前 `sessionChecks` 缓存会在检查 Promise reject 时通过既有 `catch` 清除对应缓存项；v1.1 要求**保持现有 catch 清理行为**，不额外新增一套缓存失效机制。
- 登录成功建立新 Session 时，现有 generation 机制仍应使旧的路由检查缓存失效。

---

## 8. CSRF、Cookie 与缓存安全要求

### 8.1 Cookie 行为

| 场景                   | Cookie 行为                       |
| ---------------------- | --------------------------------- |
| 管理员后台登录成功     | 设置现有 `__Host-website_session` |
| 普通用户后台登录被拒绝 | 不设置 Cookie，不清除既有 Cookie  |
| 密码错误               | 不设置 Cookie，不清除既有 Cookie  |
| 后端 503               | 不设置 Cookie，不清除既有 Cookie  |
| 直达后台被前端路由拒绝 | 浏览器 Cookie 保持原样            |
| 运行期管理员角色被降级 | 不清 Cookie，不删除 Session       |

不新增 `__Host-console_session` 或其他 Cookie。

### 8.2 CSRF 行为

- 新后台登录与现有登录相同，属于登录前公开端点，不要求 CSRF Header。
- 登录成功后仍返回当前 Session 对应的 CSRF Token。
- 后续管理写请求仍由 Axios 自动注入 CSRF Header。
- `ROLE_FORBIDDEN` 不是 CSRF 失败，Axios 不得按其执行 CSRF 重试；运行期角色拒绝由 Bridge 调用 `clearCsrfToken()` 并移除 csrf Query 缓存以递增 Session generation、失效父路由检查缓存，公开页随后为仍有效的 Session 重新同步 CSRF Token。
- 普通用户已有 CSRF Token 时，后台登录拒绝不得覆盖或删除它。

### 8.3 Query Cache 行为

- 登录成功：按现有规则更新当前用户与 CSRF Query 标记。
- 登录失败：不修改认证 Query 和私有用户缓存。
- 普通用户被 Console 路由守卫拒绝：不把当前用户缓存设为 `null`。
- 运行期收到管理员 API 的 `ROLE_FORBIDDEN`：清除过期/受保护的管理员数据缓存、内存 CSRF Token 与 csrf Query 缓存以递增 Session generation 并失效父路由检查缓存；移除当前用户缓存，回到公开页后重新验证并重新同步 CSRF；保留 Session Cookie 与认证身份事实。
- 不得无差别清空整个 QueryClient，也不得因为 Console 无权限而删除普通用户在网站前台合法使用的所有会话数据。
- 新增的管理员业务 Query 应有明确 Feature Query Key，以便后续按管理员数据域精确清理。

---

## 9. 分阶段实施步骤

各阶段按顺序执行。每阶段完成后先检查 diff 和测试结果，再进入下一阶段；不得一次性批量修改后再猜测问题来源。

### 阶段 0：实施前基线与契约确认

**目标：** 固定本次变更的真实基线，避免覆盖用户已有修改或误读 API 契约。

任务：

1. 重新检查 Console、Backend 当前分支及工作区状态。
2. 保留现有未跟踪文件，不覆盖或清理。
3. 读取最新 Backend 用户模块代码与用户 Service Fake。
4. 确认 Backend 现有 `RoleForbiddenError` 响应结构。
5. 确认当前 Backend OpenAPI 生成结果来源和 Console 快照同步方式。
6. 确认 `/admin/auth/login` 没有与其他路由冲突。
7. 确认现有全局限流会覆盖该新路径。
8. 记录两端 `git status --short --branch`；工作区里已有的个人资料计划等未跟踪文件必须原样保留。后续需要提交时，按本次实际变更路径显式暂存，禁止使用 `git add -A` 或 `git add .` 把无关未跟踪计划一起提交。

验收：

- 代码基线与本计划的路径事实一致。
- 不改动数据库 Schema，不需要数据库迁移。
- 不修改通用登录与注册现有契约。
- 明确本次只新增一个登录 API 和前端准入逻辑。

### 阶段 A：Backend 认证 Service 增加管理员登录用例

**目标：** 在不复制认证实现的前提下，新增受角色限制的登录 Service。

任务：

1. 提取/复用现有认证登录内部流程。
2. 保留现有 `login(input)` 的通用角色行为。
3. 新增明确的管理员登录 Service 方法。
4. 将角色检查放在密码验证、密码哈希锁内复核及账号状态检查之后。
5. 使用锁定后的 `state.role` 判断，而非事务外 UserRecord 的旧值。
6. 仅在 role 为 `admin` 时继续生成 Session Token、CSRF Token 并插入 Session。
7. role 为 `user` 时抛出现有 `RoleForbiddenError`，事务内不得插入 Session。
8. 同步 Service 接口、组合层、不可用 Service 和测试 Harness。

验收：

- 通用登录依然允许 user/admin。
- 管理员登录只允许 admin。
- 普通用户正确密码返回 RoleForbidden，Session 数量不增加。
- 错误密码仍然是 InvalidCredentials，不暴露角色。
- 锁内 role 变化能够影响本次准入判断。
- TypeScript 严格类型检查通过。

### 阶段 B：Backend Handler、路由和 OpenAPI

**目标：** 将 Service 能力暴露为稳定后台登录 API。

任务：

1. 在 `authHandlers.ts` 增加后台登录 Route 和 Handler。
2. 复用 Login Request、Login Response Schema。
3. 增加 `403 ROLE_FORBIDDEN` 等完整 OpenAPI 错误响应。
4. 在 `authRoutes.ts` 挂载 `POST /admin/auth/login`。
5. 确保中间件顺序为 noStore → allowMethods → unavailable preAuth → Handler。
6. 成功后只设置现有 Session Cookie。
7. 失败路径不设置 Cookie，也不清 Cookie。
8. 确认新登录端点不要求既有 Session 或 CSRF。

验收：

- 管理员 HTTP 登录返回 200、Cookie、用户摘要和 CSRF Token。
- 普通用户凭据正确返回 403，响应中没有 Set-Cookie。
- 错误密码返回 401，且不暴露角色。
- 数据库不可用返回 503。
- 非 POST 返回 405。
- 新路径仍受统一限流、CORS、noStore 和安全头保护。
- Backend OpenAPI 能准确描述新增接口。

### 阶段 C：Backend 测试与文档闭环

**目标：** 证明 Service 与 HTTP 层不存在“拒绝但创建了 Session”或“拒绝时清掉旧 Cookie”的问题。

任务：

1. 扩展 `authenticationService.test.ts`。
2. 扩展 `authRoutes.test.ts`。
3. 更新所有 UsersFacade mock 和 unavailable service 测试。
4. 补充 OpenAPI Route 结构断言。
5. 更新 `docs/users-system-http-api-design.md` 登录接口章节。
6. 更新 `docs/users-system-development-standard.md` 中认证入口和角色准入说明。
7. 保留现有 ADR 决策，不改写已接受的历史 ADR。

验收：

- 后端 Service、HTTP、OpenAPI 测试通过。
- 新错误码复用 `ROLE_FORBIDDEN`。
- 没有数据库迁移或用户数据清理。
- 文档的成功/错误状态码、Session 和 CSRF 语义与代码一致。

### 阶段 D：Console OpenAPI 和 API Client 接入

**目标：** Console 通过既有 Orval 流程获得新接口，不手写生成代码。

任务：

1. 获取更新后的 Backend OpenAPI JSON。
2. 更新 `openapi/backend.openapi.json`。
3. 检查新 Route 的 operationId、Tag、请求体和响应码。
4. 执行 `pnpm api:generate`。
5. 检查生成文件中的请求路径和类型。
6. 执行 `pnpm api:check`。
7. 在 Axios `CSRF_EXEMPT_PATHS` 中增加新后台登录路径。
8. 扩展 CSRF Interceptor 测试，覆盖新登录路径不注入 CSRF Header。

验收：

- 生成客户端准确指向 `/api/v1/admin/auth/login`。
- 生成响应类型与 Backend OpenAPI 一致。
- 生成代码不包含手工改动。
- `pnpm api:check` 通过。
- 新后台登录请求不附带 CSRF Token。

### 阶段 E：Console Auth API、Mutation 与登录提示

**目标：** 将 Console 登录页面切换为管理员登录，并复用现有 Auth 状态体系。

任务：

1. 在 `auth-api.ts` 接入后台登录生成 API。Orval 生成模块中的请求函数必须显式别名导入，例如 `import { loginAdmin as loginAdminRequest } from '...'`（模块路径按实际 Orval 生成结果确定）；包装层再导出 `loginAdmin(input: LoginInput)` 并调用 `loginAdminRequest()`，避免导入名与本地包装函数冲突。不得为了命名而手工修改 Orval 生成文件。
2. `useLoginMutation` 必须调用包装层 `loginAdmin()`，不得保留调用通用 `login()` 的分支。
3. 保证只在成功时调用现有 `beginSession()`、写入 CSRF Token 和 Session 建立标记。
4. 保证失败时不修改当前用户、CSRF、Session generation 和过期通知状态。
5. 保持 Mutation 只在成功时写入用户缓存。
6. 在 `loginErrorKey()` 增加 `ROLE_FORBIDDEN`。
7. 在 `zh-CN.json`、`en.json` 增加角色拒绝提示。
8. 保留 Sonner、提交中状态、最短反馈时间和成功导航。
9. 保留 Login Page 的注册链接，以及 Register Page、Register Form 和注册 API；不得删减注册功能。
10. 更新 `LoginInput` 的来源/类型映射、`auth-api.test.ts`、`auth-api.integration.test.ts`、`auth-queries.test.tsx` 和 `auth-mutations` 相关 mocks，使所有成功/失败用例都验证新生成的后台登录 API；不得只改生产调用点而继续 mock 旧 `login()`。

验收：

- 管理员登录成功后现有 Auth Query、CSRF 和导航流程正常。
- 普通用户正确密码时登录页停留不动，仅显示无后台权限提示。
- 错误密码仍显示邮箱或密码错误。
- 失败时旧 Cookie/Token/Session 状态不被前端清理。
- 注册入口和注册流程完整保留。

### 阶段 F：Console 路由管理员准入与通知

**目标：** 防止普通用户绕过登录表单直接打开后台。

任务：

1. 在 `auth-route-guards.ts` 新增 `getAdminSessionStatus()` 与 `requireAdminRoute()`；现有 `getSessionStatus()` 保留给公开路由。
2. `getAdminSessionStatus()` 先用 `staleTime: 0` 验证 `/user/me` 和 `role`；普通 `user` 直接返回，不执行 `csrfSyncQueryOptions`；只有 `admin` 才同步 CSRF。
3. 更新 `_authenticated/route.tsx`，改为调用 `requireAdminRoute()`，后台根路由只允许 admin。
4. 更新 `_public/route.tsx`，固定执行方案 A：保留 `getSessionStatus()`，在其返回 `authenticated` 后使用从 Auth Feature 公共入口导出的 `currentUserQueryOptions.queryKey` 调用 `queryClient.getQueryData()` 读取刚刷新用户；按 admin/user 分流。缓存缺失或角色未知时设置 `sessionCheckFailed: true` 并 Fail Closed。普通用户仍按原 `getSessionStatus()` 路径完成已有 CSRF 同步。
5. 普通用户访问 `/` 或其他受保护页面时跳回 `/login`，并保留现有 Cookie、Session 和 CSRF Token。
6. 新增独立的一次性 Console 准入拒绝 notice，复用现有 session-notice 发布/订阅模式。
7. 在 PublicLayout 中消费该 notice 并使用 Sonner 展示同一文案。
8. 保持 Session 过期提示只对应真实 `AUTH_REQUIRED`，不与 `ROLE_FORBIDDEN` 混淆。
9. 保证 admin 登录后 Session generation 变化会使旧路由检查缓存失效；保留 `_authenticated/route.tsx` 现有 `sessionChecks` Promise reject 后由 `catch` 删除缓存项的行为，不另造缓存机制。
10. 在 `src/test/router-test-utils.tsx` 为 `RouterTestOptions` 增加 `role: 'admin' | 'user'` 可选项。保持默认 `user` 以避免隐式改变既有夹具语义；Console Shell / 页面渲染集成测试（`-console-page.integration.test.tsx`、`console-sidebar-nav.test.tsx`、`-placeholder-routes.test.tsx`）显式传入 `role: 'admin'`，若同时配置 `mobile` 等选项则合并传入，不覆盖其他选项；并按管理员身份更新相关角色文案断言；专门验证普通用户拒绝的测试显式传入 `role: 'user'`。

验收：

- 未登录用户仍正常看到登录/注册页。
- 已登录普通用户可以停留在登录页尝试管理员登录。
- 已登录普通用户可以继续访问保留的注册页面。
- 已登录管理员访问登录/注册页仍按现有规则进入后台。
- 普通用户直接打开后台 URL 会被拒绝并返回登录页。
- 普通用户原有 Session、Cookie、CSRF Token 不被删除。
- 管理员刷新页面可以恢复身份并进入后台。

### 阶段 G：运行期角色撤销与 Bridge

**目标：** 处理管理员被降级但当前页面已经打开的情况。

任务：

1. 在 Axios 响应层仅按 `status === 403 && code === 'ROLE_FORBIDDEN'` 识别，不根据 `/api/v1/admin/` 前缀判断。
2. 从 `config.url` / `config.baseURL` 规范化 pathname（去除 query/hash 和末尾斜线）后，只精确排除 `/api/v1/admin/auth/login`；必须覆盖 `/api/v1/media`、`/api/v1/media/:id` 等非 `/admin/` 前缀的管理员接口。
3. 在 `src/integrations/auth/auth-events.ts` 增加独立的 Role Forbidden 事件发布/订阅；角色事件只通知应用层，不让 Axios 直接访问 QueryClient 或 Router。
4. `AuthSessionBridge` 订阅新事件。
5. Bridge 清理管理员受保护数据的缓存，并使当前用户缓存重新读取 Backend 最新身份。
6. Bridge 处理角色拒绝时先同步设置 `roleForbiddenHandledRef`；随后等待 `queryClient.cancelQueries({ queryKey: authKeys.currentUser, exact: true })` 完成，移除旧 Query Cache，再导航 `/login`。这样登录页/路由重新验证会在角色拒绝事件之后发起新的 currentUser fetch，不会与事件前的 in-flight 请求共用结果。
7. Bridge 通过 `queryClient.getQueryCache().subscribe()` 订阅 Query Cache 事件并在卸载时取消订阅；只处理 `event.type === 'updated'` 且 `queryHash` 精确匹配 `authKeys.currentUser` 的 Query。锁已设置后遇到 `action.type === 'fetch'` 时记录 `adminVerificationStartedAfterRoleForbidden = true`；等待标记在非 manual `success`、`error`、`query.state.fetchStatus === 'idle'`（覆盖取消）或匹配 Query 的 `removed` 事件时清除；只有非 manual `success`（`action.manual !== true`）且 `query.state.data?.role === 'admin'` 时才复位 `roleForbiddenHandledRef`。`action.type === 'failed'` 是重试中间态，不得清除等待标记或复位锁；`action.type === 'success'` 且 `action.manual === true` 时必须直接返回，不得清除仍在飞行中的真实 fetch 的等待标记；`action.type` 不存在 `'cancel'`，取消通过 `setState` + `fetchStatus: 'idle'` 表达。
8. 若后续 fetch 返回 `role === 'user'`、请求失败或被取消，只结束本轮等待而不复位去重锁；事件前已开始的 fetch 成功也不得复位。不能只因缓存中曾经存在 admin 数据、收到登录结果写缓存（`setQueryData()` 的 manual success）、或导航 Promise 完成就复位。
9. Bridge 使用 `roleForbiddenHandledRef` 对整个事件处理流程做并发去重，不只依赖 `navigatingRef`；首次事件只执行一次缓存清理、notice 和导航。
10. Bridge 跳转 `/login` 并发出一次性无权限提示。
11. 调用 `clearCsrfToken()` 并移除 csrf Query 缓存以递增 Session generation、失效父路由检查缓存；不清除 Session Cookie，不调用 logout，不标记 Session 过期，公开页按需重新同步 CSRF Token。
12. 不将 `CSRF_TOKEN_INVALID`、`AUTH_REQUIRED` 与 `ROLE_FORBIDDEN` 混为一类。

验收：

- 管理员降级后下一次受保护 API 请求返回 403，Console 离开后台界面。
- 普通用户 Session 仍保持有效。
- 管理员重新登录或被提升后，可以重新通过准入检查。
- 普通用户后台登录表单得到的 `ROLE_FORBIDDEN` 只显示表单 Toast，不误触发 Bridge。
- 并发多个角色拒绝响应不会重复导航或重复通知。

### 阶段 H：联调、回归、质量门禁和实施记录

**目标：** 验证前后端完整闭环，没有破坏通用用户登录与注册能力。

任务：

1. 使用真实 Backend 与 Console 本地开发环境联调。
2. 分别验证无 Cookie、已有普通用户 Cookie、管理员 Cookie 三种浏览器状态。
3. 验证普通用户登录拒绝后 Cookie 与当前 Session 保留。
4. 验证管理员登录成功后 Console 页面刷新仍保持管理员身份。
5. 验证直接导航后台 URL 的拦截。
6. 验证管理员角色被降级后的 API 拒绝和 Console 导航。
7. 验证普通用户被提升后的重新准入。
8. 验证注册入口、注册页、注册接口和注册后登录提示均未退化。
9. 更新 Console 实施记录/相关架构说明。
10. 运行两端质量门禁。

验收：

- 所有功能矩阵通过。
- 两端 TypeScript、Lint、测试、构建和 API 生成检查通过。
- 没有修改数据库 Schema、Session Cookie 名称或现有注册契约。
- 所有 diff 仅限本计划批准范围。

---

## 10. 文件变更预期清单

以下为预计涉及文件，并非要求全部文件都必须修改。实际实施时以最小 diff 为原则；如果发现现有结构能复用，就不新增冗余抽象。

### 10.1 Backend 预计文件

| 文件                                                       | 预计改动                          |
| ---------------------------------------------------------- | --------------------------------- |
| `src/features/users/service/authenticationService.ts`      | 共用登录流程并增加管理员角色限制  |
| `src/features/users/service/contracts.ts`                  | 新增后台登录 Service 契约         |
| `src/features/users/service/usersService.ts`               | 组合新用例                        |
| `src/features/users/service/usersUnavailableService.ts`    | 新方法在不可用状态返回 503        |
| `src/features/users/handler/authHandlers.ts`               | 新后台登录 Route/Handler          |
| `src/features/users/http/authRoutes.ts`                    | 挂载后台登录路径                  |
| `src/features/users/service/authenticationService.test.ts` | 认证 Service 角色与 Session 测试  |
| `src/features/users/http/authRoutes.test.ts`               | HTTP Cookie、状态码、OpenAPI 测试 |
| `test/users/usersServiceTestKit.ts` 及相关 Fake            | 按新增契约同步测试工具            |
| `docs/users-system-http-api-design.md`                     | 记录新接口契约                    |
| `docs/users-system-development-standard.md`                | 记录 Console 管理员登录准入规则   |

预计不修改：

- 数据库 Schema、Migration。
- Cookie 名称和 Cookie 属性。
- 现有通用登录路径与响应。
- 注册 Schema、注册 Service 和注册 Handler。
- 现有 Session TTL、CSRF 派生方式。
- `requireRole('admin')` 的既有语义。

### 10.2 Console 预计文件

| 文件                                                           | 预计改动                                    |
| -------------------------------------------------------------- | ------------------------------------------- |
| `openapi/backend.openapi.json`                                 | 同步 Backend 新契约                         |
| `src/integrations/api/generated/**`                            | Orval 自动生成，不手工改                    |
| `src/integrations/api/axios-instance.ts`                       | 新后台登录路径 CSRF 豁免；角色拒绝事件分类  |
| `src/integrations/api/csrf-interceptor.test.ts`                | 新后台登录路径不注入 CSRF 测试              |
| `src/integrations/auth/auth-events.ts`                         | 独立角色拒绝事件类型、发布/订阅接口         |
| `src/features/auth/api/auth-api.ts`                            | 后台登录调用和 Session 成功/失败语义        |
| `src/features/auth/api/auth-mutations.ts`                      | `useLoginMutation` 调用 `loginAdmin()`      |
| `src/features/auth/api/auth-queries.ts`                        | 角色准入所需当前用户信息                    |
| `src/features/auth/api/auth-route-guards.ts`                   | 新增管理员路由守卫                          |
| `src/features/auth/components/login-form.tsx`                  | 角色错误映射                                |
| `src/features/auth/components/auth-forms.test.tsx`             | 登录错误 Toast 行为                         |
| `src/features/auth/api/auth-api.test.ts`                       | 登录 API 成功/失败状态测试                  |
| `src/features/auth/api/auth-api.integration.test.ts`           | 真实 Axios 拦截器集成测试                   |
| `src/features/auth/api/auth-queries.test.tsx`                  | `useLoginMutation` 测试 mock `loginAdmin`   |
| `src/integrations/auth/session-notice.ts`                      | 一次性 Console 角色拒绝提示（若复用该机制） |
| `src/app/layouts/public-layout.tsx`                            | 展示准入拒绝提示                            |
| `src/app/providers/auth-session-bridge.tsx`                    | 运行期角色拒绝事件协调                      |
| `src/routes/_authenticated/route.tsx`                          | 后台根路由要求 admin                        |
| `src/routes/_public/route.tsx`                                 | 按用户角色调整公开页重定向                  |
| `src/routes/-authenticated-route.test.tsx`                     | 普通用户/管理员根路由测试                   |
| `src/routes/-public-route.test.tsx`                            | 已登录普通用户留在认证页测试                |
| `src/test/router-test-utils.tsx`                               | 增加可配置角色的路由认证测试夹具            |
| `src/routes/-console-page.integration.test.tsx`                | Console 页面集成测试显式使用管理员夹具      |
| `src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx` | 侧边栏导航集成测试显式使用管理员夹具        |
| `src/routes/-placeholder-routes.test.tsx`                      | 受保护占位路由测试显式使用管理员夹具        |
| `src/app/providers/auth-session-bridge.integration.test.tsx`   | 角色拒绝运行期事件测试                      |
| `src/integrations/i18n/locales/zh-CN.json`                     | 无后台权限文案                              |
| `src/integrations/i18n/locales/en.json`                        | 英文无后台权限文案                          |

明确不删除、不隐藏、不迁移：

- `src/features/auth/pages/register-page.tsx`
- `src/features/auth/components/register-form.tsx`
- `src/routes/_public/register.tsx`
- Login Page 中的注册链接
- `POST /api/v1/user/auth/register` 及其 Orval 生成调用

---

## 11. 测试矩阵

### 11.1 Backend Service 测试

| 场景                               | 预期                                     |
| ---------------------------------- | ---------------------------------------- |
| 普通登录 + 正确 user 密码          | 通用 login 成功，创建 Session            |
| 普通登录 + 正确 admin 密码         | 通用 login 成功，创建 Session            |
| 后台登录 + 正确 admin 密码         | 成功创建 Session                         |
| 后台登录 + 正确 user 密码          | RoleForbidden；Session 数量不变          |
| 后台登录 + 错误密码                | InvalidCredentials；不暴露角色           |
| 后台登录 + 不存在邮箱              | InvalidCredentials                       |
| 后台登录 + 超过现有密码长度上限    | InvalidCredentials，沿用现有规则         |
| 后台登录 + banned/disabled         | 现有 AccountUnavailable 错误；无 Session |
| 验证密码后角色从 admin 降级为 user | 锁内识别 user，拒绝创建 Session          |
| 验证密码后角色从 user 提升为 admin | 锁内识别 admin，允许创建 Session         |
| 登录过程中密码哈希发生变化         | InvalidCredentials，不创建 Session       |
| 登录过程中用户被删除               | InvalidCredentials，不创建 Session       |

必须断言普通用户被拒绝时 Fake Session Map 中没有新增记录，不能只断言异常类型。

### 11.2 Backend HTTP 测试

| 场景                               | 预期                                              |
| ---------------------------------- | ------------------------------------------------- |
| admin POST 正确凭据                | 200、Secure HttpOnly Cookie、CSRF Token           |
| user POST 正确凭据                 | 403 ROLE_FORBIDDEN、无 Set-Cookie                 |
| user POST 错误密码                 | 401 INVALID_CREDENTIALS、无 Set-Cookie            |
| 请求带一个已有 Cookie，账号为 user | 403；响应不清除 Cookie                            |
| 新路径 GET                         | 405，Allow 只包含 POST                            |
| 新路径数据库不可用                 | 503                                               |
| 新路径触发限流                     | 429 与 Retry-After                                |
| 新路径带错误 Content-Type/JSON     | 沿用现有 400/415 行为                             |
| 新路径无需 CSRF                    | 不要求 X-CSRF-Token                               |
| OpenAPI                            | 有正确 request/response/security/tags/operationId |

### 11.3 Console 登录表单和 Auth API 测试

本组测试统一以 `loginAdmin()` 作为 Console 登录 API。`src/features/auth/api/auth-queries.test.tsx` 当前 mock 的是 `login: vi.fn()`，必须同步改为 `loginAdmin: vi.fn()`，导入、`vi.mock()` 工厂和所有 `vi.mocked(...)` 设置都要更新。不得继续 mock 旧通用 `login()`，避免 `useLoginMutation()` 的单元测试在生产调用已切换后失败或假通过。

| 场景                              | 预期                                                      |
| --------------------------------- | --------------------------------------------------------- |
| `loginAdmin()` + admin 成功       | 写入用户缓存、CSRF Token、Session 标记并导航              |
| `auth-queries.test.tsx` mock      | 只模拟 `loginAdmin`，Mutation 成功/失败用例均走新后台 API |
| user 凭据登录返回 ROLE_FORBIDDEN  | Toast 显示无后台权限，不导航                              |
| 登录失败时已有 CSRF Token         | 保留 Token                                                |
| 登录失败时已有 currentUser 缓存   | 不覆盖为 null，不写入其他用户                             |
| 登录失败时已有 Session 标记       | 不清除                                                    |
| INVALID_CREDENTIALS               | 邮箱或密码错误                                            |
| ACCOUNT_BANNED / ACCOUNT_DISABLED | 使用现有提示                                              |
| RATE_LIMITED                      | 使用现有提示                                              |
| 503/网络错误                      | 使用现有兜底或服务不可用提示                              |
| 新后台登录请求                    | 不附带 CSRF Header                                        |
| ROLE_FORBIDDEN 登录错误           | 不发出运行期权限撤销事件，不触发重复 Toast                |

### 11.4 Console 路由测试

`src/test/router-test-utils.tsx` 必须支持通过 `role: 'admin' | 'user'` 配置返回用户。夹具默认保持 `user`；凡是目标为 Console Shell、后台页面、侧边栏导航、占位路由或管理员路由正常渲染的集成测试，必须显式传入 `role: 'admin'`。需要同步调整 `src/routes/-console-page.integration.test.tsx`、`src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx` 和 `src/routes/-placeholder-routes.test.tsx`；前者中用于验证真实后台页面布局的用例要切换为 admin，并将角色展示断言更新为管理员。专门验证普通用户拒绝的用例显式传入 `role: 'user'`。不得通过把默认用户夹具静默改成 admin 来掩盖缺失的角色覆盖。

| 场景                                                  | 预期                                                          |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| 匿名用户访问 `/`                                      | 跳转登录页                                                    |
| admin 有效 Session 访问 `/`                           | 允许进入                                                      |
| admin 有效 Session 访问 `/users`                      | 允许进入，Console Shell 页面集成测试正常                      |
| admin 角色的侧边栏导航集成测试                        | 根路由与嵌套路由均正常加载                                    |
| admin 角色的占位路由集成测试                          | 受保护占位页面仍可正常加载                                    |
| user 有效 Session 访问 `/`                            | 跳转登录页，保留 Session                                      |
| user 有效 Session 访问 `/users`                       | 跳转登录页，保留 Session                                      |
| user 已有 Session 访问 `/login`                       | 仍显示登录表单                                                |
| user 已有 Session 访问 `/register`                    | 注册页能力保留                                                |
| public route + user currentUser cache                 | `getSessionStatus()` 后读取 Query Cache，保持公开页，不重定向 |
| public route + admin currentUser cache                | `getSessionStatus()` 后读取 Query Cache，重定向 `/`           |
| public route authenticated 但缓存缺失/未知角色        | `sessionCheckFailed: true`，Fail Closed，不重定向后台         |
| admin 已登录访问 `/login`                             | 重定向后台首页                                                |
| admin 已登录访问 `/register`                          | 按既有公开路由规则重定向后台首页                              |
| `/user/me` 返回 500/503/网络错误                      | 不把未知身份当成普通 user 或 admin；按现有 Fail Closed 规则   |
| `/user/me` 精确 401 AUTH_REQUIRED                     | 按既有未认证和 Session 过期规则                               |
| user 被路由拒绝                                       | 只发出一次 Console 无权限提示，不发 Session expired           |
| `getAdminSessionStatus()` 遇到 user                   | 在检查出 `role: 'user'` 后直接返回，不请求 `/user/auth/csrf`  |
| `getAdminSessionStatus()` 遇到未知角色                | `verification-failed`，不当作普通用户或管理员                 |
| 公开 `/login` / `/register` 路由遇到 user             | 保留原 `getSessionStatus()` 行为，允许继续其既有 CSRF 同步    |
| `getAdminSessionStatus()` 的 currentUser Query 被取消 | 重新抛出 CancelledError，不重定向、不返回 verification-failed |
| `getAdminSessionStatus()` 的 CSRF Query 被取消        | 重新抛出 CancelledError，不重定向、不返回 verification-failed |

### 11.5 运行期角色撤销测试

| 场景                                                                             | 预期                                                                    |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| admin 当前页面请求管理员 API，返回 ROLE_FORBIDDEN                                | Bridge 跳转登录页                                                       |
| 同一页面并发多个 ROLE_FORBIDDEN                                                  | 只导航一次、只提示一次                                                  |
| `/api/v1/media` 返回 403 ROLE_FORBIDDEN                                          | 必须识别并触发角色拒绝事件                                              |
| `/api/v1/media/:id` 返回 403 ROLE_FORBIDDEN                                      | 必须识别并触发角色拒绝事件                                              |
| 非 `/api/v1/admin/` 前缀的受保护 API 返回该错误                                  | 仍按状态码和错误码识别，不漏报                                          |
| 登录 URL 带 query 或末尾斜线                                                     | 规范化后精确排除 `/api/v1/admin/auth/login`                             |
| 同样错误码但状态不是 403                                                         | 不触发角色拒绝事件                                                      |
| admin API 返回 CSRF_TOKEN_INVALID                                                | 仍走现有 CSRF 恢复逻辑，不当作角色拒绝                                  |
| admin API 返回 AUTH_REQUIRED                                                     | 仍走现有 Session 过期流程                                               |
| admin login 返回 ROLE_FORBIDDEN                                                  | 只由表单提示，不触发 Bridge                                             |
| 角色拒绝发生时存在 CSRF Token                                                    | 内存 Token 清除、csrf Query 移除、Session generation +1；公开页重新同步 |
| 角色拒绝发生时存在 Cookie                                                        | Cookie 保留                                                             |
| 管理员被降级后再次手动导航受保护页面                                             | 旧路由成功检查缓存失效，重新验证后重定向 `/login`                       |
| 被降级账号访问后端 admin API                                                     | Backend 403，业务 Handler 不执行                                        |
| 管理员重新登录/用户晋升后 currentUser 变为 admin                                 | 去重锁复位，下一次真实角色撤销仍可处理                                  |
| 角色拒绝后发起新的 currentUser fetch 并成功返回 admin                            | QueryCache 订阅确认 fetch->success 后复位去重锁                         |
| 角色拒绝后 currentUser fetch 返回 user/错误/取消                                 | 去重锁保持，不复位                                                      |
| 角色拒绝前已发起的 currentUser fetch 后续返回 admin                              | 不复位；必须是角色拒绝后新发起的 fetch                                  |
| 角色拒绝后真实 currentUser fetch 进行中，同时 `setQueryData(currentUser, admin)` | manual success 不清除等待标记；真实 fetch 返回 admin 后仍能复位去重锁   |
| 角色拒绝后 `queryClient.setQueryData(currentUser, admin)`（无真实 fetch）        | `action.manual === true`，不视为 fetch success，不复位去重锁            |
| 角色拒绝后新 currentUser fetch 被取消                                            | 通过 `setState` 进入 `fetchStatus: 'idle'`，清除等待标记但不去重锁      |
| 其他无关 Query 的 fetch/success 事件                                             | 不影响 currentUser 的等待标记和去重锁                                   |
| Bridge 卸载                                                                      | 取消 QueryCache 订阅                                                    |

### 11.6 注册回归测试

| 场景                         | 预期                       |
| ---------------------------- | -------------------------- |
| Login Page 注册链接存在      | 是                         |
| `/register` 路由仍存在       | 是                         |
| 注册表单可正常提交           | 是                         |
| 注册成功创建普通用户         | role=user                  |
| 注册成功不创建 Session       | 是                         |
| 注册成功不设置 Cookie        | 是                         |
| 注册开关关闭                 | 现有 REGISTRATION_DISABLED |
| 注册后导航登录页             | 保持现状                   |
| 现有注册表单校验和中英文提示 | 不回归                     |

---

## 12. 质量门禁与联调命令

### 12.1 Backend

至少执行：

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm check:architecture
pnpm check:dead
```

如某项检查在当前项目基线中已有与本次无关的已知问题，必须记录基线和本次差异，不能直接忽略新增失败。

### 12.2 Console

至少执行：

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm api:check
pnpm build
```

Console 现有 `pnpm check` 包含 format、lint、typecheck、test 和 api:check；最终还应执行 `pnpm check:full`。

### 12.3 真实浏览器联调

必须至少验证：

1. 无 Cookie 的普通用户正确密码登录后台。
2. 无 Cookie 的管理员正确密码登录后台。
3. 已存在普通用户 Cookie 时，再次尝试普通用户后台登录。
4. 已存在普通用户 Cookie 时，使用管理员凭据登录。
5. 普通用户直接打开后台深层 URL。
6. 管理员刷新页面。
7. 管理员被另一管理员降级后执行后台操作。
8. 普通用户被提升后刷新或重新进入后台。
9. Login Page 注册入口和 Register Page 的完整功能。

浏览器 Network 面板检查：

- 普通用户后台拒绝响应没有 `Set-Cookie`。
- 普通用户后台拒绝响应不含 CSRF Token。
- 普通用户后台拒绝不会让后续 `GET /api/v1/user/me` 变为 401。
- 管理员登录响应设置现有 Cookie，后续请求携带有效 Session。
- 角色拒绝响应与 CSRF/Session 过期错误能够区分。

---

## 13. 风险与控制

### 13.1 把通用登录误改成后台登录

**风险：** 普通用户从网站前台登录也会被拒绝。

**控制：** 保留 `/user/auth/login` 原样语义；新建 Console 专用登录端点；测试通用 user/admin 登录回归。

### 13.2 先创建 Session 再判断角色

**风险：** 普通用户虽看到无权限提示，但服务端已经创建 Session 并下发 Cookie，违背目标。

**控制：** 角色判断必须在锁内并在 Session 插入之前；HTTP 测试明确断言无 Session 行、无 Set-Cookie、无 CSRF Token。

### 13.3 角色判断使用旧缓存

**风险：** 管理员在登录期间被降级，旧角色仍被用于准入。

**控制：** 使用 `lockSecurityState` 返回的锁内角色；不得使用事务外 UserRecord.role 做最终判断。

### 13.4 普通用户已有 Session 时被误登出

**风险：** 将 `ROLE_FORBIDDEN` 误认为 `AUTH_REQUIRED`，清除 Cookie/CSRF 或 Query Cache。

**控制：** 新登录端点的 RoleForbidden 只作为表单业务错误；普通用户直达后台被拒绝只导航登录页；运行期角色撤销事件不清 Session。

### 13.5 Axios 把角色拒绝当作 CSRF 错误

**风险：** 触发 CSRF Token 刷新或重放请求。

**控制：** 角色拒绝必须同时满足 HTTP `403` 和稳定错误码 `ROLE_FORBIDDEN`；CSRF 错误仍使用 `CSRF_TOKEN_INVALID` 独立处理。不要仅按 `/api/v1/admin/` 前缀识别角色拒绝；登录端点只按规范化 pathname 与 `/api/v1/admin/auth/login` 精确相等时排除，Media 管理接口等非该前缀路径必须覆盖。

### 13.6 只保护登录页，没有保护深层路由/API

**风险：** 用户绕过登录表单直接导航或调用 API。

**控制：** Console 根路由 guard 要求 admin；Backend 管理 API 持续使用认证和 `requireRole('admin')`；运行期 RoleForbidden 让 Console 退出后台视图。

### 13.7 普通用户已有 Session 导致公开页重定向循环

**风险：** 当前公开路由会把所有已认证身份重定向到 `/`；新管理员守卫又把普通用户送回 `/login`，形成循环。

**控制：** 公开路由按 role 分流：admin 去后台，user 留在登录/注册公开路由，unauthenticated 正常显示表单。

### 13.8 注册功能被误删除或回归

**风险：** 将后台只允许管理员登录误解为普通用户不应注册。

**控制：** 本计划把注册入口、注册页面、注册 API 和默认 user 角色列为硬约束和独立验收矩阵；所有相关文件均不得删除或隐藏。

### 13.9 角色降级后前端短暂仍显示后台外壳

**风险：** 前端无法在没有任何请求或推送的情况下即时得知数据库角色已经改变。

**控制：** Backend 每个管理 API 请求都重新读取角色；收到 ROLE_FORBIDDEN 后 Bridge 通过独立处理锁立即退出后台视图，并且对并发拒绝只执行一次通知、缓存清理和导航。Bridge 先取消事件前进行中的 currentUser Query，再移除缓存并导航；只在 QueryCache 观察到事件后新发起的 currentUser fetch 成功确认 admin 时复位处理锁，失败、取消、user 或事件前启动的 fetch 都不复位。刷新/路由重新验证也会根据最新用户角色作出决定。未引入 WebSocket、轮询或新的推送机制。

### 13.10 正确凭据会暴露账号的后台角色

**风险：** 后台登录接口为了向普通用户展示明确的无权限提示，必须在密码验证成功后区分 `admin` 与 `user`。因此，持有正确账号密码的人可以从 `ROLE_FORBIDDEN` 得知该账号不是管理员。

**控制：** 错误邮箱和错误密码始终统一返回 `INVALID_CREDENTIALS`；只有验证密码成功、账号状态正常并完成锁内复核后才返回 `ROLE_FORBIDDEN`。响应不返回用户资料、角色字段或其他账户信息。该有限区分是本次指定交互所必需的取舍，不扩大为账号查询接口。

### 13.11 路由集成测试夹具仍固定为普通用户

**风险：** 根路由增加 admin 准入后，仍使用 `TEST_USER.role = 'user'` 的 Console 页面集成测试会被正确重定向，造成测试大面积失败；若直接把默认角色改为 admin，又可能掩盖普通用户拒绝场景。

**控制：** 测试夹具显式提供 role 参数并保留 `user` 默认值；后台页面渲染测试显式传入 admin，角色拒绝测试显式传入 user；同步覆盖 `router-test-utils.tsx`、`-console-page.integration.test.tsx` 和根路由测试。

### 13.12 公开路由从 Session 状态推断用户角色

**风险：** `getSessionStatus()` 只返回认证状态，不含角色；若 `_public/route.tsx` 仅判断 `authenticated`，管理员和普通用户仍会一起重定向后台。

**控制：** 固定使用方案 A：仅在 `getSessionStatus()` 返回 `authenticated` 后，从 `currentUserQueryOptions.queryKey` 读取同次 `staleTime: 0` 请求刚写入的用户；只对明确的 admin/user 角色分流。缓存缺失或角色未知时 Fail Closed，并以 `sessionCheckFailed` 展示验证失败状态；不得把旧的 `authenticated` 字符串当作角色依据。

---

## 14. 实施完成定义

只有同时满足以下条件，才视为本次功能闭环：

- [ ] 普通登录 `/user/auth/login` 保持原有通用认证语义。
- [ ] 新后台登录接口只允许 admin 创建 Session。
- [ ] 普通用户密码正确时收到 `403 ROLE_FORBIDDEN`。
- [ ] 普通用户后台登录拒绝时数据库没有新增 Session。
- [ ] 普通用户后台登录拒绝响应没有 Set-Cookie 和 CSRF Token。
- [ ] 已有普通用户 Cookie、CSRF Token 和 Session 不因后台拒绝被清除。
- [ ] Console 登录表单显示明确无后台权限 Sonner 提示。
- [ ] 普通用户无法通过直接访问后台根路由或深层路由进入受保护内容。
- [ ] 管理员路由在 user 角色判断之前不执行 CSRF 同步；公开认证页保持原有 `getSessionStatus()` 行为。
- [ ] `403 ROLE_FORBIDDEN` 事件识别覆盖 `/api/v1/media` 等非 `/api/v1/admin/` 前缀路径，且仅精确排除规范化后的后台登录路径。
- [ ] `AuthSessionBridge` 的角色拒绝并发去重同时覆盖缓存处理、通知和导航，并在重新确认为 admin 后可再次处理未来撤销。
- [ ] Console 路由测试夹具可配置 admin/user，Console 页面、侧边栏导航和占位路由集成测试均显式以 admin 身份执行。
- [ ] `_public/route.tsx` 在 `getSessionStatus()` 成功后读取 `currentUserQueryOptions.queryKey` 的最新缓存角色；admin 重定向后台，user 留在公开页，缺失/未知角色 Fail Closed。
- [ ] `auth-queries.test.tsx` 的 `login` mock 已切换为 `loginAdmin`，`useLoginMutation` 的成功/失败用例验证新 API。
- [ ] `getAdminSessionStatus()` 对 currentUser 和 CSRF Query 的取消均重新抛出 `CancelledError`。
- [ ] `AuthSessionBridge` 只在角色拒绝事件之后新发起的 currentUser Query 非 manual success 确认 admin 时复位去重锁；取消通过 `setState` + `fetchStatus: 'idle'` 清除等待标记，`setQueryData` 的 manual success 不复位，卸载时取消 QueryCache 订阅。
- [ ] 管理员登录、刷新、会话恢复和后台 API 正常。
- [ ] 管理员被降级后，Backend 后续管理 API 立即拒绝，Console 在收到角色拒绝后退出后台视图。
- [ ] 普通用户被提升后，可以通过最新角色重新获得后台准入。
- [ ] 角色拒绝、CSRF 失败、Session 失效三者有独立处理路径。
- [ ] Console 登录页注册链接、注册页和注册 API 完整保留。
- [ ] 注册仍创建普通用户且不自动创建 Session。
- [ ] Backend 和 Console OpenAPI、生成代码、文档及测试同步完成。
- [ ] 两端质量门禁和真实浏览器联调通过。

---

## 15. 本计划批准边界

当前状态为**已实施**；实施记录见 [Console 管理员登录准入与全局访问控制实施记录](../reports/console-admin-login-access-control-implementation-record.md)。

在计划得到确认之前：

- 不修改 Backend 源码。
- 不修改 Console 源码。
- 不更新 OpenAPI JSON 或 Orval 生成文件。
- 不运行数据库迁移。
- 不改变任何用户或 Session 数据。
- 不删除或隐藏注册入口。
- 不切换 Git 分支、不提交代码。
- 不对当前工作区执行 `git add -A` 或 `git add .`；本计划和其他未跟踪文档必须按实际批准路径分别暂存。

审核通过后，实施按第 9 节阶段 0 → A → B → C → D → E → F → G → H 顺序推进。每阶段结束先汇报改动文件、行为差异、测试结果和剩余风险，再进入下一阶段。
