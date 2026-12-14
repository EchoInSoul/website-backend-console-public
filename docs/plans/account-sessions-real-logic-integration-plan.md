# Account / Sessions 真实业务接入实施计划

> 版本：v1.2
> 状态：待复审；v1.2 已整合审查意见，尚未批准实施
> 项目：E:\full-stack\console + E:\full-stack\backend
> Console 页面：/account/sessions
> 核心 Feature：src/features/account/sessions/
> 日期：2026-12-15

## v1.2 修订摘要

本版本已将审查意见合并进下方正式章节、文件清单、阶段步骤、测试矩阵和完成定义。下方正文为唯一实施依据，不再采用“附加说明优先于旧正文”的双重规则。

### 1. 路由状态与 URL Search Params（P0）

- 列表分页与排序状态必须由 TanStack Router Search Params 驱动，不得只保存在组件本地状态。
- 在 src/routes/_authenticated/account/sessions.tsx 定义 validateSearch，校验 page、sortBy、sortOrder；默认值为 page=1、sortBy=createdAt、sortOrder=desc。后端 MAX_OFFSET=10,000、pageSize=20，最大合法页码为 501；page 必须是 1–501 的整数，超出范围或非法值回退到 page=1。sortBy 仅允许 createdAt 或 lastActivityAt；sortOrder 仅允许 asc 或 desc，非法排序值回退默认值。
- Route 层读取校验后的 Search Params，通过 useNavigate 更新 URL，并以薄 Route Wrapper 将参数及更新回调传入 AccountSessionsPage；Feature 不得反向依赖具体 Route 文件。
- 翻页只更新 page；排序变化更新 sortBy/sortOrder 并将 page 重置为 1。刷新、前进和后退必须恢复对应列表状态。
- 列表 Query Key 由 Sessions Feature 定义，使用 [...accountKeys.all, 'sessions', 'list', userId, { page, sortBy, sortOrder }] 的等价结构，必须以 ...accountKeys.all 为前缀。仅当 total > 0、items 为空且 page > totalPages 时，才将 URL page 校正为 Math.max(1, totalPages) 并重新请求；total=0 时不得触发导航。撤销后同样处理。

### 2. Query 请求取消（P0）

- 列表 Query 的 queryFn 必须接收 TanStack Query 提供的 AbortSignal，并传入 Orval 生成函数的请求配置，例如 queryFn: ({ signal }) => listCurrentUserSessions(params, { signal })。
- 实施时以当前生成函数的真实签名为准；不得新建 Axios 实例、请求封装或另一套取消机制。
- 测试需验证 signal 被传递到 Orval 请求层。

### 3. Query Key 归属与账户私有缓存（P1）

- 不迁移、不重构现有 src/integrations/account/account-keys.ts 中的 accountKeys.all 和 currentUserSessionsSummary Key；它们继续服务 Profile Summary 与账户私有缓存清理。
- 新增的分页列表 Query Key 由 Sessions Feature 自己定义和管理（sessionsKeys），必须通过 ...accountKeys.all 作为根前缀构造，禁止手写 'account' 字符串，以防未来根 Key 变更导致清理失效。
- 不为了本次接入把 Feature 的列表 Query Key 放入通用 integrations 层，也不从其他 Feature 深层导入内部实现。
- 增加测试：调用现有 clearUserPrivateQueries() 后，新分页列表 Query 缓存必须被清除；验证退出登录或用户切换后不会显示上一用户的 Session 数据。

### 4. 稳定错误码处理（P1）

- 使用现有 normalizeApiError() 和项目统一错误处理约定；按稳定错误码分支，不得仅凭 HTTP 状态码把所有 403 当作 CSRF 错误。
- AUTH_REQUIRED：交由现有 AuthSessionBridge / 认证流程处理，不重复显示会话过期 Toast，也不把认证错误伪装成普通列表错误。
- SESSION_NOT_FOUND：提示目标会话已不存在或不可用，并同时失效分页列表 Query 与 currentUserSessionsSummary(userId)，保证 Profile Header 会话数量同步更新。
- CSRF_TOKEN_INVALID：沿用现有 Axios CSRF 拦截器自动刷新 Token 并重试一次的机制，不在 Feature 内读取、拼接或刷新 CSRF Token；若自动重试仍失败，Mutation 调用方必须 catch、归一化错误并显示失败反馈，不得静默失败。
- RATE_LIMITED：显示请求过于频繁的可理解提示。
- PAGINATION_OUT_OF_RANGE：防御性回退 URL page=1 并重新请求；若响应已提供 total>0 与有效 totalPages，则按 Math.max(1, totalPages) 校正；total=0 时不触发导航。
- 服务不可用、网络错误及其他错误：保留归一化后的错误语义，提供可恢复的错误状态和重试入口；不得吞掉异常或伪造空列表。
- 不新增全局错误框架；不跨 Feature 深层导入 Profile 的局部错误工具。

### 5. 国际化与时间格式（P1）

- Sessions 页面新增或修改的所有用户可见文案必须进入现有 zh-CN.json 与 en.json，包括加载、错误、重试、空状态、撤销确认、成功和失败反馈。
- 使用项目现有 useLocale() 获取当前 Locale；不得新增硬编码中文文案作为唯一实现。
- format-session-timestamp.ts 不得固定使用 zh-CN。保留表格绝对时间语义，将 formatSessionTimestamp(unixSeconds, locale, timeZone?) 改为接收 Locale（timeZone 可选，默认运行环境时区），继续使用 Intl.DateTimeFormat；也可复用 formatProfileCreatedAt 的绝对时间格式化实现，但不得改用输出“几分钟前”的 formatRelativeSessionTime。
- 测试覆盖至少 zh-CN 与 en 两种 Locale 的关键文案/格式化行为。

### 6. ConfirmDialog 异步行为（P1）

- 继续复用 src/components/shared/dialogs/confirm-dialog.tsx，不新增确认弹窗或重复的 Mutation 状态组件。
- ConfirmDialog 已支持异步 onConfirm、loading、disabled；Mutation pending 时传入 loading，使确认按钮自动禁用。另须在 Mutation 触发前使用同步 ref 写锁（或等效同步守卫）阻止 React 状态更新前的快速重复点击；不能只依赖 loading prop。
- ConfirmDialog 会捕获 onConfirm Promise rejection，因此调用方必须自行 catch、归一化并显示错误反馈，不能期待 Dialog 自动呈现错误。
- 网络错误或可重试错误时保留确认弹窗，允许用户重试；SESSION_NOT_FOUND 时提示记录已不存在、关闭弹窗并刷新列表与 Summary。AUTH_REQUIRED 交给认证重定向；CSRF 自动重试最终失败仍由调用方显示失败反馈。

### 7. 空列表与分页组件（P1）

- 现有 DataTablePagination 会将 totalPages 最小钳制为 1，不修改该通用组件，也不为 Sessions 新造分页组件。
- 仅当 total===0 且 items.length===0 时显示真实空状态并隐藏 DataTablePagination。若 total>0 且 items=[]，视为可能的越界页，不得显示“没有会话”；应按 totalPages 校正 URL 后重新请求。
- 非空列表继续复用现有 DataTablePagination，并使用服务端 page、total、totalPages 与固定 pageSize=20。

### 8. 第一版产品范围决策（P2）

- 第一版只提供单条非当前 Session 撤销；移除表格复选框、全选和批量撤销入口。
- Backend 没有原子批量撤销 API；本版不实现前端多请求编排。需要明确：不使用 Promise.all/循环模拟批量撤销是本版范围决策，不是项目架构规范或技术上绝对禁止。未来若产品确需批量能力，应另行评估部分成功语义，优先设计具备明确原子性和当前 Session 保护的 Backend API。
- 移除搜索框：Backend 没有全量搜索参数，当前页本地搜索会造成搜索范围误导。
- 移除状态筛选：Backend 列表只返回未过期 Session，当前契约没有状态筛选参数；不得前端伪造过期状态。
- 移除与设备列“当前设备”标记重复的状态列，不再增加同义列。设备列保留服务端 isCurrent 标记。
- 原位置列改名为“IP 地址”，展示真实 ipAddress；为空时展示占位符。location 当前为 null，不显示虚构地理位置。

### 9. 文件范围与阶段同步要求

本版本的文件范围如下：

- src/routes/_authenticated/account/sessions.tsx：增加 validateSearch、Search Params 解析和 useNavigate 更新，并通过薄 Route Wrapper 向 Feature 传参。
- src/features/account/sessions/api/sessions-queries.ts：新增分页列表 Query 与 Feature 内 sessionsKeys；传递 AbortSignal；保留现有 Summary Query。
- src/features/account/sessions/api/sessions-queries.test.tsx：覆盖 Search Params 对应请求参数、signal 传递、用户/分页/排序 Key 隔离、null user 禁用及错误传播。
- src/features/account/sessions/api/sessions-mutations.ts 与对应测试：按稳定错误码处理；成功后失效分页列表和 Summary；覆盖 404、pending、失败及缓存清理行为。
- src/features/account/sessions/components/sessions-table.tsx：接收 URL 驱动的分页/排序状态；使用服务端结果；隐藏空数据分页；删除搜索、状态筛选和批量操作 UI；移除重复状态列并显示 IP 地址。
- src/features/account/sessions/pages/account-sessions-page.tsx 及其测试：覆盖 loading/error/empty/retry、Locale、撤销确认与结果反馈。
- src/features/account/sessions/lib/format-session-timestamp.ts：实现 Locale 感知的绝对时间格式化，签名为 formatSessionTimestamp(unixSeconds, locale, timeZone?)；覆盖 zh-CN/en，保留 createdAt、lastActivityAt、expiresAt 的绝对时间展示。
- src/integrations/i18n/locales/zh-CN.json 与 src/integrations/i18n/locales/en.json：补齐 Sessions 文案，并运行现有 locales.test.ts 验证中英文 Key 与占位符一致。
- 现有 accountKeys.all、currentUserSessionsSummary Key、clearUserPrivateQueries() 和 ConfirmDialog 均复用，不做无关重构。

阶段 A 增加 AbortSignal、Feature 自有列表 Key、accountKeys.all 前缀兼容及 clearUserPrivateQueries() 缓存清理测试；阶段 B 增加 URL Search Params、Route Wrapper、绝对时间 Locale、空数据分页边界、越界页码校正、删除状态列及 colSpan 测试；阶段 C 增加 ConfirmDialog 同步写锁、loading/rejection、CSRF 最终失败反馈和稳定错误码处理；阶段 D 按第 7 节完整测试矩阵验收刷新/前进后退、非法参数、请求参数一致性、缓存清理、AbortSignal、中英文切换及撤销失败行为。

### 10. 验收命令修正

- 最终运行 pnpm check 与 pnpm build。项目的 pnpm check 已包含 API 契约检查，不再重复单独运行 pnpm api:check。
- 阶段 0 仍需只读核对 API/OpenAPI 与生成函数签名；不得手工修改 Orval 生成文件。
- 保留原计划中“不改 Backend、不改 Auth/CSRF 全局基础设施、不覆盖未跟踪文件、不创建分支、不提交”的边界。

### 11. v1.2 实施前仍需确认的约束

- 若阶段 0 发现当前 Route、Locale 或生成函数签名与本文路径/示例不完全一致，先按仓库现状修正实施细节并汇报，不得为了匹配计划而重构现有架构。
- 本计划 v1.2 仍处于待复审状态；用户明确批准前，不修改业务代码、不删除演示文件、不运行可能覆盖生成文件的命令。

## 1. 目标与背景

将 Console 的账户会话管理页面从 UI 演示接入 Backend 已有的真实 Session API。保留现有页面整体布局、设备信息展示、排序表头、列显示设置、分页组件和撤销确认弹窗的视觉风格；将演示数据和假操作替换为真实 API 数据与真实撤销行为。

完成后应满足：

1. 当前登录用户看到的会话全部来自 `GET /api/v1/user/me/sessions`，不再读取本地模拟数组。
2. 使用服务端分页和排序；页面显示的总数、当前页和总页数均以服务端响应为准。
3. 使用服务端返回的 `isCurrent` 识别当前设备，不在前端通过 User-Agent 或其他字段推断。
4. 用户可以撤销单个非当前会话；确认后调用已有 DELETE API，成功后刷新列表和 Profile 页面使用的会话摘要。
5. 正确呈现加载、加载失败、无会话、撤销中、撤销失败等状态。
6. 不再展示伪造的地理位置、过期 Session 或不受后端支持的搜索/状态筛选结果。
7. 本轮不修改 Backend API、数据库、OpenAPI 契约或 Orval 生成文件。

## 2. 本次范围与明确不做

### 2.1 本次包含

- Console 当前用户会话列表 Query：按用户、页码、排序字段和排序方向缓存。
- 复用 Orval 生成的 `listCurrentUserSessions` 与 `deleteCurrentUserSession`。
- 页面接入当前用户 ID，未取得有效用户 ID 时不发起会话列表请求。
- 服务端分页、服务端排序与分页边界处理。
- 单条会话撤销 Mutation、确认弹窗、pending 状态、成功/失败反馈。
- 撤销成功后失效当前用户会话列表缓存和现有 Sessions Summary 缓存。
- 真实设备字段、IP、时间、当前设备标记和空值展示。
- 加载、错误、空数据和重试交互。
- 删除模拟数据文件和演示提示。
- 更新 Query、Mutation、页面组件及必要的格式化工具测试。
- 保留现有 Profile 页面使用的 Sessions Summary 查询及其对外导出，不将 Summary Query 错误地当成完整列表数据。

### 2.2 本次明确不做

- 不修改 Backend 源码、API 路由、OpenAPI Schema、数据库结构或迁移。
- 不新增批量撤销 API，也不通过前端循环调用多个 DELETE 来模拟批量原子操作。
- 不实现“退出其他所有设备”或“撤销所有会话”。
- 不提供撤销当前设备的常规操作入口。
- 不展示已过期 Session；后端当前列表契约明确只返回未过期记录。
- 不提供后端不支持的设备搜索、位置搜索、状态筛选或任意 pageSize。
- 不进行 IP 地理位置查询，不接入第三方 IP 定位服务。
- 不根据 IP、User-Agent 或设备名称推断用户实际所在地。
- 不新增设备指纹、登录风险评分、异常登录告警或设备可信管理。
- 不重做数据表基础组件，不更换现有 Dialog / Toast 系统。
- 不引入新的请求库、状态管理库或额外依赖。
- 不手工修改 Orval 生成代码。
- 不改变现有 Auth、Session Cookie、CSRF、Axios 拦截器和路由守卫行为。
- 未经计划批准，不修改任何业务代码。

## 3. 当前代码与契约核对结果

### 3.1 Console 当前页面实现

页面入口：

- `src/routes/_authenticated/account/sessions.tsx`
- `src/features/account/sessions/pages/account-sessions-page.tsx`

当前页面由 `AccountSessionsPage` 渲染标题、副标题和 `SessionsTable`。

当前表格文件：

- `src/features/account/sessions/components/sessions-table.tsx`

当前表格仍然直接从 `data/sample-sessions.ts` 读取六条演示记录，并在浏览器内完成过滤、排序和分页。撤销确认的 `handleConfirm()` 只调用演示 Toast，不发起请求。

当前 UI 还包含以下与真实后端契约不一致的内容：

| 当前 UI 能力               | 当前问题                                            | 本计划处理                             |
| -------------------------- | --------------------------------------------------- | -------------------------------------- |
| 搜索设备、浏览器、位置、IP | 后端列表 API 没有搜索参数                           | 移除搜索框，不做仅当前页的伪搜索       |
| 全部 / 活跃 / 过期筛选     | 后端只返回未过期 Session，没有 status 参数          | 移除状态筛选                           |
| 位置列                     | Backend Presenter 当前将 `location` 固定返回 `null` | 列语义改为 IP 地址，不展示虚构地理位置 |
| 前端 pageSize=5            | Backend 固定返回 20 条/页                           | 改为使用服务端 `pageSize=20`           |
| 前端本地排序               | 后端已支持排序参数                                  | 排序变化触发新的服务端 Query           |
| 多选与批量撤销             | 当前用户没有批量撤销 API                            | 移除选择框与批量撤销操作               |
| 过期状态判断               | API 列表不会返回过期记录                            | 不再在前端推导“过期/活跃”状态          |
| 撤销操作                   | 只显示演示提示                                      | 接入单个 Session DELETE Mutation       |

### 3.2 Console 已有 API 与 Query 基础

Orval 生成文件：

- `src/integrations/api/generated/user/user.ts`
- `src/integrations/api/generated/model/listCurrentUserSessionsParams.ts`
- `src/integrations/api/generated/model/session.ts`
- `src/integrations/api/generated/model/sessionListResponse.ts`

已经生成的函数：

- `listCurrentUserSessions(params?, options?)`，`options` 支持 `{ signal }`
- `deleteCurrentUserSession(sessionId, options?)`，204 返回 `void`，不解析 JSON

当前 Feature 查询文件：

- `src/features/account/sessions/api/sessions-queries.ts`
- `src/features/account/sessions/api/sessions-queries.test.tsx`

当前已有 `currentUserSessionsSummaryQueryOptions(userId)`，固定请求第 1 页、按最后活跃时间倒序，用于 Profile Header 的会话总数和最近活动摘要。它不是页面完整列表查询，不应直接拿它替代表格数据。

当前账户 Query Key 根位于 `src/integrations/account/account-keys.ts`，其中 `accountKeys.all = ['account']`，并已有 `currentUserSessionsSummary(userId)`。

分页列表 Key 由 Sessions Feature 自己定义：`[...accountKeys.all, 'sessions', 'list', userId, { page, sortBy, sortOrder }]`。不修改 account-keys.ts；借助现有根前缀确保 `clearUserPrivateQueries()` 能清理该列表缓存。

### 3.3 Backend 当前用户会话 API

已核对 Backend：

- `src/features/users/http/authRoutes.ts`
- `src/features/users/handler/userHandlers.ts`
- `src/features/users/schemas/userHttpSchemas.ts`
- `src/features/users/service/sessionService.ts`
- `src/features/users/handler/sessionPresenter.ts`
- `src/features/users/repository/sessionsRepository.ts`
- `src/features/users/definitions/userConstants.ts`

#### 列表接口

`GET /api/v1/user/me/sessions`

- 必须具有当前用户 Session Cookie。
- GET 不要求 CSRF Header。
- 查询参数：
  - `page`：从 1 开始，默认 1。
  - `sortBy`：`createdAt` 或 `lastActivityAt`，默认 `createdAt`。
  - `sortOrder`：`asc` 或 `desc`，默认 `desc`。
- 不支持 `pageSize` 参数。
- Backend 的 `SESSION_PAGE_SIZE` 固定为 20。
- 返回结构为 `data.items / total / page / pageSize / totalPages`。
- Repository 只查询 `expires_at > now` 的记录；已过期记录不会出现在列表中。
- 超出后端最大 Offset 范围时会返回分页错误，前端不得无限制递增页码。

#### 单条撤销接口

`DELETE /api/v1/user/me/sessions/{sessionId}`

- 必须具有当前用户 Session Cookie。
- DELETE 需要 CSRF Header。
- 成功返回 HTTP 204，无 JSON 响应体。
- Session 不存在或不属于当前用户时返回 404。
- 若删除的是当前请求所使用的 Session，Backend 会清除当前响应 Cookie；因此页面不提供当前设备的常规撤销入口。
- 远端设备的 Session 被删除后，该设备后续请求将无法再通过该 Session 完成认证。

### 3.4 Session DTO 与展示字段

Backend Presenter 会将 Session 记录转换为以下字段：

| 字段             | 含义                                | 展示规则                                |
| ---------------- | ----------------------------------- | --------------------------------------- |
| `id`             | Session ID                          | 仅用于 React Key、Mutation 参数，不展示 |
| `isCurrent`      | 是否为发起当前请求的 Session        | 服务端权威标记                          |
| `createdAt`      | 创建时间                            | Unix 秒级时间戳                         |
| `lastActivityAt` | 最后活动时间                        | Unix 秒级时间戳                         |
| `expiresAt`      | 到期时间                            | Unix 秒级时间戳                         |
| `ipAddress`      | 建立 Session 时记录的 IP            | 为空时展示“—”                           |
| `userAgent`      | 原始 User-Agent                     | 默认不直接展示                          |
| `device`         | 服务端解析的设备名称                | 设备主标题                              |
| `deviceType`     | desktop / mobile / tablet / unknown | 映射现有设备图标和类型文案              |
| `browser`        | 服务端解析的浏览器                  | 设备副标题                              |
| `os`             | 服务端解析的操作系统                | 设备副标题                              |
| `location`       | 当前预留的位置字段                  | Backend 当前固定为 null，本轮不展示     |

注意：`createdAt`、`lastActivityAt`、`expiresAt` 均为 Unix 秒，不得按毫秒直接传给 Date。现有时间格式化函数需复核其输入单位，统一后再使用。

### 3.5 CSRF 与 API 请求链路

Console 已有 Axios 实例与 CSRF 拦截器：

- `src/integrations/api/axios-instance.ts`
- `src/integrations/api/csrf-interceptor.test.ts`
- Orval 请求经 `src/integrations/api/orval-mutator.ts` 使用统一 Axios 实例。

CSRF 拦截器会为可信 API 的受保护写请求附加 `X-CSRF-Token`，并处理 Token 失效后的刷新重试。本 Feature 不应自行读取、缓存或拼接 CSRF Token，也不得绕过 Orval 直接创建 Axios 请求。

### 3.6 当前用户 ID 来源

现有 Profile 页面通过 `currentUserQueryOptions` 获取当前用户，并在成功时将 `user.id` 传给 Sessions Summary Query。

账户会话页面应沿用同一当前用户查询来源或其既有公开入口，不得从 URL、表格数据或本地存储推断 userId。当前用户查询尚未成功时，列表 Query 必须保持禁用；认证错误由现有 Auth / 路由机制处理，不得把它转换成“没有会话”。

## 4. 目标交互与数据规则

### 4.1 表格数据

- 表格只渲染当前 Query 返回的 `items`。
- 不再导入 `SAMPLE_SESSIONS`。
- 设备列继续显示设备名称、浏览器、操作系统；当前设备继续显示“登录设备”标记。
- 类型列继续使用现有设备图标与类型映射。
- 原“位置”列改为“IP 地址”列，直接显示 `ipAddress`；为空显示“—”。
- 删除原“状态”列。设备列只保留服务端 `isCurrent` 的“当前设备”标记；同步调整表格列数、空状态 `colSpan` 和测试。
- 最后活跃、创建时间继续展示。
- 到期时间列继续作为可选显示列。
- `location` 不参与搜索、排序或展示。
- 不展示 `userAgent` 原文，避免冗长且不友好的字符串占据表格空间。

### 4.2 分页与排序

- 服务端固定每页 20 条；页面不自行设置 5 条或其他 pageSize。
- Query 参数仅传递 `page`、`sortBy`、`sortOrder`。
- 默认排序确定为 `createdAt desc`，与当前表格默认值及 Backend API 默认值一致；Query 参数和表头初始状态必须一致。Profile 使用的 Summary Query 继续独立按 `lastActivityAt desc` 请求，不受列表默认排序影响。
- 列表分页与排序状态必须放在 TanStack Router Search Params：page、sortBy、sortOrder；Route 使用 validateSearch 校验，并通过 useNavigate 更新 URL。Route Wrapper 将参数和更新回调传给 Feature，Feature 不依赖 Route 文件。
- 默认 page=1、sortBy=createdAt、sortOrder=desc；page 只允许 1–501。排序仅允许 createdAt/lastActivityAt，方向仅允许 asc/desc。
- 点击创建时间或最后活跃排序时，更新 URL 排序参数并将页码重置为 1。
- 点击分页时只更新页码，触发服务端请求；不能对当前页数据再次做本地切片。
- 分页摘要使用服务端 `total`、`page`、`totalPages`。
- `totalPages === 0` 时按空列表呈现，不得强行显示虚假的第 1 / 1 页。
- 仅当服务端响应 total>0、items 为空且 page>totalPages 时，将 URL page 调整为 Math.max(1,totalPages) 并重新获取数据；total=0 时展示真实空状态，不触发导航。
- 当用户切换排序或分页时，清理不再有效的选择状态；本计划最终移除多选后，不再保留跨页选择状态。

### 4.3 搜索与筛选

本轮移除当前搜索框和状态筛选器，原因是后端没有对应查询参数。只在已加载的 20 条记录内做搜索会造成用户误以为搜索覆盖全部会话；前端按 `expiresAt` 过滤也会重复实现后端有效性规则。

如未来确实需要全量搜索、按设备筛选或状态历史查询，应另行提出 Backend API 契约计划，不在本轮通过前端临时过滤实现。

### 4.4 撤销规则

- 每一行只允许对 `isCurrent === false` 的 Session 发起撤销。
- 当前设备不显示撤销操作，或显示明确禁用项；优先隐藏普通撤销入口，避免用户误操作退出当前会话。
- 选择“撤销会话”后打开现有 ConfirmDialog，文案包含设备名称，并说明该设备需要重新登录。
- 确认后调用 `deleteCurrentUserSession(session.id)`。
- 请求 pending 期间防止重复提交；关闭弹窗、切换目标或再次点击不能产生重复 DELETE。
- 成功（204）后关闭弹窗、显示成功 Toast，并失效当前用户的列表 Query 与 Summary Query。
- 失败时保留当前列表数据，显示可理解的错误反馈；不得显示成功提示或清除该行。可重试网络错误保留确认弹窗；SESSION_NOT_FOUND 提示后关闭弹窗并刷新列表与 Summary。CSRF 自动重试最终失败由调用方 catch 并显示反馈。
- 按稳定错误码处理：`AUTH_REQUIRED` 交由认证重定向；`SESSION_NOT_FOUND` 提示记录不存在并同时失效列表与 Summary；`CSRF_TOKEN_INVALID` 自动刷新 Token 并重试一次，若最终失败由 Mutation 调用方显示错误反馈；`RATE_LIMITED` 显示频率限制提示；`PAGINATION_OUT_OF_RANGE` 校正 URL 页码；服务不可用显示可恢复错误。不得把所有 403 一概视为 CSRF。
- 不将 DELETE 204 当作 JSON 解析，不期待响应体。

### 4.5 多选与批量操作

当前 Backend 没有“撤销当前用户除当前 Session 外所有 Session”的 API。Repository 的 `deleteAllByUserId` 会删除用户全部 Session，包含当前 Session，不能用于此页面。

因此本轮移除表格首列选择框、全选、批量工具栏和“撤销选中”按钮。本版不实现前端多请求编排模拟批量撤销，这是产品范围决定，不是项目规范或技术上的绝对禁止。若未来需要批量能力，应评估部分成功语义，并优先设计具备明确原子性、排除当前 Session 的 Backend API。

如以后需要“退出其他所有设备”，必须单独设计 Backend 原子操作，明确排除当前 Session，并配套权限、并发、错误和测试方案。

## 5. 计划修改文件范围

以下是预计范围，实施前仍需根据阶段 0 的最终核对微调；不得借此扩大到其他账户页面。

### 5.1 Console 预计修改

| 文件                                                                 | 计划变更                                                                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/integrations/account/account-keys.ts`                           | 只读复用现有 accountKeys.all 与 Summary Key，不修改该文件；列表 Key 在 Sessions Feature 内定义 |
| `src/features/account/sessions/api/sessions-queries.ts`              | 增加分页列表 Query Options / Hook；保留现有 Summary Query                                      |
| `src/features/account/sessions/api/sessions-queries.test.tsx`        | 覆盖列表参数、用户隔离、分页排序、禁用条件与错误传播                                           |
| `src/features/account/sessions/api/sessions-mutations.ts`            | 新增单条撤销 Mutation，成功后失效列表和 Summary 缓存                                           |
| `src/features/account/sessions/api/sessions-mutations.test.tsx`      | 新增 Mutation 成功、失败、缓存失效与并发 pending 测试                                          |
| `src/features/account/sessions/components/sessions-table.tsx`        | 替换模拟数据；接入服务端分页、排序、单条撤销；删除不支持的搜索、状态筛选和批量操作             |
| `src/features/account/sessions/pages/account-sessions-page.tsx`      | 取得当前用户 ID，并把 Query 状态传递给列表或由页面组合 Query                                   |
| `src/features/account/sessions/pages/account-sessions-page.test.tsx` | 从演示数据测试改为真实 Query 状态、数据和交互测试                                              |
| `src/features/account/sessions/data/sample-sessions.ts`              | 删除模拟数据文件                                                                               |
| `src/features/account/sessions/index.ts`                             | 仅按真实外部消费者需要导出稳定能力；保留 Summary 现有公开导出                                  |

若当前项目已有可复用的 Query / Mutation 组织方式，优先沿用，不为本功能新增重复抽象。跨 Feature 导入必须遵守公开入口规则。

### 5.2 Backend

本轮不修改 Backend。Backend 文件仅作为 API 行为和契约核对依据。

### 5.3 明确不修改

- `src/integrations/api/generated/**`
- `src/routes/routeTree.gen.ts`
- Backend OpenAPI、Schema、Handler、Service、Repository、数据库迁移
- Auth / CSRF / Axios 全局基础设施
- Profile 页面 UI；仅通过已有 Summary Query 的缓存失效让其数据刷新

## 6. 实施阶段

### 阶段 0：实施前基线复核

1. 确认 Console 当前分支与工作区状态，不切分支、不覆盖未跟踪文件。
2. 复核本计划列出的文件是否与当前工作区一致。
3. 复核 OpenAPI 快照中两个 operation 的参数、响应和安全声明与 Backend 源码一致。
4. 复核 `currentUserQueryOptions` 的公开入口和 Query 缓存行为。
5. 复核 QueryClient 默认重试、staleTime、错误提示规范与现有 Toast 约定。
6. 复核 `DataTablePagination` 在 `totalPages=0` 时的表现，确定兼容方式。
7. 记录基线测试结果；不在本阶段修改业务代码。

验收：真实 API 契约、当前用户 ID 来源、缓存策略、组件边界均明确；没有意外覆盖现有更改。

### 阶段 A：建立真实列表 Query

1. 在 Sessions Feature 内定义 `sessionsKeys`，Key 以 `...accountKeys.all` 为前缀，并包含 userId、page、sortBy、sortOrder；不修改 account-keys.ts。
2. 在 Sessions Feature 内新增列表 Query Options / Hook，调用 Orval 的 `listCurrentUserSessions`，并将 TanStack Query 的 AbortSignal 通过 Orval options `{ signal }` 传递。
3. 解包响应时保留服务端分页元数据，不将 `items` 单独伪装成完整数组。
4. 当 userId 为 null 时禁用 Query。
5. 保留当前 Summary Query，不把它重命名为列表 Query，也不破坏 Profile 现有引用。
6. 为 Query 增加测试：参数精确传递、AbortSignal 传递、用户 Key 隔离、不同页/排序 Key 隔离、null user 禁用、错误不伪装成空数组。
7. 验证 sessionsKeys 以 `...accountKeys.all` 为前缀，并通过现有 `clearUserPrivateQueries()` 清除列表缓存。

验收：列表数据完全由服务端返回；Query Key 能区分不同用户和不同分页/排序状态。

### 阶段 B：表格改为服务端数据驱动

1. 由页面通过 `currentUserQueryOptions` 取得 userId，再驱动列表 Query。
2. 删除 `SAMPLE_SESSIONS` 导入与本地过滤、排序、切片逻辑。
3. 表格只渲染当前 Query 的 `items`。
4. 将分页与排序状态绑定到 Route Search Params；刷新、前进、后退必须恢复 URL 状态。翻页更新 page，排序更新 sortBy/sortOrder 并重置 page=1；Route 通过薄 Wrapper 将参数传入 Feature，变化后触发对应 Query。
5. 采用服务端 `total/page/totalPages/pageSize` 渲染分页摘要。
6. 删除搜索框、状态筛选、复选框、全选和批量撤销。
7. 将位置列改为 IP 地址；不展示 `location`。
8. 删除状态列；设备列保留服务端 `isCurrent` 标记，并同步调整表格列数、空状态 `colSpan` 与相关测试。
9. 保留现有设备图标、设备名称、浏览器、系统、时间列、列显示设置和表格视觉风格。
10. 增加 loading、error、empty 状态；错误状态提供明确重试入口。
11. 处理越界页：total>0 且 items=[] 且 page>totalPages 时将 URL 校正到 max(1,totalPages)；total=0 时显示空状态并隐藏分页，不触发导航。

验收：刷新页面后展示的设备必须与后端当前用户真实 Session 一致；无模拟数据、无本地假分页、无虚构地理位置。

### 阶段 C：接入单条撤销 Mutation

1. 新增 Feature 内撤销 Mutation，调用 Orval 的 `deleteCurrentUserSession(sessionId)`。
2. 使用 TanStack Query 的 Mutation 状态管理 pending / success / error。
3. 成功后失效当前 userId 的会话列表分页 Query，以及 `currentUserSessionsSummary(userId)`。
4. 继续使用现有 Axios CSRF 拦截器，不在组件中手工传 Header。
5. 将 ConfirmDialog 的确认动作改为异步撤销，不再显示演示 Toast。
6. 撤销期间使用同步 ref 写锁阻止快速重复提交，并将 Mutation pending 传给 ConfirmDialog.loading。可重试网络错误保留弹窗并显示反馈；`SESSION_NOT_FOUND` 提示后关闭弹窗，同时失效列表与 Summary；CSRF 自动重试最终失败由调用方 catch 并显示错误，不能静默吞掉。
7. 当前 Session 不提供撤销入口。
8. 只处理单条撤销；不增加批量请求。

验收：撤销非当前设备后，该设备从服务端列表消失；Profile 的会话总数与最近活动摘要在缓存刷新后保持一致；失败时 UI 不误报成功。

### 阶段 D：测试、清理与验收

1. 更新 Query 测试。
2. 新增 Mutation 测试，验证成功调用、204 处理、缓存失效和失败行为。
3. 更新页面测试，覆盖 loading、error/retry、empty、success、URL Search Params 刷新/前进/后退、非法参数、请求参数一致性、分页越界校正、空数据隐藏分页、状态列移除与 colSpan、当前设备保护和撤销确认。
4. 覆盖 zh-CN/en 文案、Locale 切换、绝对时间格式化，并运行现有 locales.test.ts。
5. 覆盖 clearUserPrivateQueries() 清除 sessionsKeys、AbortSignal 传递、SESSION_NOT_FOUND/RATE_LIMITED/PAGINATION_OUT_OF_RANGE 错误行为及 CSRF 自动重试最终失败反馈。
6. 删除模拟数据文件及演示文案。
7. 检查是否仍有对 `SAMPLE_SESSIONS` 或旧批量撤销 UI 的引用。
8. 运行相关 Feature 测试及 Locale 测试。
9. API 契约检查由最终 pnpm check 执行，不单独重复运行 pnpm api:check。
10. 运行 `pnpm check` 与 `pnpm build`。
11. 检查最终 diff，确认没有修改 Backend、Auth、CSRF、生成文件或无关页面。

验收：测试与构建通过；没有模拟数据残留；页面所有可见操作都具有真实且可验证的行为。

## 7. 测试矩阵

| 层级     | 场景                                                           | 预期                                                               |
| -------- | -------------------------------------------------------------- | ------------------------------------------------------------------ |
| Query    | userId 有效                                                    | 请求当前用户列表                                                   |
| Query    | userId 为 null                                                 | 不发请求                                                           |
| Query    | 不同 userId                                                    | 缓存 Key 隔离                                                      |
| Query    | 不同 page / sortBy / sortOrder                                 | 缓存 Key 隔离并传递准确参数                                        |
| Query    | API 返回 503 / 网络错误                                        | 保留错误，不伪造空列表                                             |
| 页面     | Query pending                                                  | 显示加载状态，不闪现演示数据                                       |
| 页面     | Query error                                                    | 显示错误和重试入口                                                 |
| 页面     | total=0 且 items=[]                                            | 显示真实空状态并隐藏 DataTablePagination                           |
| 页面     | items 非空                                                     | 显示服务端设备信息与分页元数据                                     |
| 路由     | 刷新 URL 含 page/sortBy/sortOrder                              | 恢复相同分页/排序并发出对应请求                                    |
| 路由     | 浏览器前进/后退                                                | URL、表格状态与 Query 请求参数一致                                 |
| 路由     | 非法 Search Params                                             | page、sortBy、sortOrder 回退合法默认值                             |
| 路由     | page > 501 / PAGINATION_OUT_OF_RANGE                           | 回退 page=1，不进入伪空状态                                        |
| 路由     | total>0 且 items=[] 且 page>totalPages                         | 校正到 max(1,totalPages)；total=0 不触发导航                       |
| Query    | AbortSignal                                                    | signal 通过 Orval options 传递                                     |
| 缓存     | clearUserPrivateQueries()                                      | 清除以 ...accountKeys.all 为前缀的 sessionsKeys 列表缓存           |
| 缓存     | 撤销成功 / SESSION_NOT_FOUND                                   | 同时失效列表与 currentUserSessionsSummary                          |
| 表格     | total=0 且 items=[]                                            | 显示空状态并隐藏 DataTablePagination                               |
| 表格     | total>0 且 items=[] 且越界页                                   | 不显示“无会话”空状态，执行页码校正                                 |
| 表格     | 状态列移除                                                     | 设备列保留 isCurrent 标记；colSpan 与列数匹配                      |
| Locale   | zh-CN / en 与切换                                              | 所有新增文案和绝对时间格式随 Locale 更新                           |
| Locale   | locales.test.ts                                                | 中英文 Key 与占位符一致                                            |
| Mutation | 快速连续确认                                                   | 同步写锁保证只发出一次 DELETE                                      |
| Mutation | CSRF 自动重试仍失败                                            | 显示明确失败反馈，不静默吞错                                       |
| Mutation | 可重试错误 / SESSION_NOT_FOUND                                 | 前者保留弹窗可重试；后者关闭并刷新列表与 Summary                   |
| 页面     | location 为 null                                               | 不显示地理位置，IP 为空时显示“—”                                   |
| 页面     | isCurrent=true                                                 | 显示当前设备标记，不提供撤销操作                                   |
| 页面     | 排序变化                                                       | 页码重置并重新请求                                                 |
| 页面     | 翻页                                                           | 请求对应 page，不在本地切片                                        |
| Mutation | 撤销非当前 Session                                             | 调用对应 sessionId，成功处理 204                                   |
| Mutation | 撤销成功                                                       | 列表与 Summary Query 均失效                                        |
| Mutation | 撤销失败                                                       | 保留数据，不显示成功反馈                                           |
| Mutation | 重复确认                                                       | pending 期间不产生重复请求                                         |
| Mutation | SESSION_NOT_FOUND                                              | 提示记录已不存在/不可用，并失效列表与 Summary                      |
| Mutation | AUTH_REQUIRED / CSRF_TOKEN_INVALID / RATE_LIMITED / 服务不可用 | 按稳定错误码分别反馈；CSRF 最终重试失败不得静默                    |
| 回归     | Profile Summary                                                | 现有摘要查询仍正常工作                                             |
| 回归     | CSRF                                                           | DELETE 通过现有 Axios 拦截器携带 Token；自动重试最终失败时显示反馈 |

## 8. 风险与处理

### 8.1 固定 pageSize 与分页组件假设

后端固定 pageSize=20，MAX_OFFSET=10,000，因此最大合法 page 为 501（page 502 起会返回 `PAGINATION_OUT_OF_RANGE`）。validateSearch 将 page 限制为 1–501，超范围回退 page=1；Query 仍需防御性处理该错误码。前端不传 pageSize。空数据时由页面隐藏 DataTablePagination，不修改通用组件。

### 8.2 撤销后最后一页变空

若当前响应 `total > 0 && items=[] && page > totalPages`，将 URL page 校正为 `Math.max(1, totalPages)` 后重新请求；`total===0` 时显示真实空状态且不导航，避免无限校正。撤销后使用相同规则。

### 8.3 Summary 与列表 Query 的职责不同

Profile 当前依赖 Summary Query 展示会话数量和最近活动。列表 Query 负责完整分页数据。两者 Key 不同，撤销成功后必须分别失效；不能只刷新表格而让 Profile 继续显示旧数量。

### 8.4 当前 Session 的特殊删除语义

Backend 允许删除当前 Session，并会清除当前响应 Cookie。页面隐藏当前设备撤销入口，避免普通管理操作导致当前用户立即退出。该保护是 UI 行为，不替代后端鉴权。

### 8.5 无批量撤销接口

第一版不实现前端多请求编排模拟批量撤销，这是本版产品范围决策，并非项目架构规范或技术上绝对禁止。若未来需要此能力，应另行评估部分成功语义，并优先设计具备明确原子性且保护当前 Session 的 Backend API。

### 8.6 location 字段暂不可用

DTO 保留 `location` 字段，但 Presenter 当前固定返回 null。前端不得根据 IP 自行补全地理位置，避免错误或隐私误导。

## 9. 完成定义

只有以下条件全部满足，才视为本计划实施完成：

- [ ] 列表全部使用真实 Backend API 数据。
- [ ] Summary Query 既有消费者保持兼容。
- [ ] 分页、排序由 URL Search Params 驱动，刷新、前进、后退恢复一致；page 限制为 1–501。
- [ ] 搜索、状态筛选和批量撤销等不受支持的 UI 已移除。
- [ ] 不展示虚构地理位置或过期 Session。
- [ ] 单条非当前 Session 撤销真实可用。
- [ ] 当前 Session 不提供普通撤销入口。
- [ ] 撤销成功或 SESSION_NOT_FOUND 同时刷新列表和 currentUserSessionsSummary 缓存。
- [ ] loading / error / empty / pending 状态完整；total>0 且 items=[] 的越界页不会误显示空状态。
- [ ] Query、Mutation、页面关键行为测试通过，覆盖 AbortSignal、clearUserPrivateQueries、Search Params 刷新/前进/后退、非法参数、越界页码、空列表分页隐藏、错误码、同步写锁与 CSRF 最终失败反馈。
- [ ] zh-CN/en 文案与绝对时间格式化测试通过，现有 locales.test.ts 通过。
- [ ] `pnpm check` 与 `pnpm build` 通过（pnpm check 已包含 API 契约检查，不单独重复运行 pnpm api:check）。
- [ ] 最终 diff 不包含 Backend、生成文件、Auth/CSRF 基础设施或无关页面改动。

## 10. 审批边界

本文件当前仅为待审查计划。用户批准前：

- 不修改 Console 或 Backend 业务代码。
- 不删除模拟数据文件。
- 不运行会覆盖生成文件的 API 生成命令。
- 不新增依赖。
- 不创建分支或提交 Git。

计划批准后，按阶段 0 → A → B → C → D 顺序实施；每个阶段完成后汇报变更与验证结果，再进入下一阶段。
