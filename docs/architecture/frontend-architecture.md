# 前端总体架构规范

> 决策基线：D-001（文件路由）与 D-002（Feature-Based Architecture）
>
> 状态：规范基线 v1.1
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 架构目标

前端应用以业务功能为组织中心，以路由作为页面入口，以 TanStack Query 管理服务端状态，以 Axios 承担 HTTP 传输，以 Orval 提供基于后端 OpenAPI 契约的生成代码。各层职责必须明确，避免同一份数据在多个系统中重复缓存，或让路由层、UI 层直接承担底层 HTTP 细节。

架构需满足：

- 路由结构可从文件系统直接理解，路由层级与 URL 关系清晰。
- 业务实现归属 Feature，跨 Feature 的访问受公开接口约束。
- 基础 UI 不依赖业务模块，业务组件不混入全局 UI 目录。
- 远端数据缓存、失效和请求去重由 TanStack Query 统一管理。
- HTTP 配置集中在 Axios 集成层，业务页面不自行创建 HTTP 客户端。
- 前端仅作为独立后端 API 的消费者，不在前端工程内复制后端业务规则。
- 技术基础设施可以被替换或调整，而不要求大范围修改业务页面。

## 2. 技术定位与运行边界

本项目采用 React + TanStack Start（SPA 模式）+ TanStack Router + TanStack Query + Axios + Orval。

### 2.1 SPA 应用

- TanStack Start 只承担前端应用框架、路由集成、构建与 SPA Shell 能力。
- 应用以客户端渲染为目标，不启用常规 SSR 页面渲染。
- 项目已在 Stage 1 启用并验证 Start SPA mode：构建生成 `dist/client/_shell.html`，开发与生产构建均不依赖 Nitro。后续调整构建配置时，必须重新核对构建输出与部署重写规则。
- 生产部署必须保证静态资源优先正常返回，应用内路径刷新能够回退到 SPA Shell；实际重写规则由部署平台配置决定。
- 不得因为使用 TanStack Start 就默认引入服务端业务层。

### 2.2 不建设 BFF

本项目已明确不使用以下能力承担业务请求：

- TanStack Server Functions。
- TanStack Server Routes 作为业务 API。
- 前端项目内的 API 代理业务层或 BFF。
- 将后端业务逻辑复制到前端服务端入口。

所有业务数据请求直接发往独立后端 API。若未来确需代理、聚合或服务端能力，必须作为新的架构决策单独评审，不能在 Feature 内私自实现。

> 注意：构建工具或部署适配器可能存在服务端构建步骤，这不等于允许添加 BFF。本项目当前不使用 Nitro 或其他 Node 服务运行时承载前端应用；未来如需调整构建适配器，必须单独评审其用途，不能仅凭插件名称推断职责。

### 2.3 安全边界

前端路由守卫、按钮显隐和页面权限判断只用于改善交互体验，**不是安全授权机制**。后端 API 必须独立验证用户身份、租户范围、资源归属和操作权限。任何前端隐藏的页面或按钮，都不能被视为后端已实施访问控制。

## 3. 分层职责

| 层                    | 主要职责                                                                             | 不应承担的职责                                                                               |
| --------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `routes/`             | URL 映射、路由参数与搜索参数校验、布局嵌套、导航守卫、页面入口组合、路由级加载协调。 | 复杂业务规则、完整业务组件实现、Axios 实例、重复的权限规则、服务端业务接口。                 |
| `features/`           | 业务页面、业务组件、业务 Hook、领域类型、表单 Schema、业务状态与用例编排。           | 创建第二套全局 HTTP 客户端、修改 Orval 生成代码、绕过模块公开接口访问其他 Feature 内部实现。 |
| `components/ui/`      | 基础视觉组件与交互原语，例如 Shadcn UI 组件。                                        | 业务实体、业务流程、项目/任务等领域判断。                                                    |
| `components/shared/`  | 真正跨业务复用的展示或交互组件。                                                     | 某个业务模块专属的组件、业务数据请求及业务规则。                                             |
| `hooks/`              | 少量跨 Feature 的通用 Hook。                                                         | 仅被某个 Feature 使用的业务 Hook。                                                           |
| `integrations/api/`   | Axios 实例、请求/响应拦截器、HTTP 错误归一化、Orval 生成代码与生成配置。             | 页面状态、业务 UI、业务流程判断。                                                            |
| `integrations/query/` | QueryClient、默认 Query 配置、Provider、全局缓存策略。                               | 为具体页面实现业务数据展示。                                                                 |
| `lib/`                | 无业务概念的纯函数、通用类型或底层工具。                                             | 领域状态格式化、项目或任务等业务语义。                                                       |
| `app/`（如实际需要）  | 应用级 Provider、应用 Shell、启动初始化协调。                                        | 独立业务 Feature 的实现。                                                                    |

## 4. Router、Query 与 Axios 的协作

### 4.1 TanStack Router

Router 是导航和路由生命周期的管理者，负责：

- 匹配路由及其父子关系。
- 管理 Path Params 与 Search Params。
- 执行 `validateSearch`、`beforeLoad`、路由级 `loader` 等生命周期。
- 负责导航、重定向、路由级 pending/error/not-found 处理。
- 通过 Router Context 注入 QueryClient 等基础依赖。

Router Loader 可以参与数据预取，但必须与 Query 的缓存体系协作，不得构建独立的远端数据缓存。

### 4.2 TanStack Query

TanStack Query 是本项目**业务服务端状态的主要缓存管理者**，负责：

- 查询缓存、Query Key、请求去重和数据新鲜度。
- 查询加载、错误、重试和后台刷新状态。
- Mutation 状态、成功后的缓存失效或更新。
- 不同页面或组件之间远端数据的共享。

任何影响查询结果的变量都必须进入 Query Key。Query Key 必须稳定、可序列化，并唯一描述查询数据。

TanStack Router 本身也有 Loader Cache，用于缓存路由 Loader 的返回值和协调路由预加载。因此不能笼统声称 Router 完全没有缓存。项目的约定是：**业务服务端数据以 TanStack Query 为唯一业务缓存来源；Router Loader 不返回同一份业务实体数据作为第二份页面数据源。** Loader 可以调用 QueryClient 启动或等待预取，但页面通过 Query Hook / Query Options 读取和订阅 Query Cache。

如果使用 Query 作为外部数据缓存，应结合当前 Router 版本配置 `defaultPreloadStaleTime: 0`，让已完成的预加载结果不被 Router 误认为仍然新鲜，交由外部 Query 缓存决定是否重新请求。该配置不代表关闭 Router 的全部 Loader Cache。

禁止将同一份远端数据同时维护在 Query Cache 和另一个全局 Store 中。确有乐观更新、编辑草稿等需求时，应明确区分远端事实数据与本地临时状态。

### 4.3 Axios

Axios 只负责 HTTP 传输层：

- 统一 `baseURL`、超时、请求头和序列化行为。
- 统一认证凭据注入方式（具体机制以认证方案为准）。
- 统一响应错误提取、错误归一化和必要的拦截器。
- 支持取消请求及必要的请求配置透传。

Axios 不负责缓存、页面状态、路由跳转和业务权限判定。业务组件禁止直接 `axios.create()` 或自行维护拦截器。

### 4.4 Orval

Orval 根据后端 OpenAPI 契约生成 API 类型及请求代码，生成文件属于机器维护产物：

- 禁止手工修改生成文件。
- 生成配置与生成结果必须可重复、可审查。
- 生成 DTO 不得在业务 Feature 中重复手写一份同义类型。
- 生成代码的准确输出目录、分组方式和是否生成 TanStack Query 集成，应在 API 契约阶段根据真实 OpenAPI 与 Orval 版本确定；本阶段不预先锁死生成器配置。
- 如需对生成接口进行业务适配，应写在生成目录之外的适配层或对应 Feature 中。

## 5. 推荐数据流

```text
用户导航
   │
   ▼
TanStack Router
   ├── 匹配 URL / 校验 Params / Search Params
   ├── beforeLoad：认证状态与导航体验检查
   └── loader：按需调用 QueryClient 预取
                  │
                  ▼
             TanStack Query
             ├── Query Key / Cache
             └── queryFn / mutationFn
                       │
                       ▼
                 Orval API 函数
                       │
                       ▼
                   Axios Client
                       │
                       ▼
                 独立后端 API
```

页面组件通过 Query hooks / Query options 读取和修改远端数据。页面不直接负责构造底层 HTTP 请求。

## 6. 状态归属

| 状态类型         | 示例                                           | 归属                                                                                            |
| ---------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 路由状态         | 当前路径、项目 ID、列表页码、可分享筛选条件    | TanStack Router / Search Params                                                                 |
| 服务端状态       | 项目详情、任务列表、成员列表、服务端统计       | TanStack Query                                                                                  |
| 组件临时状态     | 弹窗打开、下拉菜单展开、当前输入焦点           | 组件本地 State                                                                                  |
| 表单编辑状态     | 未提交字段、校验错误、提交中状态               | 表单实例 / 对应 Feature                                                                         |
| 跨页面客户端状态 | 主题、Locale、Session 通知等跨页面非服务端状态 | 经过评审的客户端状态方案（当前为对应 `integrations/` 下的 Zustand Store）；不得复制 Query Cache |

不应为了“全局统一”而把所有状态塞进全局 Store。状态应由最接近其真实生命周期的层管理。

当前获批的 Zustand Store 仅限 Theme、Locale 与 Session 通知，分别位于 `integrations/theme`、`integrations/i18n` 与 `integrations/auth`；Store 不承接服务端数据、Router Search Params、表单草稿或页面局部状态。

## 7. 依赖方向

依赖关系不是一条串行流水线，而是以 App / Route 作为组合入口、Feature 作为业务实现、基础设施作为被依赖能力的有向图：

```text
Application composition (Router entry / root route)
   ├── routes/ ───────────────> Feature public interfaces
   ├── app/layouts/ (optional)
   └── integrations/* providers & stores

Feature modules
   ├──> components/ui
   ├──> components/shared
   ├──> hooks
   ├──> lib
   ├──> integrations/api
   ├──> integrations/query
   └──> integrations/auth (optional)

components/shared ──> components/ui / lib (when needed)
integrations/* ─────> lib / lower-level integration contracts (when needed)
```

图中表示允许的依赖方向，不表示所有 Feature 都必须依赖所有基础层。具体规则：

- `app/` 负责装配 Router、Provider 和应用级 Layout，不承载具体业务规则。
- `routes/` 可以依赖 Feature 公开接口，负责路由配置和页面入口组合。
- Feature 可以依赖基础 UI、共享 UI、通用 Hook、lib、API、Query 和经批准的 Auth adapter。
- `components/ui`、`components/shared`、`hooks`、`lib`、`integrations` 不得依赖具体业务 Feature。
- `integrations/api` 不得依赖 `features/auth`；如 HTTP 请求需要读取凭据，应依赖稳定、低层的认证凭据接口或 `integrations/auth` adapter。
- `integrations/query` 不得导入页面或 Feature UI；业务 Query Options 应归属于 Feature。
- Zustand Store 与对应基础设施放在 `integrations/` 下，不新建全局 `src/stores/`；Feature 不得绕过公开入口直接依赖未经批准的 Store。
- Feature 间默认不建立直接依赖；需要协作时通过目标 Feature 公开接口，或由上层 Route / App 完成组合。
- 任何模块依赖不得形成环路。

## 8. 错误处理职责

- Axios 层：把网络错误、HTTP 错误与响应体整理为稳定的传输错误形态，不负责决定具体页面如何呈现。
- Query 层：保留查询或变更的错误状态，负责缓存与重试策略。
- Feature 层：将业务错误映射为用户可理解的反馈，处理业务级失败分支。
- Router 层：处理路由加载错误、未匹配页面及导航重定向。
- 全局 UI：处理无法在局部消化的未预期异常。

不得在 Axios 拦截器中无条件弹出业务 Toast，也不得在每个页面重复实现相同的网络错误解析。

## 9. 架构演进规则

新增全局层、跨 Feature 抽象、状态管理库、请求库或服务端能力前，必须先说明现有层无法满足的具体问题。不得仅因为“未来可能复用”就提前抽象，也不得为了减少文件数而把多个业务模块合并成一个 Feature。

## 10. 官方参考

- [TanStack Start — SPA Mode](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode)
- [TanStack Router — Router Context](https://tanstack.com/router/latest/docs/guide/router-context)
- [TanStack Router — Data Loading](https://tanstack.com/router/latest/docs/guide/data-loading)
- [TanStack Query — Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)
