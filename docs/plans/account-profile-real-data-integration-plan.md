# Account / Profile 页面 Header 真实业务数据接入计划

> 版本：v1.3
> 状态：已批准，按阶段实施（本文件为实施基线）
> 项目：E:\full-stack\console
> 路由：/account/profile
> 页面：src/features/account/profile/pages/profile-settings-page.tsx
> 日期：2026-12-15

### v1.3 修订记录

- 明确统一用户作用域缓存清理机制的落点：`src/integrations/auth/user-private-queries.ts` 维护用户私有 Query Key 根登记列表并导出 `clearUserPrivateQueries(queryClient)`；登出 mutation 与 Bridge 共用，`authKeys` 保持现有处理。
- Bridge 清理放在认证失效回调入口最顶部，早于所有提前返回，覆盖 `current-user`、`api`、`logout` 三类来源；补 logout kind 与重复清理幂等测试。
- Sessions Query 依赖当前用户 Query 的 `isSuccess` 门控，避免 refetch error 保留旧 `data` 时误启用查询；补对应用例。
- 401 描述精确为“除可信 API 的 401 `AUTH_REQUIRED` 之外”；补充 401 非 `AUTH_REQUIRED` 与状态独立范围断言。

### v1.2 修订记录

- Sessions Query Key 增加当前用户 ID，避免不同账户复用同一份会话缓存。
- 明确 Sessions Query 依赖当前用户查询成功；两侧错误展示独立，但查询启动存在身份依赖。
- 登出成功与 Session 失效时清理 Account 用户私有 Query 缓存；不要求登录成功时无条件清理，也不改变认证、CSRF 或路由守卫语义。
- 改用 Auth 公共入口已导出的 `currentUserQueryOptions`，不假设 `useCurrentUser()` 已从公共入口导出。
- 将会话数量定义为“有效会话”，明确 `total`、固定 `pageSize=20` 和服务端稳定排序语义。
- 保留 Header 的相对时间展示方式，补充相对时间格式化要求；头像明确使用 `AvatarImage` / `AvatarFallback`。
- Sessions Query 遵循 QueryClient 的默认重试策略，不额外强制 `retry: false`。
- 头像 URL 先 trim，再通过 `resolveStorageUrl()` 解析到 API origin；不直接把根相对路径交给浏览器。
- 明确可信 API 的 401 `AUTH_REQUIRED` 由 Axios 拦截器和 AuthSessionBridge 统一处理；页面不自行改变认证状态。
- Account 私有缓存清理覆盖登出成功与 Session 失效，并纳入统一用户作用域缓存清理边界。
- 明确当前用户查询各状态下右侧 Header 的展示优先级，避免禁用的 Sessions Query 被误显示为永久加载。
- 明确 Orval 响应需解包 `.data`，Summary Query 与未来分页 Sessions 列表使用不同 Query Key/Options。
- 相对时间格式化函数从 Sessions Feature 公共入口导出；测试断言限定在 Header 区域。

---

## 1. 背景与目标

Profile 页面顶部 Header 当前仍使用示例用户和静态状态数据。项目已有当前用户查询和当前用户会话 API。本次从 Profile Header 开始，将左侧用户主体信息和右侧辅助信息接入真实业务。

目标：

1. 左侧头像、昵称、邮箱、角色来自当前登录用户。
2. 右侧登录会话数量、最近活动来自当前用户会话 API。
3. 两组数据分别呈现加载、错误和空状态；其中 Sessions 查询必须等待当前用户身份确认成功。
4. 复用 Auth、Orval、Axios、TanStack Query，不另建认证状态体系。
5. 保留 Header UI、左右插槽和页面主体结构。

明确不做：不重做 UI；不接入下方资料编辑表单；不接入邮箱/密码修改、会话撤销等写操作；不增加后端 API（除非核对证明契约不足）；不改变 Auth 登录、登出、CSRF、会话过期和路由守卫的业务语义。允许在登出成功回调与 `AuthSessionBridge` 的认证失效处理边界增加用户私有 Query 缓存清理，不扩展为 Auth 重构；不开展其他四个业务流程；不推导账户安全评分。

## 2. 当前代码与 API 基线

### 2.1 Profile Header

文件：src/features/account/profile/pages/profile-settings-page.tsx

| 区域 | 当前内容                           | 问题           |
| ---- | ---------------------------------- | -------------- |
| 左侧 | 示例头像占位、昵称、邮箱、角色     | 未读取当前用户 |
| 右侧 | 固定有效会话数量、固定最近活动时间 | 静态演示数据   |

下方基本资料表单也有示例值，但不在本次范围。

### 2.2 当前用户

- 接口：GET /api/v1/user/me
- Orval：getCurrentUser()
- 请求封装：fetchCurrentUser()
- Query Options：`currentUserQueryOptions`
- 公共入口：src/features/auth/index.ts

`fetchCurrentUser()` 已校验响应结构，只把明确的 401 AUTH_REQUIRED 解释为未登录；其他错误继续抛出。必须保留该语义，不能吞掉错误或把服务故障当作退出登录。当前 Auth 公共入口导出了 `currentUserQueryOptions`，但没有导出 `useCurrentUser()`；本次从 `#/features/auth` 使用 `currentUserQueryOptions`，页面通过 TanStack Query 的 `useQuery` 读取，不新增 Auth 公共导出。

注意：可信 API 的 401 `AUTH_REQUIRED` 不只可能来自当前用户接口。Sessions 请求也经过现有 Axios 拦截器；该响应会触发 `notifyAuthInvalidated()`，再由 `AuthSessionBridge` 统一清理认证相关状态并导航到登录页。本计划不改变这一全局认证语义。

User 字段包括 id、username、email、nickname、avatar、role、status、createdAt、updatedAt。avatar 为 null 或对象（mediaId、url）；role 为 admin / user。

### 2.3 当前用户会话

- 接口：GET /api/v1/user/me/sessions
- Orval：listCurrentUserSessions(params?)
- 撤销函数：deleteCurrentUserSession(sessionId)（本次不使用）

响应包含 items、total、page、pageSize、totalPages。Session 包含 id、isCurrent、createdAt、lastActivityAt、expiresAt、device、deviceType、browser、os、ipAddress、userAgent、location。

createdAt、lastActivityAt、expiresAt 是 Unix 秒级时间戳，展示前须转换为毫秒。

### 2.4 Query Key

src/integrations/auth/auth-keys.ts 当前定义 authKeys.all、authKeys.currentUser、authKeys.csrf。Sessions 属于 Account 域，应建立独立 Query Key，不得复用 authKeys.currentUser。

## 3. 目标数据流与职责

    Profile 页面
          |
          v
    Auth 当前用户 Query
          |
          v
     GET /user/me
          |
          +---- pending / error / null ----> Sessions Query disabled
          |
          +---- success + user.id
                       |
                       v
              Account Sessions Query
                       |
                       v
          GET /user/me/sessions
                       |
                       v
                 Profile Header
                  /          \
                 v            v
           左侧主体信息      右侧辅助信息
         头像/昵称/邮箱/角色  会话数量/最近活动

Auth 继续拥有当前用户查询；Account / Sessions 拥有会话查询；Profile 只组合查询结果；SettingsPageHeader 只负责布局，不感知 API、Query Key 或账户业务。两组数据的错误展示相互独立，但 Sessions Query 依赖当前用户查询成功且取得 user.id 后才启用；当前用户查询 pending、error 或返回 null 时，不启动 Sessions Query。

## 4. 左侧：当前用户主体信息

| 展示   | 字段             | 规则                                                        |
| ------ | ---------------- | ----------------------------------------------------------- |
| 头像   | user.avatar?.url | trim 后经 resolveStorageUrl 解析；否则只显示 AvatarFallback |
| 主标题 | user.nickname    | 不用 username 替代昵称                                      |
| 邮箱   | user.email       | 展示真实邮箱                                                |
| 身份行 | user.role        | admin → 管理员；user → 普通用户                             |

状态处理：

- pending：加载文案或稳定占位，不展示示例用户。
- success 且有用户：展示真实信息。
- success 且为 null：不伪装成普通用户；受保护路由负责未登录跳转，页面保留安全兜底。
- error：显示账户信息暂不可用，不显示虚构账户。
- 页面不得因 Sessions 查询失败而主动清除当前用户；除可信 API 的 401 `AUTH_REQUIRED` 之外的会话错误只影响右侧状态（401 但错误码非 `AUTH_REQUIRED` 也按普通查询错误处理）。Sessions 请求若返回可信 API 的 401 `AUTH_REQUIRED`，继续由现有 Axios 拦截器和 `AuthSessionBridge` 统一处理，属于预期认证失效行为，本计划不改变该流程。

头像只使用后端 `avatar.url` 作为原始来源：先对 URL 执行 `trim()`，有值时通过现有 `resolveStorageUrl(avatarUrl)` 解析后传给 `AvatarImage`；无值时不渲染 `AvatarImage`，只显示 `AvatarFallback`。不得直接把根相对 `/storage/...` 路径作为图片 src（Console 与 API 通常不同源），不得自行拼接 `/storage` 路径，也不得从 mediaId 猜访问路径。图片加载失败时回退到 `AvatarFallback`。实现复用 `src/integrations/api/storage-url.ts`，不新增 URL 解析逻辑。

## 5. 右侧：真实会话辅助信息

本次保留现有两个项目：“登录会话”“最近活动”，不擅自改成“账户安全”或“当前设备”。

### 5.1 登录会话数量

数据来源：会话响应 total。

- 成功显示“{total} 个有效会话”，0 时明确显示 0。
- pending 显示加载文案。
- error 显示会话信息暂不可用。
- 不用固定数量兜底。
- 不得用 items.length 代替 total（它只是当前页条数）。
- `total` 表示当前用户尚未过期的会话总数，不代表近期活跃数量或历史登录次数。

### 5.2 最近活动

定义为当前用户有效会话中最新的一次活动时间。建议参数：

- sortBy: lastActivityAt
- sortOrder: desc
- page: 1

后端已核实按 `lastActivityAt DESC, id DESC` 排序，排序稳定；取第一页 `items[0].lastActivityAt` 即可。时间戳为秒，格式化前乘 1000。

- 空列表显示暂无活动记录。
- pending 显示加载文案。
- error 显示不可用，不显示固定时间。
- 保留当前 Header 的相对时间展示语义（例如“2 分钟前”），新增 `src/features/account/sessions/lib/format-relative-session-time.ts` 纯格式化函数，使用 `Intl.RelativeTimeFormat`；函数接收可测试的 `now` 参数，覆盖分钟、小时、日期等单位边界。不得修改 Sessions 表格当前使用的 `formatSessionTimestamp()`。
- 本次不增加定时器；相对时间在组件重新渲染或查询数据刷新时重新计算。
- 后端 `pageSize` 固定为 20，API 不接受前端 `pageSize` 参数；读取第一页即可，不得传入不存在的参数。

### 5.3 右侧状态优先级

右侧展示必须先判断当前用户 Query，再判断 Sessions Query，不能只根据 Sessions Query 的 `isPending` 决定加载状态。TanStack Query 对 `enabled: false` 的 Query 仍可能呈现 `status: 'pending'`、`fetchStatus: 'idle'`，因此单独判断 `isPending` 会使用户查询 error/null 时右侧永久显示加载中。

当前用户状态以当前用户 Query 的 `status` / `isSuccess` 为准，不以 `data` 是否存在为准：`error` 即使保留上一次成功数据，也按“暂不可用”处理，不启动 Sessions Query。

状态优先级：

1. 当前用户 Query pending：右侧显示加载占位。
2. 当前用户 Query error 或 success 且 data 为 null：右侧显示“会话信息暂不可用”，Sessions Query 不启动。
3. 当前用户 Query success 且存在 user.id：再根据 Sessions Query 显示 loading、error、empty 或 data。

用户身份未确认时，右侧不显示“0 个有效会话”，也不显示永久加载状态。

Session 的 isCurrent、device、browser、os 可用于后续 Current Device 展示；但本次不把“最近活动”误解为“当前设备”。若后续展示当前设备，应筛选 isCurrent === true，无当前会话时显示未知/不可用。

## 6. Query 与 Feature 设计

### 6.1 Query Key

建议新增 src/integrations/account/account-keys.ts：

    export const accountKeys = {
      all: ['account'] as const,
      currentUserSessionsSummary: (userId: string | null) =>
        ['account', 'current-user-sessions-summary', userId] as const,
    }

不修改 authKeys；Query Key 集中定义。将 Key 放在 `src/integrations/account/`，是为了让 AuthSessionBridge、Auth mutation 和 Account Feature 能共同引用该命名空间，避免 Auth 与 Account Feature 互相深层依赖或形成循环依赖。该位置是跨认证生命周期使用的缓存命名空间定义，不代表 Feature 可以绕过公共入口互相导入。

该 Query 是 Profile Header 的 Summary Query，固定读取第一页和最新活动排序。未来 Sessions 列表页面需要分页、排序或筛选时，必须使用包含所有结果影响参数的独立参数化 Query Key / Options；不得把不同参数复用到这个固定 Summary Key 上，也不承诺列表页直接复用 Summary Query。

### 6.2 Query Options

建议新增 `src/features/account/sessions/api/sessions-queries.ts`，导出 `currentUserSessionsSummaryQueryOptions(userId)` 与 `useCurrentUserSessionsSummary(userId)`；userId 允许为 null；Hook 在 userId 非空时通过 `enabled` 启用查询。

- 使用 `queryOptions()`。
- queryKey 使用 `accountKeys.currentUserSessionsSummary(userId)`；userId 只用于缓存隔离，接口仍通过当前 Cookie 确定账户，不拼接用户 ID 到请求 URL。
- queryFn 调用 Orval `listCurrentUserSessions(params)`，并返回 `(await listCurrentUserSessions(params)).data`；Orval 方法返回的 Axios 响应外层包含 `data`，不得把响应对象本身当作 `SessionListResponse` 读取 `total`。
- 请求第一页并按 lastActivityAt 降序。
- Profile 先按当前用户 Query 的 `isSuccess` 门控：`const sessionsUserId = userQuery.isSuccess ? (userQuery.data?.id ?? null) : null`，再调用 `useCurrentUserSessionsSummary(sessionsUserId)`；Hook 内部设置 `enabled: userId !== null`。不能只判断 `data?.id`：TanStack Query 在成功后的 refetch 失败时会保留旧 `data` 同时 `status` 变为 error，只看 data 会误启用 Sessions Query。当前用户未登录、pending 或 error 时，userId 为 null，不启动 Sessions Query。即使禁用 Query 的 `isPending` 为 true，页面也必须先按第 5.3 节的当前用户状态优先级决定右侧 UI。
- 遵循 QueryClient 默认 `retry: 1`、`staleTime: 30_000` 和 `gcTime`，本次不为 Sessions 单独覆盖重试策略，不设无限缓存，不修改全局 QueryClient。

### 6.3 公共入口

通过 `src/features/account/sessions/index.ts` 明确导出 `formatRelativeSessionTime`，以及 Summary Query Options / Hook。Profile 从 `#/features/account/sessions` 导入，不得深层导入 Sessions Feature 的 api 或 lib 文件。

当前用户查询从 `#/features/auth` 公共入口导入 `currentUserQueryOptions`，通过 `useQuery(currentUserQueryOptions)` 复用现有 Query，不从公共入口导入未导出的 `useCurrentUser()`，不另建当前用户 Query。与 ConsolePage 一致，可为该 Query 设置 `staleTime: 30_000`，避免路由守卫预取后页面立即再次请求；Query Key 与 QueryFn 不变，仍是同一份当前用户缓存。

### 6.4 缓存生命周期

`userId` 作为 Sessions Query Key 的一部分，是账户间缓存隔离的必要措施，但不能替代用户作用域缓存生命周期清理。登出成功和 Session 失效时都必须清理用户私有缓存，统一通过 `src/integrations/auth/user-private-queries.ts` 提供的清理边界执行：

- 该模块维护**非 Auth** 的用户私有 Query Key 根登记列表，初始包含 `accountKeys.all`；导出 `clearUserPrivateQueries(queryClient)`，遍历列表执行 `queryClient.removeQueries({ queryKey })`。
- `useLogoutMutation` 成功回调保留现有 `authKeys.all` 清理，并调用 `clearUserPrivateQueries(queryClient)`。
- `AuthSessionBridge` 在认证失效订阅回调的**最顶部**调用 `clearUserPrivateQueries(queryClient)`，早于 `current-user`、`logout`、`isLogoutInProgress`、公开路由和 `navigatingRef` 等提前返回；覆盖 `current-user`、`api`、`logout` 三类失效来源。
- `authKeys` 保持现有处理，不放入 Bridge 的清理列表，避免改变 `current-user` 失效只移除 CSRF、`api` 失效写入 `currentUser: null` 的既有语义。
- Account 是第一个登记的用户私有 Query 命名空间。后续 Feature 应把共享的用户私有 Key 根放到 integrations 层（如 `src/integrations/account/account-keys.ts`）并登记到同一列表，不要把 Key 定义在 `features/*` 后由 `integrations/auth` 反向导入（架构规则禁止 integrations 导入 features）。
- 登出成功与 logout 401 可能同时经过 mutation 和 Bridge，清理必须保持幂等（`removeQueries` 本身幂等）。

登录成功时不要求无条件清理全部 Account 缓存，因为 Query Key 已按 userId 隔离；但阶段 0 必须确认是否存在绕过登出流程的账户切换路径，若存在则纳入同一用户作用域清理边界。Sessions Query 本身不判断认证状态；可信 API 的 401 `AUTH_REQUIRED` 继续由现有 Axios 拦截器与 `AuthSessionBridge` 统一处理，不使用 localStorage/sessionStorage。

## 7. 页面与组件职责

Profile 页面负责调用两个查询、映射状态、将数据传入 Header 插槽。不得拼 API URL、直接调用生成 API、维护重复全局状态或把错误转换成虚构数据。

SettingsPageHeader 保持纯 UI：不增加业务 props、不导入 Auth/Account、不请求数据、不增加 Profile 特殊分支。发现真实布局缺陷时另行提出最小修复。

下方昵称、用户名、头像、角色、注册时间等表单保留现状。本次 Header 接入不代表下方表单已经读取真实数据或具备保存能力。

## 8. 测试计划

### 8.1 Sessions Query

覆盖：正确调用 Orval API；参数为 lastActivityAt 降序、第一页（不传不存在的 pageSize）；Query Function 解包 Axios 响应 `.data` 并能正确读取 Query data 中的 `total`（即 `query.data.total`）；Query Key 包含 userId；Summary Key 固定且与未来参数化列表 Key 区分；除可信 API 的 401 `AUTH_REQUIRED` 之外的 API 失败进入 error，不伪造空列表，也不由页面主动清除当前用户；Sessions 返回 401 但错误码非 `AUTH_REQUIRED` 时进入普通 Query error，不触发 Bridge 清理或导航。

401 测试不得用普通 Query 单元测试断言“当前用户仍保留”。如需验证认证失效，使用现有真实 Axios adapter 集成测试模式（参考 `auth-api.integration.test.ts`），断言可信 API 的 401 `AUTH_REQUIRED` 触发现有全局失效流程和 Bridge 清理；由于 QueryClient 默认 `retry: 1`，不得断言只发出一次请求。

### 8.2 Profile 页面

| 场景                                    | 预期                                                          |
| --------------------------------------- | ------------------------------------------------------------- |
| 当前用户成功                            | 真实昵称、邮箱、角色                                          |
| 根相对头像 URL                          | trim 后经 `resolveStorageUrl` 解析到 API origin               |
| 头像为空                                | 不渲染 AvatarImage，只显示 AvatarFallback                     |
| 头像图片加载失败                        | 回退到 AvatarFallback                                         |
| 用户 pending / error                    | 显示对应状态，无示例账户                                      |
| 会话成功                                | 显示 API total                                                |
| total 为 0                              | 显示 0 个有效会话                                             |
| 有最近活动                              | 正确格式化真实秒级时间戳，并保持相对时间表达                  |
| 会话为空                                | 显示暂无活动记录                                              |
| 会话 error                              | 显示不可用，无固定时间                                        |
| 用户成功、会话 500 / 网络失败           | 左侧仍正常显示，右侧显示错误                                  |
| 用户查询 pending                        | Sessions Query 不启动，右侧显示加载占位                       |
| 用户查询 error / null                   | Sessions Query 不启动，右侧显示暂不可用，不永久加载           |
| 用户查询 refetch error 保留旧 data      | 仍按 error 处理，Sessions Query 不启动，右侧显示暂不可用      |
| 用户 A 与用户 B                         | Query Key 不同，不复用彼此会话缓存                            |
| 登出成功                                | Account 用户私有 Query 缓存被清理                             |
| 登出 401 AUTH_REQUIRED                  | Bridge 与 mutation 清理幂等，无重复导航或提示                 |
| Session 失效（current-user/api/logout） | Bridge 在回调入口顶部统一清理 Account 用户私有 Query 缓存     |
| Sessions 401 AUTH_REQUIRED              | 真实 Axios adapter 集成测试断言全局认证失效，不断言用户仍保留 |
| Sessions 401 非 AUTH_REQUIRED           | 普通 Query error，不触发全局认证失效或 Bridge 清理            |
| 相对时间格式化                          | 从 Sessions 公共入口导出并可独立测试                          |
| 示例角色仍在下方表单                    | 断言仅限定 Header 区域，不误判全页静态表单                    |

Query 单元测试使用独立 QueryClient，并可在测试配置中关闭自动重试以缩短普通错误用例；但全局 401 集成测试应保留真实 Axios adapter 和现有拦截器/Bridge 链路，不能用 mock 规避认证失效语义。Header 文案断言必须限定在 Header 容器内；下方表单仍可能保留“示例角色”等静态值，不得使用全页 `queryByText('示例角色')` 断言。

### 8.3 质量门禁

执行 Prettier 检查、pnpm lint、pnpm typecheck、相关 Vitest 测试、pnpm api:check，最终 pnpm check。完整交付时按需执行 pnpm build / pnpm check:full。

不得修改 Orval 生成文件规避类型问题。若契约需要变更，先改 OpenAPI 源文件，再重新生成并审查差异。

## 9. 分阶段实施

### 阶段 0：实施前核对

确认分支与工作区；复核 Profile、Auth 公共导出、Sessions 公共入口；核对 OpenAPI、Orval 和后端排序实现；确认 total、固定 pageSize、排序规则和缓存生命周期实现。检查 `resolveStorageUrl()` 的输入约束与 API origin 配置；复核 Axios 可信 API 401 `AUTH_REQUIRED` → `notifyAuthInvalidated()` → `AuthSessionBridge` 的真实调用链及 `current-user`/`api`/`logout` 分类；确认 Bridge 与登出成功路径通过统一 `clearUserPrivateQueries()` 清理；确认是否存在绕过登出流程的账户切换路径；确认当前用户 Query refetch error 保留旧 data 的行为并以 `isSuccess` 门控 Sessions Query。
退出条件：API 语义、Query 所有权、文件边界、头像 URL 解析和全局认证失效链路明确；契约有疑点先解决。后端 `total`、固定 pageSize=20 和 `lastActivityAt DESC, id DESC` 已完成核对，不将其列为待确认事项。

### 阶段 A：Account Sessions 查询层

在 `src/integrations/account/account-keys.ts` 建立 Summary Key；新增 Query Options 与 Hook，并从 Sessions Feature 公共入口导出；新增 `src/integrations/auth/user-private-queries.ts` 统一登记与 `clearUserPrivateQueries(queryClient)`，登出成功回调与 `AuthSessionBridge` 认证失效回调入口顶部都接入该清理（覆盖 `current-user`/`api`/`logout`，Account 是首个登记的私有 Query 命名空间）；补 Query、登出 mutation、Bridge（含 logout kind 与幂等）和 401 集成测试。不得将 Sessions 页面演示数据改造为真实数据。
退出条件：查询层独立、类型完整、缓存清理覆盖登出与 Session 失效，测试通过；未改变 Auth 当前用户、CSRF 或导航语义。

### 阶段 B：Header 左侧

复用 Auth 当前用户 Query；用真实字段替换示例头像、昵称、邮箱、角色；头像 URL trim 后经 `resolveStorageUrl()` 解析；完成 pending / error / unauthenticated / fallback；不改下方表单。
退出条件：登录用户看到真实资料；错误和未登录不显示虚构用户。

### 阶段 C：Header 右侧

按当前用户 Query 的 `isSuccess` 门控 userId，在当前用户查询成功且 userId 存在后启用 Sessions Summary Query；解包 Orval 响应 `.data`；以 total 显示有效会话数量；以最新 lastActivityAt 显示相对时间；按当前用户状态优先级完成 pending / error / empty / disabled，包括 refetch error 保留旧 data 的情况；验证非认证类左右错误展示互不影响，并通过集成测试确认 401 仍由全局认证链路处理。
退出条件：无固定演示数量或时间。

### 阶段 D：集成验证

执行相关测试与质量门禁；检查重复请求、缓存串号、错误状态、布局溢出和闪烁；回归 Auth 登录、登出、会话过期；更新必要的 Account 开发记录。
退出条件：验收通过，范围与未完成事项记录完整。

## 10. 验收标准

- [ ] 左侧不再出现示例昵称、邮箱、角色。
- [ ] 头像来自 trim 后的 avatar.url，并经 `resolveStorageUrl()` 解析到 API origin；无头像时不渲染 AvatarImage，只显示 AvatarFallback；图片加载失败时回退。
- [ ] 当前用户查询复用 Auth 现有 Query。
- [ ] 会话数量来自 API total，不是 items.length 或硬编码，文案明确为“有效会话”。
- [ ] 最近活动来自 lastActivityAt，正确处理秒级时间戳并保留相对时间展示。
- [ ] Sessions Query 只有在当前用户查询成功并取得 user.id 后才启动。
- [ ] Summary Query Key 包含 userId；未来分页/排序 Sessions 列表使用独立参数化 Key/Options。
- [ ] 登出成功与 Session 失效时都通过统一 `clearUserPrivateQueries()` 清理机制清理 Account Query 缓存；Bridge 清理位于认证失效回调入口顶部，覆盖 `current-user`/`api`/`logout`，早于所有提前返回。
- [ ] 非认证类错误下左右 Query 的 loading / error / empty 状态独立。
- [ ] 除可信 API 的 401 `AUTH_REQUIRED` 之外，API 故障不会被解释成退出登录；可信 API 的 401 `AUTH_REQUIRED` 仍由现有 Axios 拦截器和 AuthSessionBridge 统一处理。
- [ ] 当前用户 pending 时右侧显示加载占位；error/null 时右侧显示暂不可用，Sessions Query 不启动且不永久加载；refetch error 保留旧 data 时仍按 error 处理，不启动 Sessions Query。
- [ ] Orval Sessions 响应已解包 `.data`，`total` 读取正确。
- [ ] 相对时间格式化函数通过 Sessions Feature 公共入口导出。
- [ ] 页面测试的示例文案断言限定在 Header 区域，不误伤下方表单。
- [ ] 失败时不使用静态示例数据伪装。
- [ ] SettingsPageHeader 不包含业务 API / Feature 依赖。
- [ ] 不修改下方表单业务行为。
- [ ] 遵守 Feature 公共入口与 Query Key 约束。
- [ ] 测试和质量门禁通过。
- [ ] Git diff 仅包含批准范围内文件。

## 11. 风险与待确认事项

| 事项                 | 风险                                    | 处理                                                                             |
| -------------------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| Session 排序         | 首项必须对应最新活动                    | 已核实后端按 lastActivityAt DESC、id DESC 稳定排序                               |
| total 语义           | 可能被误认为近期活跃数量或历史次数      | 文案明确为“有效会话”                                                             |
| 分页大小             | 错误传入 pageSize 参数会与 API 契约不符 | 后端固定 20；不传 pageSize                                                       |
| 用户私有缓存生命周期 | Session 失效后旧账户缓存可能残留        | 登出和 Bridge 通过 `clearUserPrivateQueries()` 统一登记列表清理 Account 命名空间 |
| Bridge 提前返回      | 清理可能被 early return 跳过            | 清理放在认证失效回调入口最顶部，覆盖三类来源                                     |
| 查询依赖             | 禁用 Query 的 isPending 可能导致假加载  | 先判断当前用户状态，再判断 Sessions Query 状态                                   |
| refetch error 旧数据 | 只判断 `data?.id` 会误启用 Sessions     | 以当前用户 Query 的 `isSuccess` 门控 userId                                      |
| 头像跨源 URL         | 根相对路径可能请求 Console origin       | 使用 `resolveStorageUrl()` 解析到 API origin                                     |
| Orval 响应层         | 直接读取响应对象会使 total 为 undefined | QueryFn 显式返回 Axios 响应的 `.data`                                            |
| 独立错误展示         | 一侧失败不应遮蔽另一侧成功数据          | 独立映射 UI 状态，但 Sessions Query 依赖用户身份                                 |
| 相对时间             | 静态相对时间可能随时间变旧              | 使用可测试的相对时间格式化函数；不增加定时器                                     |
| 当前设备             | isCurrent 与最近活动不是同一语义        | 本次不替换现有信息项                                                             |

实施前确认：

1. 当前分支和工作区是否仍符合实施条件。
2. 确认 `AuthSessionBridge` 对可信 API 的认证失效入口覆盖 `current-user`、`api`、`logout` 三类来源，清理放在回调入口顶部早于所有提前返回，并确保 Account 私有缓存清理幂等。
3. 实际登出成功路径是否确实经过 `useLogoutMutation`；若存在其他登出入口，需确保它们也接入统一用户作用域缓存清理机制。
4. 是否存在绕过登出流程的账户切换路径；如存在，必须纳入统一用户作用域缓存清理。
5. 右侧是否继续使用“登录会话 / 最近活动”。计划默认保持现有两个信息项标题，仅将数量语义明确为“有效会话”。

## 12. 范围声明

本计划只交付 Account / Profile 页面顶部 Header 的真实数据接入：左侧真实当前用户信息，右侧真实会话数量与最近活动；数据层复用 Auth 并新增 Account Sessions Query；UI 保留现有 Header 和页面视觉结构。

本计划不代表整个 Account 模块、五个真实业务流程全部完成，也不代表 Profile 页面下方资料编辑已经可用。

**执行原则：先审查计划并获得批准，再分阶段实施；每阶段检查 diff、测试和范围，不一次性扩大修改。**
