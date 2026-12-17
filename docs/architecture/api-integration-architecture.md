# API 集成总体架构规范

> 技术基线：Axios + Orval + TanStack Query
>
> 前端模式：TanStack Start + SPA
>
> 后端边界：独立后端，OpenAPI 为契约事实来源
>
> 状态：设计基线 Draft 1.0（已实施；当前契约快照见 4.1）
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 目标

建立一条明确、可重复、可测试的 API 数据链路：后端维护 OpenAPI 契约，前端基于契约生成类型和请求函数，Axios 统一处理 HTTP 传输，Feature 使用 TanStack Query 管理服务端状态。

核心要求：

- OpenAPI 是请求路径、参数、请求体、响应结构和安全要求的事实来源。
- Orval 生成代码可重复生成，且与手写代码隔离。
- 所有普通 API 请求走统一 Axios 实例。
- TanStack Query 是业务远端数据的唯一缓存来源。
- Query Key、查询参数、Mutation 和缓存失效由相应 Feature 负责。
- 认证 Cookie 由浏览器管理，前端不复制或伪造 Session Cookie。
- CSRF Token 与 Session Cookie 是不同概念，不能互相替代。
- 文件传输按二进制和 Range 语义单独验证。

## 2. 总体数据流

```text
后端 OpenAPI 契约
       │
       ▼
OpenAPI 契约快照 / 同步流程
       │
       ▼
      Orval 8.53.0
       │
       ├── TypeScript DTO / Models
       ├── Axios 请求函数
       ├── TanStack Query v5 Hooks
       ├── Query Keys / Query Options
       └── Mutation Hooks / Mutation Options
                    │
                    ▼
             Axios Instance
             ├── baseURL / credentials
             ├── CSRF Header 注入
             ├── timeout / AbortSignal
             └── AxiosError
                    │
                    ▼
              Independent Backend

Feature API Adapter
       │
       ├── 业务参数规范化 / 用户身份维度
       ├── Query meta / enabled / select
       ├── 认证同步 / CSRF / 特殊错误处理
       ├── Mutation 后置行为 / 缓存失效
       └── 非 OpenAPI 批量业务流程
                    │
                    ▼
            TanStack Query Cache
                    │
                    ▼
              Feature UI / Page
```

Zod API Schemas 由独立的 Orval 配置生成，不与 Axios / TanStack Query 主生成目录混合。

## 3. Orval 生成策略

### 3.1 当前正式决策

**Orval 统一生成通用 API 与 TanStack Query v5 基础设施。** 主生成配置使用 Orval 8.53.0 的 `client: 'react-query'`、`httpClient: 'axios'`，并接入项目现有 Axios Mutator；显式启用 Query v5 与 AbortSignal。Zod 继续由独立配置生成。

主生成产物包括：

- API 请求函数及 TypeScript DTO / Models。
- 普通 JSON API 对应的 `useQuery` / `useMutation` Hooks。
- Query Keys、Query Options factory。
- Mutation Keys、Mutation Options factory。

36 个 OpenAPI operations 全部保留请求函数和契约类型。`GET /storage/{storage_key}` 与 `HEAD /storage/{storage_key}` 是二进制/元数据传输操作，只保留请求函数，不生成普通 Query / Mutation Hook。

### 3.2 生成代码与业务代码的边界

生成器负责稳定、重复的通用代码；Feature 负责业务语义。Feature 可以在生成产物之上增加适配，但不能复制一套通用请求层。

Feature 仍然负责：

- 分页、筛选、排序等业务参数规范化。
- 需要用户隔离的 Query Key 追加身份维度。
- `enabled`、`select`、私有缓存 `meta` 等业务查询选项。
- 登录成功后的身份与 CSRF 状态同步。
- 退出、Session 失效和账号切换时的请求取消与私有缓存清理。
- 特殊错误码、业务副作用、缓存更新与失效策略。
- OpenAPI 没有对应批量操作时的业务流程编排。
- 文件上传、下载、Range 和二进制响应的专用处理。

认证当前用户、CSRF 同步和 Health 查询具有额外业务语义，允许使用基于生成 Query Key / Options 的轻量业务 Query Options；这不构成重新手写普通 API Hooks 的理由。

### 3.3 生成器配置与例外

- 主配置：`orval.config.ts`，Orval 8.53.0、React Query v5、Axios、`tags-split`。
- Axios Mutator：`src/integrations/api/orval-mutator.ts`，统一使用 `axiosInstance`，并导出 `ErrorType<T> = AxiosError<T>`。
- Zod 配置：`orval.zod.config.ts`，继续使用独立 `generated-zod/` 目录。
- 生成文件禁止手改；需要业务差异时在 Feature Adapter 中覆盖或包装生成 Options。
- Storage GET / HEAD 通过 operation-level override 显式排除普通 Query / Mutation Hook。

## 4. OpenAPI 契约输入与版本管理

### 4.1 契约来源

后端负责维护正式 OpenAPI。前端使用后端发布的契约快照作为生成输入。

当前仓库已保存可审查快照：

```text
openapi/
└── backend.openapi.json
```

快照基线：

- 来源：`http://localhost:3001/api/v1/openapi.json`
- 获取日期：2026-12-17
- 后端基线：`410bb4d` 之后的 API 契约与运行时校验对齐改动（工作区同步）
- 契约版本：OpenAPI 3.1.0 / `info.version` 1.0.0
- 统计：26 paths / 36 operations
- SHA256：`b806394ee9bb48feccfce415056ffcf5d0429ec130d9772e17153ebc341ee359`

后续更新必须从后端正式契约同步，并同步更新来源、日期与校验记录；不得在前端手工编辑快照来掩盖后端问题。

### 4.2 为什么建议提交快照

- CI 不依赖某个临时在线 Swagger 地址才能生成。
- 同一提交可重复得到相同生成结果。
- API 契约变化可以通过 Git Diff 审查。
- 前端可记录本次生成所使用的契约版本。

快照不是前端的第二个真相来源。不得在前端随意编辑契约来掩盖后端问题。更新时应从后端正式契约同步，并记录来源和更新时间。

### 4.3 生成文件

当前目录结构：

```text
src/integrations/api/
├── generated/              # Orval 生成（Axios + TS Models + Query/Mutation Hooks），禁止手改
├── generated-zod/          # Orval 生成（Zod API Schemas），禁止手改
├── index.ts                # 公共契约入口（类型、枚举、ZodSchemas、helper）
├── schema-helpers.ts       # requireApiField / requireAtLeastOneApiField
├── axios-instance.ts       # 手写 Axios 实例
├── orval-mutator.ts        # 手写 Orval mutator + AxiosError ErrorType
├── api-error.ts            # 手写错误归一化类型/辅助函数
└── health-query.ts         # Health 特殊业务查询适配
```

`orval.config.ts` 与 `orval.zod.config.ts` 放项目根目录，必须保持两套生成目录与手写适配代码分离；两个配置分别通过 `ORVAL_OUTPUT_DIR` / `ORVAL_ZOD_OUTPUT_DIR` 支持临时目录校验。

### 4.4 生成代码管理

- `src/integrations/api/generated/` 与 `src/integrations/api/generated-zod/` 纳入 Git，保证生成结果可审查、CI 可比较 diff。
- 生成目录禁止手工修改；修复契约问题应修改后端 OpenAPI，前端映射放在生成目录之外。
- ESLint 与 Prettier 忽略两个生成目录，避免检查工具改写生成代码。
- `openapi/backend.openapi.json` 是后端契约快照，不参与 Prettier 格式化，保持与后端输出一致。
- `orval.config.ts` 与 `orval.zod.config.ts` 必须纳入 TypeScript 类型检查范围（`tsconfig.json` 的 `include`）与 ESLint 检查范围。
- `api:generate` 依次生成 Axios / TypeScript 与 Zod 产物；`api:check` 在系统临时目录分别运行两套配置并与 committed 生成目录逐文件比较，发现新增、缺失、变化或意外文件时失败。
- 生成行为验证以 Orval 8.53.0 为准：Zod 使用 `client: 'zod'`、`mode: 'single'`、`generateReusableSchemas`、`strict` 全位置启用与 Zod 4 target；已验证 `minProperties` 丢失、strict object、query default 等差异并记录在 [API 契约规范](../standards/api-contract-conventions.md#15-已验证的生成器差异与契约待办)。

## 5. Axios 传输层

### 5.1 单一实例

全项目普通 JSON API 使用一个受控 Axios 实例。禁止 Feature 或组件自行创建独立 Axios 实例、重复配置拦截器或散落 API Base URL。

实例应统一管理：

- API Base URL。
- 超时时间。
- `withCredentials`（Cookie Session 需求）。
- 请求取消信号（AbortSignal）。
- CSRF Header 注入策略。
- 错误提取和归一化。
- 文件上传/下载所需的必要请求选项透传。

### 5.2 Base URL

当前 OpenAPI 路径已经包含 `/api/v1` 前缀，而 `/storage/{storage_key}` 位于该前缀之外。因此推荐 `VITE_API_BASE_URL` 表示后端 Origin（例如 `https://api.example.test`），不要再额外包含 `/api/v1`，避免生成路径重复拼接前缀。

如果实际部署采用同源反向代理，可以将该变量配置为同源 Origin 或使用相对地址方案，但必须统一一种规则。`VITE_` 前缀变量会进入浏览器构建产物，只能放公开配置，禁止放密钥或私密凭据。

### 5.3 Mutator 行为

Orval 自定义 Axios mutator 应：

- 接收生成操作提供的 Axios 请求配置。
- 使用统一 Axios 实例执行请求。
- 原样透传 `signal`、headers、params、responseType 等必要选项。
- 对正常 JSON 请求返回符合生成函数类型约定的响应体。
- 导出 `ErrorType<T> = AxiosError<T>`，让 Orval 生成的 Query / Mutation Hooks 使用真实的 AxiosError 类型；错误响应 payload 在 OpenAPI Schema 不完整时仍按 `unknown` / 对应契约类型安全处理。
- 不在 mutator 中做页面导航、Toast 或业务权限判断。

建议默认返回 Axios response 的 `data`，但保留后端 JSON 的实际业务 envelope（例如 `{ data: ... }`），不要在全局拦截器里不分接口地自动剥离 `data`。不同接口目前并非全部使用相同响应包装。

### 5.4 取消请求

Orval 生成的 Query Hooks / Options 应把 TanStack Query 提供的 AbortSignal 传递至生成 API 函数，再由 Orval Mutator 传递给 Axios。Feature 覆盖 queryFn 时也必须保留该 signal。路由切换、身份切换或查询失效时，确保请求取消链路可用。

## 6. Cookie Session 与 CSRF

### 6.1 当前契约可确认的事实

- 登录接口成功后由服务端设置 Session Cookie。
- 登录响应包含用户对象与 `csrfToken`。
- 存在 `GET /api/v1/user/auth/csrf`，返回当前 Session 绑定的 CSRF Token。
- 退出、部分资料/密码/会话操作声明了 CSRF 失败响应。
- 当前 OpenAPI 未给出 Session Cookie 的实际名称、CSRF Header 名称、Cookie 属性和完整受保护操作清单。

### 6.2 前端原则

- 不采用 Bearer Token 作为当前契约的默认认证方式。
- 不从 JavaScript 读取或手动写入 HttpOnly Session Cookie。
- 浏览器负责保存和发送 Session Cookie。
- 跨源请求需要按实际部署配置 Axios `withCredentials`；同源部署则按同源策略验证。
- CSRF Token 不等于 Session Token。
- CSRF Token 若由 JSON 响应返回，应由单独的认证适配层维护；在未确认服务端另有 CSRF Cookie 机制前，不得假设 Axios 内建 XSRF Cookie 读取功能会自动读取 JSON 中的 Token。
- 不把 Session Cookie 或 CSRF Token 写入 URL、日志或错误遥测。

### 6.3 CSRF Token 生命周期与自动重试

CSRF Token 只存放在轻量级、仅内存的认证适配状态中：

1. 登录成功：从响应读取 Token 并保存到内存。
2. 页面刷新：先恢复 Session（检查当前用户），成功后再调用 CSRF 获取接口恢复 Token。
3. 受保护的写操作：由统一请求层按后端确认的 Header 名称和操作清单附加 Token。
4. 登出成功或确认 Session 失效：清空 Token，并清理当前用户的私有 Query Cache。
5. CSRF Token 失效：仅在满足 6.3.1 条件时自动刷新并重试一次。

不要在本阶段提前决定 localStorage、sessionStorage 或 Cookie 存储 CSRF Token。除非后端明确采用可读 CSRF Cookie 方案，否则优先内存管理。

#### 6.3.1 自动重试前提

当前实现不是无条件重放，只有同时满足以下条件才对 `403 CSRF_TOKEN_INVALID` 自动刷新并重试：

- 请求方法不是 `GET` / `HEAD` / `OPTIONS`，且不是登录/注册豁免路径。
- 请求目标是可信 API Origin 与允许的 API 路径前缀。
- 错误码明确为 `CSRF_TOKEN_INVALID`，不是其他 403。
- 当前请求尚未执行过 CSRF 重试；最多重试一次。
- 请求体可安全重放：JSON、FormData、Blob/File、ArrayBuffer 等允许；Stream / ReadableStream 不自动重试，也不触发刷新。
- 刷新结果属于当前 Session generation；登录、登出或认证重置后的旧刷新结果不得写入 Token 或重放旧请求。
- 并发失效请求共享同一个 single-flight 刷新 Promise。

后端保证：受保护写路由的 CSRF 校验在业务 Handler 之前执行，因此 CSRF 失败响应不会代表业务操作已经发生。若后端执行顺序变化，必须立即停止自动重试，改为由业务层显式处理。

刷新失败时传播刷新错误，不把最初的 403 冒充为刷新错误；重试错误也直接传播。刷新失败会清除内存 Token 并清理同步标记，后续写操作需要重新同步或由用户重试。

### 6.4 CORS 与 Cookie

若前后端不同源，后端必须：

- 允许精确的前端 Origin，而不是使用 `Access-Control-Allow-Origin: *` 搭配凭证。
- 正确允许 Credentials。
- 正确处理预检请求和 CSRF Header。
- 根据站点部署关系设置 Cookie 的 `HttpOnly`、`Secure`、`SameSite`、`Path`、`Domain` 和过期策略。

若跨站部署需要 `SameSite=None`，还必须使用 `Secure`，并考虑浏览器第三方 Cookie 限制。具体属性只能由后端真实配置确认，不能从当前 OpenAPI 推断。

### 6.5 登录 CSRF 策略

后端已确认：注册与登录不挂认证，也不要求 CSRF；登录成功响应返回 `csrfToken`，后续认证写请求通过 `X-CSRF-Token` 使用该 Token。`GET /user/auth/csrf` 可在已有 Session 时重新获取 Token。

Login CSRF 的当前风险缓解是 JSON Content-Type、浏览器 CORS 预检、精确 Origin 白名单和 `SameSite=Lax` Session Cookie。后端没有对登录路由提供显式 Origin/Referer 校验或预认证 CSRF Token；前端不得自行发明 Login CSRF Token。若需要更强防护，应由后端新增对应策略。

### 6.6 服务可用性与认证状态

服务可用性只用于公开页提示，不阻断登录/注册 UI，也不单独派生出认证状态类型：

- 服务状态由现有 `GET /api/v1/health` 统一判断，不由各页面自行解析 HTTP 状态。
- 只有 HTTP 200 且健康响应为 `ok` / 数据库为 `up` 才视为可用。
- `503`、网络错误、超时、其他 HTTP 状态和响应格式异常均视为不可用。
- 取消的请求不得归类为服务不可用。
- 健康检查 Query 使用独立 Key 和缓存；不可用时每 10 秒轮询，恢复后自动停止；公开布局异步读取该 Query 决定是否显示横幅，不阻塞登录/注册渲染。
- 公开路由无论健康检查结果如何都渲染登录/注册 UI；不可用时显示现有横幅并禁用提交，不显示独立错误页。
- 公开路由通过 `/user/me` + CSRF 判断完整会话：两者都成功时重定向 `/`；验证失败时仍渲染登录/注册 UI，并使用 Sonner `info` 提示一次，不显示独立错误页。
- 受保护路由验证 `/user/me` 与 CSRF；任一步失败都重定向 `/login`，不渲染受保护内容。
- 只有 `401 AUTH_REQUIRED` 按现有拦截器清理认证状态；其他 401、500、503 和网络错误不主动清除 Token 或认证缓存。
- 不新增服务不可用、身份验证失败或通用加载失败页面；未预期异常交给框架默认错误处理。

## 7. TanStack Query 层

### 7.1 全局职责

`integrations/query/` 只放 QueryClient 创建、默认配置和 Provider。具体业务 Query Options、Query Key 与 Mutation 放在各自 Feature。

### 7.2 Query Key

- 普通 OpenAPI 操作的基础 Query Key 由 Orval 生成，Feature 不再为同一接口另造一套重复 Key。
- 任何影响请求结果的参数必须进入 Key；生成的 Query Key 已包含 operation 的请求参数。
- Key 使用稳定、可序列化的数据。
- 需要按当前用户隔离的数据，由 Feature 在生成 Key 基础上追加用户 ID 等身份维度。
- 业务参数进入生成 Hook / Options 前先做与请求一致的规范化，避免 `undefined`、默认值与空字符串产生意外缓存分叉。
- 生成 Key 的 URL 根节点可用于按资源范围失效；详情类 URL Key 则按实际 operation Key 精确失效。

### 7.3 Generated Hooks 与 Feature Query Options

- 普通 API 查询优先使用 Orval 生成的 `useXxx` Hook 与 `getXxxQueryOptions` factory。
- 普通 API Mutation 优先使用生成的 `useXxx` Hook 与 `getXxxMutationOptions` factory。
- Feature Adapter 只增加业务所需的参数转换、`enabled`、`select`、身份维度、私有缓存 `meta` 和缓存失效行为。
- Query Options factory 必须能在组件和 Router Loader 中复用；Loader 不得调用 React Hook。
- 认证当前用户、CSRF 同步、Health 和非 OpenAPI 批量流程允许保留业务专用 Query / Mutation，因为它们包含普通生成 Hook 无法表达的状态转换或流程语义。

### 7.4 Router Loader 协作

Router Loader 可以调用 QueryClient 预取，但不应把同一份服务端业务数据同时作为 Loader Data 与 Query Data 的双重事实来源。Loader 负责导航协调；页面组件通过 Query 读取缓存。具体预取 API 必须使用项目最终安装版本支持的 TanStack Query API，不在规范中固定弃用的方法名。

### 7.5 Mutation 与缓存失效

- 普通 OpenAPI Mutation 使用 Orval 生成的 Mutation Hook / Options；业务副作用和缓存失效仍由 Feature 提供。
- 创建、修改、删除成功后，只更新或失效受影响的生成 Query Key 范围。
- 不默认清空整个 Query Cache。
- 乐观更新必须具备回滚和并发一致性考虑。
- 所有用户私有 Query 使用统一 `meta.authScope = 'private'` 标记；登录用户变化、登出、Session 失效时，先取消匹配请求，再清理私有缓存，避免账户间数据残留和旧请求回写。
- 当前用户与 CSRF 同步属于认证控制查询，使用明确的认证 Key 并在登出时单独清理。

## 8. 错误处理

Axios 层统一提供可识别的传输错误形态，但不能吞掉 HTTP 状态和服务端错误码。建议稳定错误类型至少包含：

- `status`：HTTP 状态码。
- `code`：后端稳定机器错误码（若后端提供）。
- `message`：可展示或可映射的错误消息。
- `details`：可选字段错误或上下文信息。
- `requestId`：可选追踪标识。

当前 OpenAPI 许多错误响应只有 description，没有 `content/schema`，因此前端在契约补齐前必须把错误响应视为 `unknown`，不能虚构字段结构。

特殊处理边界：

- 401：可能代表登录凭据错误、未认证或 Session 失效，必须结合 endpoint 与错误码判断，不能对登录失败也触发全局登出流程。
- 403：可能代表 CSRF 失败，也可能代表角色/资源权限不足。必须通过稳定错误码区分，不能把所有 403 都自动刷新 CSRF。
- 404：由 Feature 决定资源不存在时的 UI。
- 409：由 Feature 决定冲突恢复方式。
- 5xx / 网络错误：显示可恢复的错误状态，不暴露服务端堆栈。

不要在 Axios 拦截器中无条件弹出业务 Toast 或直接导航。认证状态变化由统一 Session 管理流程协调，避免并发 401 造成多次跳转。

## 9. 文件与特殊 HTTP 场景

### 9.1 上传

- 使用 `FormData`。
- 浏览器环境不要手动拼接 `multipart/form-data` boundary；交由浏览器 / Axios adapter 正确生成。
- `onUploadProgress` 等配置通过 mutator 透传。
- 上传成功后根据业务需要失效媒体列表或关联资源 Query。
- 明确文件大小、MIME、访问级别及失败码。

### 9.2 下载与 Range

`GET /storage/{storage_key}` 支持 200 / 206 / 401 / 404 / 416，属于二进制资源接口，不应按普通 JSON envelope 处理。后端应在 OpenAPI 中声明 `application/octet-stream` 或实际 MIME、二进制 schema、Range 请求 Header 及 `Content-Range`、`Accept-Ranges`、`Content-Length` 等响应 Header。

前端是否建立 `integrations/storage/` 专用封装，取决于是否需要 Blob 下载、Range、媒体预览和下载文件名等能力。不要在普通 JSON mutator 中无条件把所有响应转换为 Blob。

## 10. 推荐目录

以下是目标结构，目录仅在有真实代码时创建：

```text
openapi/
└── backend.openapi.json         # 后端契约快照（已建立）

orval.config.ts                  # Axios / TS 生成配置
orval.zod.config.ts              # Zod API Schema 生成配置

src/
├── integrations/
│   ├── api/
│   │   ├── generated/            # Orval 生成（Axios + DTO + Query/Mutation Hooks），禁止手改
│   │   ├── generated-zod/        # Orval 生成（API Zod Schemas），禁止手改
│   │   ├── index.ts              # 公共契约入口
│   │   ├── schema-helpers.ts     # requireApiField / requireAtLeastOneApiField
│   │   ├── axios-instance.ts     # 手写
│   │   ├── orval-mutator.ts      # 手写，声明 AxiosError ErrorType
│   │   └── api-error.ts          # 手写
│   ├── auth/                     # 无 UI 的 Session / CSRF 适配
│   └── query/
│       ├── query-client.ts
│       └── query-provider.tsx
└── features/
    ├── auth/
    ├── account/
    ├── admin/
    │   ├── users/
    │   └── sessions/
    ├── settings/
    └── media/
```

## 11. 当前已确定的实现基线

> 以下内容已在当前 Console 实现中固定；后端契约相关事实仍以 [当前 API 领域映射](./current-api-domain-map.md) 为准。

- Session Cookie 的名称、Domain、SameSite、Secure、HttpOnly、Path 与 Max-Age。
- CSRF Header 的精确名称和受保护操作清单。
- 登录前 CSRF 防护机制（已确认：登录/注册不要求 CSRF；登录响应返回后续写请求 Token）。
- 后端最终错误 JSON schema 与错误码体系。
- 时间戳是 Unix 秒还是毫秒。
- 媒体 Range 响应的确切 Header 和 Content-Type。
- 项目、任务、成员等未来尚未实现的 API。
- Orval 主配置固定为 Orval 8.53.0、`client: 'react-query'`、`httpClient: 'axios'`、`mode: 'tags-split'`、Query v5 与 AbortSignal；Zod 4 继续由独立 `single` 配置生成。
- TanStack Query 全局默认 `staleTime` 为 30 秒；具体 Query 可按业务覆盖 retry、enabled 与 staleTime。

这些内容必须从后端实际实现或后续明确决策中获得，禁止凭猜测写成已确认规范。

## 12. 官方参考

- [Orval — Custom Axios Instance](https://orval.dev/docs/guides/custom-axios/)
- [Orval — Output Configuration](https://orval.dev/docs/reference/configuration/output/)
- [Orval — React Query](https://orval.dev/docs/guides/react-query/)
- [TanStack Query — Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)
- [TanStack Query — QueryClient](https://tanstack.com/query/latest/docs/reference/QueryClient)
- [Axios — Request Config](https://axios-http.com/docs/req_config)
