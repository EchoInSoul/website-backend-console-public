# 状态管理规范

> 状态：Stage 5.1 规范；Stage 5.3 已完成代码整改；2026-12-17 已接入 Zustand 管理跨页面客户端状态
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：Stage 2 [前端总体架构](../architecture/frontend-architecture.md)、Stage 3 [API 集成总体架构](../architecture/api-integration-architecture.md)
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为历史基线；Stage 5.2 已复核当前工作区，Stage 5.3 已完成代码整改；后续以实际工作区为准。

## 1. 状态分类

| 状态类型                   | 示例                                         | 首选归属                                   |
| -------------------------- | -------------------------------------------- | ------------------------------------------ |
| 服务端数据、缓存、请求状态 | 当前用户、列表、详情、统计                   | TanStack Query                             |
| 路由状态                   | 路径参数、分页、筛选、排序                   | TanStack Router Search Params              |
| 页面局部交互状态           | 弹窗、菜单、输入焦点                         | React 本地 state                           |
| 表单状态                   | 字段值、校验错误、提交中                     | 项目表单方案（`react-hook-form` + `zod`）  |
| 跨页面客户端状态           | 主题、语言、Session 通知、经批准的应用级偏好 | Zustand Store（对应 `integrations/` 目录） |
| 认证状态                   | 当前用户、Session 恢复状态                   | 认证 Feature                               |
| CSRF 凭证                  | CSRF Token                                   | `integrations/auth/csrf-token.ts`          |

- MUST：状态由最接近其生命周期的层管理。
- MUST NOT：为了“统一”把所有状态放进全局 Store 或 Context。
- MUST NOT：把 TanStack Query 的服务端数据复制到 Context、Zustand 或组件本地 state。

## 2. TanStack Query

- MUST：服务端数据通过 Query 读取和修改。
- MUST：Query Key、Query Options、Mutation 归属对应 Feature。
- MUST：所有影响响应结果的参数进入 Query Key。
- MUST：Query Key 稳定、可序列化，不使用函数、实例或不可序列化对象。
- MUST：相同资源在 Router Loader 与页面中使用同一 Query Key 体系。
- MUST NOT：在组件中绕过 Feature/API 抽象直接拼接请求。

示例（三个独立的 Query Key，示意）：

```ts
// 管理后台用户列表
const adminUsersListKey = [
  'admin',
  'users',
  'list',
  { page: 1, pageSize: 20, status: 'active' },
] as const

// 当前用户
const currentUserKey = ['account', 'current-user'] as const

// 媒体详情
const mediaDetailKey = ['media', 'detail', mediaId] as const
```

## 3. Query Options 与 Mutation

- MUST：Query Options 由 Feature 提供，可被组件和 Router Loader 复用。
- MUST：Mutation 归属 Feature，成功后精确更新或失效受影响的 Query。
- MUST NOT：无差别清空整个 Query Cache。
- MUST：乐观更新定义失败回滚路径，并考虑并发修改。
- MUST：登录用户变化、登出、Session 失效时清理当前用户私有缓存。

## 4. Router 与 Query 的边界

- MUST：Router 负责导航、参数、Search Params 和路由生命周期。
- MUST：Router Loader 只协调导航预取，不建立第二份业务数据缓存。
- MUST：Loader 需要预取时通过 Router Context 中的 QueryClient 调用 Feature Query Options。
- MUST NOT：同时使用 `Route.useLoaderData()` 和 Query Hook 作为同一份远端数据的并行事实来源。
- 当前 `router.tsx` 已配置 `defaultPreloadStaleTime: 0`，保持该决策，让新鲜度由 Query 决定。

## 5. 本地状态与表单

- SHOULD：能在渲染期间派生的数据不放入 state。
- 表格状态归属：
  - 页码、搜索关键字、状态筛选、排序等影响 URL 与后端请求的表格状态 MUST 由 Router Search Params 管理，服务端数据和请求状态 MUST 归 TanStack Query。
  - `TanStackDataTable` 实例内部唯一维护列显隐和当前页行选择等纯展示状态；业务页面 MUST NOT 复制第二份 visibility 或 selection state，也 MUST NOT 把它们放进全局 Store。
  - `DataTablePagination`、`DataTableBulkActions`、`DataTableColumnHeader`、`DataTableViewOptions`、`DataTableRowActions` 等共享表格 UI 组件不保存表格数据状态；旧 children 组合式 `DataTable` API 已移除。
  - `resetKey` 变化时 MUST 清空内部行选择，选择范围仅限当前页，不跨页保留。
- SHOULD：表单使用 `react-hook-form` + `zod` 校验；校验规则与后端契约一致。
- MUST：表单错误、提交中、成功和失败状态明确。
- MUST：主题、Locale 等应用级偏好通过 Zustand Store 管理，持久化保持既有浏览器存储键与原始值格式，不得复制服务端状态。
- MUST：`LocaleProvider` / `ThemeProvider` 保留为应用级初始化、副作用同步与启动门控边界；Locale 与 Theme Store 位于 `integrations/i18n` 与 `integrations/theme`，应用级组合位于 `app/providers`。

## 6. 认证状态与 CSRF

- MUST：Session Cookie 由浏览器管理，前端不读取或伪造 HttpOnly Cookie。
- MUST：CSRF Token 与 Session Cookie 是不同概念；当前后端使用 `X-CSRF-Token`。
- MUST：`integrations/auth/csrf-token.ts` 是 CSRF Token 的唯一事实来源；Query Data 不得保存第二份 Token。
- MUST：认证状态与 Session 就绪状态分开表达；CSRF 同步失败不能伪装成未登录。
- MUST：认证状态恢复、登出和 401 处理集中管理，不在页面重复实现。
- MUST NOT：在 Stage 5 整改中改变现有认证、CSRF 或 API 错误协议。
- 当前后端 P0 契约已确认；登录/注册不要求 CSRF，登录响应返回后续写请求所需 Token。登录路由没有显式 Login CSRF Token，风险缓解和残余风险见 [API 集成架构](../architecture/api-integration-architecture.md#65-登录-csrf-策略)。

## 7. 全局状态准入

- MUST：确有跨页面、非服务端共享需求时才引入全局客户端状态。
- MUST：引入状态库前说明现有 Context / Query 无法满足的具体问题。
- MUST NOT：用全局状态保存表单草稿、页面弹窗或可由 URL 表达的筛选条件。
- MUST NOT：建立业务数据的第二套缓存。

### 7.1 Zustand 使用规则

- MUST：Zustand 只承接跨页面、非服务端、非 URL、非表单的客户端状态；当前获批范围为主题、Locale 与 Session 通知。
- MUST：Store 归属对应 `integrations/` 目录（`integrations/theme`、`integrations/i18n`、`integrations/auth`），不新建全局 `src/stores/`，不在 Feature 中建立跨模块共享 Store。
- MUST：Store selector 返回原始值或稳定引用；需要返回组合对象时使用 `useShallow` 或分字段选择后在兼容 Hook 中组装，避免每次返回新对象导致快照不稳定。
- MUST：保持既有浏览器存储键与原始字符串格式（如 `console-theme`、`console-locale`、`auth:*`），不改变首屏脚本可读取的值；存储访问必须安全处理不可用环境。
- MUST：模块单例 Store 在测试之间显式重置，不依赖测试执行顺序；不得在生产代码中加入仅服务于测试的分支。
- MUST：Theme / Locale 等兼容 Hook 保持既有返回结构，Provider 仍负责初始化、副作用同步与启动门控。
- MUST NOT：把 TanStack Query 服务端数据、Search Params、表格显隐/行选择、表单状态或页面局部交互状态复制到 Zustand Store。

## 8. 测试与审查

- SHOULD：Query Key 对关键参数的区分有测试。
- SHOULD：缓存失效、登出清理和乐观更新回滚有测试或明确人工验证步骤。
- MUST：代码审查确认服务端数据没有重复缓存。
- MUST：API 数据层行为（Axios、mutator、Query 默认值）不得因状态整改被意外改变。

## 9. 自动化与人工检查

| 规则                 | 工具                | 当前状态                            |
| -------------------- | ------------------- | ----------------------------------- |
| 类型安全             | TypeScript          | 已配置                              |
| Query Key / 缓存行为 | 代码审查 + 测试     | 部分缺失                            |
| 服务端状态唯一来源   | 代码审查            | 人工                                |
| Loader / Query 边界  | 代码审查            | 人工                                |
| 认证 / CSRF 协议     | 代码审查 + 后端契约 | 已确认；登录/注册与根路由守卫已接入 |

## 10. 检查清单

- [ ] 服务端数据只来自 Query。
- [ ] Query Key 包含所有影响结果的参数。
- [ ] Loader 没有维护第二份业务数据。
- [ ] Mutation 精确失效，没有清空整个缓存。
- [ ] 表单、主题、语言等状态归属正确。
- [ ] 跨页面客户端状态只进入获批的 Zustand Store，没有复制服务端数据或 URL 状态。
- [ ] 没有把服务端数据复制到 Context 或本地 state。
