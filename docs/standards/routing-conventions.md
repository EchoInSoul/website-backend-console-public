# 文件路由规范

> 对应决策：D-001
>
> 主方案：TanStack Router 目录式文件路由 + Pathless Layout
>
> 状态：规范基线 v1.1
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 总则

1. `src/routes/` 是路由定义的唯一目录。
2. 以目录式文件路由为主，不以平铺式路由作为默认风格。
3. 公开区域与认证区域使用 Pathless Layout 分离。
4. 使用嵌套路由表达真实页面层级和共享布局。
5. 路由树由 TanStack Router 插件或 CLI 自动生成，禁止手工编辑生成文件。
6. 路由文件只负责路由配置与页面入口组合，业务实现放在对应 Feature。
7. URL 是外部接口的一部分，路径变更必须检查站内链接、外部书签和部署回退行为。

## 2. 推荐目录结构

以下是展示父子关系的规范示意，不是要求一次性创建的空目录，也不代表项目已经确认所有业务页面。**凡目录需要同时承载一个父路由节点（布局、共享守卫或共享加载逻辑）与精确匹配该路径的索引页时，必须同时使用 `route.tsx` 和 `index.tsx`。** 没有子路由、无需独立父布局的简单页面可以直接采用单文件路由。

```text
src/routes/
├── __root.tsx
├── index.tsx                         # /：应用入口解析
├── _public/
│   ├── route.tsx                     # 公开区 Pathless Layout
│   ├── login.tsx                     # /login
│   └── forgot-password.tsx           # /forgot-password
└── _authenticated/
    ├── route.tsx                     # 认证区 Pathless Layout
    ├── dashboard/
    │   ├── route.tsx                 # /dashboard 父路由节点
    │   └── index.tsx                 # /dashboard 索引页
    ├── projects/
    │   ├── route.tsx                 # /projects 父路由节点
    │   ├── index.tsx                 # /projects 索引页
    │   └── $projectId/
    │       ├── route.tsx             # /projects/:projectId 父路由节点
    │       ├── index.tsx             # /projects/:projectId 详情索引页
    │       ├── settings.tsx          # /projects/:projectId/settings
    │       └── tasks/
    │           ├── route.tsx         # /projects/:projectId/tasks 父路由节点
    │           ├── index.tsx         # /projects/:projectId/tasks 索引页
    │           └── $taskId.tsx       # /projects/:projectId/tasks/:taskId
    └── account/
        ├── route.tsx                 # /account 父路由节点
        └── profile.tsx               # /account/profile
```

### 2.1 目标 URL 对照

| 文件                                                         | URL                                  | 说明                                       |
| ------------------------------------------------------------ | ------------------------------------ | ------------------------------------------ |
| `routes/index.tsx`                                           | `/`                                  | 应用入口解析；具体登录/仪表盘去向见 §2.2。 |
| `_public/login.tsx`                                          | `/login`                             | 公开登录页。                               |
| `_authenticated/route.tsx`                                   | 无独立 URL 段                        | 认证区 Pathless Layout。                   |
| `_authenticated/dashboard/route.tsx` + `index.tsx`           | `/dashboard`                         | Dashboard 父节点与索引页。                 |
| `_authenticated/projects/route.tsx` + `index.tsx`            | `/projects`                          | 项目区域父节点与列表索引页。               |
| `_authenticated/projects/$projectId/route.tsx` + `index.tsx` | `/projects/:projectId`               | 项目详情父节点与详情索引页。               |
| `.../$projectId/settings.tsx`                                | `/projects/:projectId/settings`      | 项目设置。                                 |
| `.../$projectId/tasks/route.tsx` + `index.tsx`               | `/projects/:projectId/tasks`         | 项目任务区域父节点与任务索引页。           |
| `.../tasks/$taskId.tsx`                                      | `/projects/:projectId/tasks/:taskId` | 任务详情叶子路由。                         |

Pathless 段 `_public` 和 `_authenticated` 不加入 URL。路由路径类型字符串由生成工具根据源文件生成，示例仅说明路径关系，实际代码应使用生成后的类型路径。

### 2.2 根路径 `/` 的职责

`routes/index.tsx` 是根索引路由，负责应用入口行为，不承担 Dashboard 或其他后台业务页面的主体实现。

推荐的后台入口行为是：

- 认证状态仍在恢复时，展示稳定的加载状态，不提前做错误重定向。
- 已认证用户跳转到默认后台入口（例如 `/dashboard`）。
- 未认证用户跳转到公开登录入口（例如 `/login`）。
- 若产品最终决定根路径展示公开 Landing Page，则由产品路由决策替代上述分流，不允许同时存在两套冲突逻辑。

上述默认落点是架构建议，具体路径可在认证和产品路由清单阶段确认。所有跳转必须使用站内、允许的目标路径；不得直接将未经校验的外部 URL 作为 redirect 目标。

## 3. 文件与目录语义

### 3.1 `__root.tsx`、Root Shell、Root Component 与 Outlet

根路由必须位于 `src/routes/__root.tsx`。Start 应用中需要区分文档外壳与路由内容组件：

- **Root Shell / `shellComponent`（若当前 Start 版本采用该模式）**：负责 HTML 文档层，如 `<html>`、`<head>`、`<body>`、`HeadContent`、`Scripts`、全局样式链接以及必须包裹整个文档的开发工具。Shell 接收 `children`，并且只渲染一次。它不是业务页面布局。
- **Root Route Component**：负责根路由内容层。若显式定义 `component`，通常通过 `<Outlet />` 渲染当前匹配的子路由，并可组合应用级 Provider 或根级 UI。不要在该层重复渲染完整 HTML 文档（除非所用 Start 模式要求并经验证）。
- **`<Outlet />`**：用于在某个 Route Component 中渲染下一级匹配路由；它不是 Shell 的替代物。
- **根级错误与 Not Found**：由根路由配置相应组件或统一边界；错误页面也必须能在应用 Shell 中正常显示。

当前项目已有 `shellComponent: RootDocument` 且 RootDocument 接收 `children` 的写法，应先按锁定 TanStack Start 版本验证并保留，不要仅因其他示例采用 `component + Outlet` 就机械迁移。禁止同时在 Shell 与 Root Component 中重复插入相同页面 Outlet 或重复包装 `<html>`。 在本项目的 SPA 模式下，Shell 用于构建时生成的静态应用文档外壳；业务路由内容由浏览器端应用启动后渲染。它不应被描述为每个用户请求都执行的业务 SSR。

根路由不得堆叠具体业务页面。认证区、公开区和业务区布局应分别放在相应 Pathless Layout 或 Feature/App Layout 中。

### 3.2 `route.tsx`

目录中的 `route.tsx` 表示该目录路由节点本身，可承载该层级的共享布局、路由级加载或守卫。它不是目录索引页面的替代品。

- `projects/route.tsx`：项目区域共享布局或共同路由逻辑。
- `projects/index.tsx`：精确匹配 `/projects` 的索引页面。
- `$projectId/route.tsx`：单个项目详情范围内的共享布局或守卫。
- 子页面通过 Outlet 渲染在父路由布局内。

不得在同一目录中用多个文件表达同一个 URL 节点。不得同时为同一路径创建含义重复的 `projects.tsx` 与 `projects/route.tsx`。

### 3.3 `index.tsx`

`index.tsx` 负责匹配父路由的精确路径。目录下存在多个子页面时，索引页面仍需显式定义，不得期待父布局自动充当索引页面。

### 3.4 Pathless Layout

以 `_` 前缀命名的路由段不进入 URL，但可以包裹子路由并提供布局或逻辑。

本项目统一使用：

- `_public/`：不要求登录的页面区。
- `_authenticated/`：要求具有有效登录态的页面区。

Pathless Layout 的目录名称仍需具有稳定、唯一、可理解的标识。除上述区域外，新增 Pathless Layout 必须有清晰的共享布局或生命周期逻辑，不得仅为分类目录而创建。

### 3.5 `-` 前缀排除规则

TanStack Router 将 `-` 前缀文件或目录排除在路由树之外，可用于在路由目录中共置非路由代码。项目原则上将业务文件放在 `features/`，不把 `routes/` 当作通用文件收纳目录。确需共置少量路由辅助文件时才使用该规则，并应确认它不会被生成到路由树。

### 3.6 `_` 后缀非嵌套路由

`_` 后缀用于让某个路由不嵌套在同名父路由之下。它与 `_` 前缀 Pathless Layout 的作用不同：

- `_` 前缀：创建无 URL 段的父布局路由，子路由仍嵌套在该布局下。
- `_` 后缀：改变该路由的父子嵌套关系，使它不挂在通常推导出的同名父路由下。

本项目默认禁止 `_` 后缀。只有当 URL 必须保持现状、但组件/布局层级确实不能嵌套在默认父路由下时，才可作为例外；必须在实施计划中说明生成后的 route tree 关系并通过实际生成结果验证。

### 3.7 Route Groups

`(group)` 路由组可用于组织文件而不改变 URL，但本项目默认不使用。公开/认证区域已经由 Pathless Layout 表达，避免再叠加一层仅用于分类的 Route Group。确有复杂目录组织需求时，先验证项目锁定版本对该语法的支持，并说明它只改变文件组织而不创建同等意义的路径段或布局节点。

### 3.8 混合平铺路由

项目以目录式为主。仅当某一独立叶子路由结构非常简单、没有父布局需求且目录式明显造成不必要层级时，才可使用平铺文件；不得在同一业务区域内随意混用两套风格。例外应在代码审查中说明理由。

### 3.9 路由语法配置

TanStack Router 的文件命名语义可能受到 `tsr.config.json` 或 Vite 插件配置中的 `routeToken`、`indexToken`、`routesDirectory` 等选项影响。项目规范采用默认约定时，应保留与默认行为一致的配置；若将来修改 token 或路由目录，必须同步更新文档、代码示例、IDE / TypeScript 生成和 CI 验收。

## 4. URL 与参数命名

- 静态 URL 段使用小写 kebab-case，例如 `/account/profile`、`/forgot-password`。
- 动态参数使用 `$` 前缀，参数名使用 camelCase，例如 `$projectId`、`$taskId`。
- URL 参数表达资源标识，不使用含糊的 `$id`，除非上下文确实只有一种实体。
- URL 层级应反映真实资源关系或页面层级，不为组件层级制造 URL。
- URL 不应暴露纯 UI 组件名、内部文件名或实现细节。
- 变更已发布 URL 前，评估书签兼容、内部链接、重定向和外部集成影响。

## 5. 路由文件职责

路由文件可以包含：

- `createFileRoute()` 配置。
- `beforeLoad`、`loader`、`loaderDeps`、`validateSearch` 等路由生命周期配置。
- 路由级 `pendingComponent`、`errorComponent`、`notFoundComponent`（按需要配置）。
- 页面组件的导入与组合。
- 轻量级页面入口组件。

路由文件不得包含：

- 大量业务 UI 实现。
- 多页面共享的业务组件实现。
- 项目、任务、成员等领域规则。
- Axios 实例或内联拦截器。
- 在多个路由文件复制粘贴的认证判断。
- 与当前 URL 无关的全局状态管理。

典型入口：

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { ProjectListPage } from '#/features/projects'

export const Route = createFileRoute('/_authenticated/projects/')({
  component: ProjectListPage,
})
```

注意：`createFileRoute` 的路径字符串由路由生成工具维护。代码示例中的类型路径必须以生成文件为准，不能根据直觉手写或猜测。

## 6. 认证与权限

### 6.1 区域守卫

`_authenticated/route.tsx` 作为认证区域统一入口，调用项目统一的认证状态能力，处理：

- 初始认证状态恢复中。
- 已认证继续进入子页面。
- 未认证时跳转登录页。
- 保留经过校验的内部目标地址，以便登录后返回。

认证状态的读取与恢复归属认证 Feature 或经确认的认证基础设施，不得在每个页面自行读取 Storage 或重复调用当前用户接口。

### 6.2 公开路由

`_public/route.tsx` 可根据产品规则处理“已登录用户访问登录页”的行为，但不得在公开布局与认证布局之间产生互相重定向循环。

### 6.3 权限边界

前端可以根据用户权限信息隐藏入口或阻止明显无效的操作，但真正的数据和操作授权必须由后端 API 再次验证。动态资源页还需要后端校验用户是否有权访问该资源。

### 6.4 重定向安全

登录后的 returnTo / redirect 参数必须限制为本站允许的内部路径。禁止直接接受任意外部 URL，防止开放重定向。解析失败或不安全时回到默认落点。

## 7. Search Params 规范

适合放入 Search Params 的状态：

- 列表分页、排序、筛选、搜索关键词。
- 可分享的标签、视图模式、时间范围等。
- 用户刷新页面或使用前进/后退后应恢复的页面状态。

不适合放入 Search Params 的状态：

- 密码、访问令牌、敏感个人信息。
- 弹窗是否打开等短暂 UI 状态（除非该状态确实需要可分享链接）。
- 大型对象、无法稳定序列化的对象或仅供内部临时使用的数据。

使用规则：

1. 每条路由必须对它消费的 Search Params 进行 `validateSearch` 校验和规范化。
2. 默认值应明确；无效值应回退、纠正或进入明确错误分支，不应让未校验的 `unknown` 在组件中传播。
3. 查询列表数据时，将相关 Search Params 提取为稳定 loaderDeps / Query Key 输入。
4. 生成导航链接时复用现有 search 状态应明确使用 `search` updater，不要无意丢弃分页或筛选条件。
5. Search Params 是用户输入边界，不能直接信任其值。

## 8. Router Loader 与数据预取

TanStack Router 的 Loader 自带路由级缓存；TanStack Query 也有服务端数据缓存。本项目选择 Query 作为业务服务端数据的唯一缓存来源，因此必须遵守以下规则：

- Loader 用于导航过程的数据协调、关键数据预取和路由依赖编排，不负责建立第二份业务数据缓存。
- Loader 需要预取远端数据时，通过 Router Context 中注入的 QueryClient 调用对应 Feature 暴露的 Query Options。
- Loader 应只负责启动/等待预取，不把同一份业务实体作为 Loader Data 返回给页面再次维护。页面通过 Query Hook 读取和订阅 Query Cache。
- Query Key、queryFn、Query Options 与 Mutation 应归属对应 Feature；Router 只消费 Feature 暴露的预取能力或 Query Options。
- Loader 不得绕过 Query Cache 直接 Axios 请求后，再由页面发起一遍相同请求。
- 不要把所有数据请求都机械地塞进 Loader；只有需要随导航预取、避免明显请求瀑布或作为进入页面前置条件的数据才由 Loader 协调。
- `router.tsx` 应按外部缓存集成方式配置适当的 `defaultPreloadStaleTime`（当前项目已有 `0`），让 Router 预加载数据的 freshness 交由 Query 决定；这不关闭 Router 的全部缓存能力。

示意代码（不是可直接复制的最终实现；具体 QueryClient API 以项目实际安装的 TanStack Query 版本为准）：

```tsx
export const Route = createFileRoute('/_authenticated/projects/')({
  loader: async ({ context, deps }) => {
    await prefetchProjectList(context.queryClient, deps)
  },
  component: ProjectListPage,
})
```

`prefetchProjectList` 应在 Feature 的公开接口或允许路由访问的模块边界中提供。它内部使用项目实际锁定版本推荐的 QueryClient 预取 API；规范不预先固定具体方法名，也不预判弃用状态。接入时必须对照锁定的 TanStack Query 版本与官方文档验证，避免使用已弃用的 API 或未经验证的新接口。

禁止同时使用 `Route.useLoaderData()` 和 Query Hook 作为同一份业务远端数据的并行事实来源。Loader 可以返回导航所需的轻量非远端控制信息，但应清楚区分其与 Query 管理的数据。

## 9. 路由级状态组件与错误

- 全局根级提供最低限度的未捕获错误与 Not Found 处理。
- 业务区域可定义适合该区域的 Error / Pending UI。
- Pending UI 应避免因短请求频繁闪烁；阈值和延迟应通过实际 UX 验证，不在每条路由任意配置不同参数。
- API 错误由 Query 与 Feature 处理；路由错误组件不应把所有异常粗暴转换为“页面不存在”。
- Not Found 只用于路由或资源确实不存在的场景，权限错误、网络错误不能统一伪装成 404。

## 10. 自动生成文件

- `routeTree.gen.ts` 是生成文件，禁止手工编辑。
- 新增、删除、移动或重命名路由后，应运行项目配置的路由生成流程（通常由开发服务器或构建插件触发），检查生成结果。
- 若生成文件出现异常，应修正源路由文件或生成配置，不得直接修改生成结果来绕过问题。
- CI 应执行能够触发/验证路由生成与 TypeScript 检查的命令。

## 11. 路由变更检查清单

- [ ] 路由放置在正确的公开 / 认证区域。
- [ ] 目录结构与目标 URL 一致，使用目录式主风格。
- [ ] 父路由与索引路由职责没有混淆。
- [ ] 动态参数命名有业务语义。
- [ ] Search Params 已校验，必要变量进入 loaderDeps / Query Key。
- [ ] 页面实现位于 Feature，路由文件保持轻量。
- [ ] 认证 UX 守卫没有被误当成后端授权。
- [ ] returnTo 不接受任意外部地址。
- [ ] 生成路由树已更新且未被手工修改。
- [ ] 刷新目标 URL、浏览器前进/后退及未匹配路径行为正常。

## 12. 官方参考

- [File-Based Routing](https://tanstack.com/router/latest/docs/routing/file-based-routing)
- [File Naming Conventions](https://tanstack.com/router/latest/docs/routing/file-naming-conventions)
- [Routing Concepts](https://tanstack.com/router/latest/docs/routing/routing-concepts)
- [Search Params](https://tanstack.com/router/latest/docs/guide/search-params)
- [Data Loading](https://tanstack.com/router/latest/docs/guide/data-loading)
- [External Data Loading](https://tanstack.com/router/latest/docs/guide/external-data-loading)
- [Authenticated Routes](https://tanstack.com/router/latest/docs/guide/authenticated-routes)
- [Router Context](https://tanstack.com/router/latest/docs/guide/router-context)
