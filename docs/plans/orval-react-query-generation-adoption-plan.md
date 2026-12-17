# Console 全项目 Orval + TanStack Query 自动生成体系迁移计划

> **状态：** 已批准并实施；`pnpm check` 与 `pnpm build` 均通过。
>
> **项目：** `E:\full-stack\console`
>
> **审计基线：** `development` / `befe2b9`
>
> **日期：** 2026-12-17
>
> **迁移方式：** 全项目一次性整体迁移，不按 Feature 试点，不分批交付，不长期保留新旧两套实现。

---

## 1. 目标摘要

本次不是简单增加一个 Orval 配置，而是对 Console 全部 API 与 TanStack Query 基础代码进行一次完整整理。

- 将 OpenAPI 中适合生成的 API 请求、TypeScript 类型、Query / Mutation Hooks、Query Keys、Mutation Keys、Query Options 和 Mutation Options 统一交给 Orval。
- 继续使用现有 Axios 实例作为唯一 HTTP 请求入口，保留 Cookie Session、CSRF、拦截器、取消请求和错误传递机制。
- 保留现有 Zod 独立生成体系，不把 Zod Schema 与 React Query 生成混在一起。
- Feature 只保留真正的业务逻辑：认证流程、参数规范化、用户身份隔离、特殊错误语义、缓存更新、副作用和业务编排。
- 删除被 Orval 生成代码取代的手写通用实现，不长期维护两套 Query / Mutation / Query Key。
- 一次性覆盖 Auth、Admin Users、Account Sessions、Account Profile、Health、Settings、Media 等全部 API 模块。

**核心原则：通用代码由生成器负责，业务行为由业务代码负责。**

## 2. 本次范围

### 2.1 必须完成

1. 主 Orval 生成器从仅生成 Axios 请求函数调整为生成 TanStack Query v5 集成代码。
2. 生成代码继续调用当前统一 Axios Mutator，不引入第二套 Fetch 客户端。
3. 覆盖 OpenAPI 快照中全部适用操作，不按 Feature 分批迁移。
4. 迁移所有手写 Query / Mutation / Query Key / Query Options 使用点，包括页面直接调用点。
5. 明确生成代码与 Feature 业务包装的边界。
6. 清理被生成代码替代的旧手写通用请求包装、Hooks、Keys 和重复 Options。
7. 统一身份隔离、登出缓存清理、认证状态同步和特殊错误处理。
8. 更新生成脚本、生成一致性检查、测试、架构文档和 Feature 公共入口规则。
9. 完成全项目静态检查、测试、生成一致性检查、生产构建和关键认证流程回归。

### 2.2 明确不做

- 不更换 TanStack Query，不迁移 Redux / Zustand，不改变现有状态管理选型。
- 不更换 Axios，不改成 Fetch，不改变 SPA 架构，不引入 SSR、BFF 或 Server Functions。
- 不改变后端 API 契约；发现契约问题时单独记录，不擅自扩大范围。
- 不把登录流程、CSRF 生命周期、业务缓存副作用和业务参数整理交给生成器。
- 不为追求“全部自动生成”而给文件流、下载流、HEAD 等操作生成不合适的普通 JSON Query Hook。
- 不保留长期双轨实现，不采用 Admin Users 先行、Sessions 随后、Auth 最后的分批迁移。

## 3. 当前项目审计基线

### 3.1 基础设施

| 项目           | 当前状态                         | 位置                                     |
| -------------- | -------------------------------- | ---------------------------------------- |
| Orval          | 8.53.0                           | `package.json` / lockfile                |
| TanStack Query | v5                               | `src/integrations/query/`                |
| Axios          | 已安装，统一实例                 | `src/integrations/api/axios-instance.ts` |
| Zod            | v4，独立生成                     | `orval.zod.config.ts`                    |
| OpenAPI        | 26 paths / 36 operations         | `openapi/backend.openapi.json`           |
| 主 Orval 配置  | `axios-functions` + `tags-split` | `orval.config.ts`                        |
| Zod Orval 配置 | `zod` + `single`                 | `orval.zod.config.ts`                    |
| 自定义 Mutator | 接入统一 Axios 实例              | `src/integrations/api/orval-mutator.ts`  |
| Axios 生成目录 | 请求函数与 Models                | `src/integrations/api/generated/`        |
| Zod 生成目录   | Zod Schemas                      | `src/integrations/api/generated-zod/`    |
| 生成命令       | Axios / Zod 两套生成             | `pnpm api:generate`                      |
| 生成检查       | 临时生成后逐文件比较             | `pnpm api:check`                         |

当前主配置采用 `client: 'axios-functions'`，因此生成产物没有 React Query Hooks。这是现有配置的选择，不是 Orval 不支持。

### 3.2 手写代码数量

审计时在非生成源码中统计到：

| 实现                | 数量 |
| ------------------- | ---: |
| `useQuery()`        |   12 |
| `useMutation()`     |   17 |
| `queryOptions()`    |    7 |
| `mutationOptions()` |    0 |

主要文件：

| 模块         | 文件                                                      | 当前职责                             |
| ------------ | --------------------------------------------------------- | ------------------------------------ |
| Auth         | `src/features/auth/api/auth-queries.ts`                   | 当前用户、CSRF 查询和认证语义        |
| Auth         | `src/features/auth/api/auth-mutations.ts`                 | 登录后缓存同步、登出清理             |
| Auth         | `src/features/auth/api/auth-api.ts`                       | API 业务适配、错误与认证处理         |
| Admin Users  | `src/features/admin/users/api/users-queries.ts`           | 列表/详情 Options、参数规范化、Keys  |
| Admin Users  | `src/features/admin/users/api/users-mutations.ts`         | CRUD、头像、密码、批量操作和缓存失效 |
| Sessions     | `src/features/account/sessions/api/sessions-queries.ts`   | 列表/摘要、排序分页、用户维度 Keys   |
| Sessions     | `src/features/account/sessions/api/sessions-mutations.ts` | 撤销、批量撤销、特殊错误             |
| Profile      | `src/features/account/profile/api/profile-api.ts`         | 响应 envelope 与业务返回值适配       |
| Profile      | `src/features/account/profile/api/profile-mutations.ts`   | 资料/头像更新后的缓存同步            |
| Health       | `src/integrations/api/health-query.ts`                    | 健康语义、错误分类和轮询             |
| Auth Keys    | `src/integrations/auth/auth-keys.ts`                      | 认证相关 Key                         |
| Account Keys | `src/integrations/account/account-keys.ts`                | 用户私有数据 Key                     |
| 私有缓存     | `src/integrations/auth/user-private-queries.ts`           | 登出时清理私有缓存                   |
| Auth Bridge  | `src/app/providers/auth-session-bridge.tsx`               | 认证状态与 Query 缓存事件桥接        |

还发现以下页面存在直接 `useQuery` 调用，必须逐一迁移或证明不属于 API Query：

- `src/features/account/profile/pages/profile-settings-page.tsx`
- `src/features/account/security/pages/account-security-page.tsx`
- `src/features/account/sessions/pages/account-sessions-page.tsx`
- `src/features/admin/users/pages/users-page.tsx`
- `src/routes/-console-page.tsx`
- `src/app/layouts/public-layout.tsx`

实施前必须再次全仓搜索，覆盖新增文件、非典型命名文件、直接 Axios / fetch 请求和 QueryClient 缓存操作。

### 3.3 必须更新的架构决定

`docs/architecture/api-integration-architecture.md` 当前规定 Query Key、参数归一化、Mutation 和缓存失效由 Feature 手写。这个决定与新目标冲突，必须更新。

新的规则应明确：

- Orval 负责通用 API / Query / Mutation / Keys / Options。
- Feature 负责 OpenAPI 无法表达的业务身份维度、参数整理、缓存副作用、认证流程和错误语义。

不能再规定 Query Key 全部由 Feature 手写，也不能把所有业务缓存策略交给 Orval。

## 4. Orval 技术验证与正式配置要求

### 4.1 已完成的临时验证

使用 Orval 8.53.0、项目 OpenAPI 快照和现有 `customInstance`，在临时目录生成 React Query 代码，没有覆盖仓库生成目录。

验证方向：

```ts
client: 'react-query',
httpClient: 'axios',
mode: 'tags-split',
override: {
  mutator: {
    path: './src/integrations/api/orval-mutator.ts',
    name: 'customInstance',
  },
  query: {
    version: 5,
    signal: true,
  },
}
```

临时生成代码使用现有 Axios Mutator，并通过 TypeScript 检查。这证明当前版本具备生成 TanStack Query v5 代码的能力，现有 Mutator 可以作为接入基础。

这只是技术可行性验证，不代表配置已经正式应用，也不代表所有业务语义已经验证。

### 4.2 正式配置必须满足

1. 主生成器使用 React Query client，并显式指定 Axios HTTP Client。
2. 显式指定 TanStack Query v5。
3. Query 函数接收并透传 `AbortSignal`。
4. 保留现有 `customInstance`；Cookie、CSRF、Base URL、拦截器和错误处理仍由 Axios 公共层管理。
5. 按 OpenAPI tags 分割生成文件。
6. 生成产物放在明确的 generated 目录，禁止手工修改。
7. 对生成 Query / Mutation 类型执行 TypeScript 检查。
8. 验证 `meta`、`enabled`、`select`、`retry` 和回调合并行为。
9. 根据实际生成结果决定是否启用 invalidate / setQueryData / getQueryData 辅助能力，不为增加生成数量而引入难以维护的层次。

### 4.3 错误类型适配

进一步审查 Orval 的 `ErrorType` 和 `BodyType` 类型出口。生成 Hook 的错误类型必须与运行时 AxiosError 保持一致，例如 AxiosError 包装 OpenAPI ErrorResponse，而不是把普通响应 DTO 误当成异常类型。

具体签名以 Orval 8.53.0 的类型定义和生成代码为准，在实施时编译验证，不照搬其他版本示例。

### 4.4 Storage GET / HEAD 特殊处理

| Method | Path                     | operationId         | 处理方式                                 |
| ------ | ------------------------ | ------------------- | ---------------------------------------- |
| GET    | `/storage/{storage_key}` | `getStorageObject`  | 保留请求函数；排除普通 JSON Query Hook   |
| HEAD   | `/storage/{storage_key}` | `headStorageObject` | 保留请求函数；排除 Query / Mutation Hook |

GET 文件对象可能返回二进制或流，不应默认按普通 JSON Query 缓存。HEAD 是资源元信息检查，也不应被默认转换成普通 Mutation。

正式实现必须验证 Orval 的 operation-level override 能准确排除这两个操作，同时保留请求函数和相关类型。不能通过手工编辑生成文件排除。

## 5. 目标目录和导入边界

建议的目标结构：

```text
src/integrations/api/
├── generated/                 # Orval：Axios 请求 + React Query + DTO
├── generated-zod/             # Orval：Zod schemas，独立生成
├── axios-instance.ts          # 唯一 Axios 实例
├── orval-mutator.ts           # Orval 自定义 Axios Mutator
├── schema-helpers.ts          # Zod helper
└── index.ts                   # API 契约/类型公共入口

src/features/
├── auth/api/                  # 认证业务包装
├── admin/users/api/           # 参数整理和缓存副作用
├── account/sessions/api/      # 用户隔离和会话业务流程
└── account/profile/api/       # 响应转换和缓存副作用
```

是否把 Query 生成文件与请求函数共置于 `generated/`，还是拆成 `generated/react-query/`，应根据 Orval 实际输出结构决定。必须只有一个正式生成入口。

导入规则：

- 页面和组件通过 Feature 的 `public.ts` 或 Feature 明确公开的 API 入口使用能力。
- Feature 内部通过受控 API 集成入口使用生成产物。
- 页面、组件不得深层导入 `src/integrations/api/generated/**`。
- 一个 Feature 不得深层导入另一个 Feature 的私有 API 文件。
- 生成代码不得反向依赖 Feature。
- `src/components`、`src/hooks` 等通用层不得依赖 Feature。
- 不允许在生成目录之外复制生成 Hook，制造第二套 Query Key。

## 6. 自动生成与业务保留边界

| 能力                     | 归属                            | 说明                                 |
| ------------------------ | ------------------------------- | ------------------------------------ |
| OpenAPI 请求函数         | Orval                           | 按契约生成                           |
| API 参数 / DTO 类型      | Orval                           | OpenAPI 是唯一契约来源               |
| Query Hook               | Orval                           | 普通服务端查询                       |
| Mutation Hook            | Orval                           | 普通 API 写操作                      |
| 基础 Query Key           | Orval                           | 根据操作和参数生成                   |
| Mutation Key             | Orval                           | 当前生成器稳定支持时使用             |
| Query Options            | Orval                           | 组件和 Router Loader 共用            |
| Mutation Options         | Orval                           | 不要求必须通过 React Hook 使用       |
| Axios Base URL / Cookie  | Integrations                    | 统一请求基础设施                     |
| CSRF 获取和携带          | Integrations + Auth             | 不散落到各 Feature                   |
| 当前用户语义             | Auth Feature                    | 401 / AUTH_REQUIRED 转换为未认证语义 |
| 登录成功状态同步         | Auth Feature                    | 更新当前用户、CSRF 和会话状态        |
| 登出流程                 | Auth Feature                    | 请求、并发保护和状态清理             |
| 私有缓存清理             | Integrations / Auth             | 统一清理受保护 Query                 |
| 参数规范化               | Feature                         | 页面输入转换成 API 参数              |
| 用户身份维度             | Feature / Query adapter         | 补足 API URL 未表达的身份维度        |
| 特殊错误语义             | Feature                         | USER_NOT_FOUND、SESSION_NOT_FOUND 等 |
| 缓存更新策略             | Feature                         | 资料、头像、用户状态更新后的缓存动作 |
| 批量业务流程             | Feature                         | 批量删除、批量撤销等                 |
| Health 轮询和健康判断    | Health integration              | 特殊业务语义                         |
| 文件上传/下载/二进制处理 | Media Feature / API integration | 专用文件处理                         |

保留业务包装不等于保留重复的底层 `useQuery` / `useMutation`。例如 Profile 可以导出 `useUpdateProfile()` 业务包装，内部组合生成的 Mutation Options / Hook，只增加成功后更新当前用户缓存的动作。

## 7. 全部 OpenAPI 操作迁移清单

以下是本次审计读取到的 36 个 operations。除特别标记的 Storage GET / HEAD 外，均纳入生成覆盖范围。每个 operationId 必须在生成检查中核对，不能遗漏或重复。

### 7.1 Health（1）

| Method | Path             | operationId | 计划                                                                 |
| ------ | ---------------- | ----------- | -------------------------------------------------------------------- |
| GET    | `/api/v1/health` | `getHealth` | 生成请求函数、基础 Query Key / Options；保留健康解析、错误分类和轮询 |

### 7.2 User / Auth / Account（12）

| Method | Path                                   | operationId                 | 计划                                      |
| ------ | -------------------------------------- | --------------------------- | ----------------------------------------- |
| POST   | `/api/v1/user/auth/register`           | `registerUser`              | 生成 Mutation                             |
| POST   | `/api/v1/user/auth/login`              | `loginUser`                 | 生成 Mutation；保留登录后的认证状态同步   |
| POST   | `/api/v1/admin/auth/login`             | `loginAdmin`                | 生成 Mutation；保留管理员登录处理         |
| POST   | `/api/v1/user/auth/logout`             | `logoutUser`                | 生成 Mutation；保留登出和缓存清理         |
| GET    | `/api/v1/user/me`                      | `getCurrentUser`            | 生成 Query；保留 401 / AUTH_REQUIRED 映射 |
| PATCH  | `/api/v1/user/me`                      | `updateCurrentUser`         | 生成 Mutation；保留当前用户缓存更新       |
| GET    | `/api/v1/user/auth/csrf`               | `getCsrfToken`              | 生成基础请求 / Query；保留 CSRF 生命周期  |
| POST   | `/api/v1/user/me/password`             | `changeCurrentUserPassword` | 生成 Mutation；保留表单业务校验           |
| POST   | `/api/v1/user/me/avatar`               | `uploadCurrentUserAvatar`   | 生成 Mutation；保留文件处理和缓存更新     |
| DELETE | `/api/v1/user/me/avatar`               | `deleteCurrentUserAvatar`   | 生成 Mutation；保留头像删除后的缓存更新   |
| GET    | `/api/v1/user/me/sessions`             | `listCurrentUserSessions`   | 生成 Query；补充当前用户身份维度          |
| DELETE | `/api/v1/user/me/sessions/{sessionId}` | `deleteCurrentUserSession`  | 生成 Mutation；保留撤销语义和缓存失效     |

### 7.3 Admin Users（12）

| Method | Path                                | operationId                 | 计划                                      |
| ------ | ----------------------------------- | --------------------------- | ----------------------------------------- |
| PATCH  | `/api/v1/admin/users/bulk/status`   | `bulkUpdateAdminUserStatus` | 生成 Mutation；保留批量状态流程           |
| POST   | `/api/v1/admin/users/bulk/delete`   | `bulkDeleteAdminUsers`      | 生成 Mutation；保留批量删除和列表缓存处理 |
| POST   | `/api/v1/admin/users`               | `createAdminUser`           | 生成 Mutation；保留列表处理               |
| GET    | `/api/v1/admin/users`               | `listAdminUsers`            | 生成 Query；保留搜索参数规范化和默认分页  |
| GET    | `/api/v1/admin/users/{id}`          | `getAdminUser`              | 生成 Query；保留 USER_NOT_FOUND 语义      |
| PATCH  | `/api/v1/admin/users/{id}`          | `updateAdminUserProfile`    | 生成 Mutation；保留详情/列表缓存更新      |
| DELETE | `/api/v1/admin/users/{id}`          | `deleteAdminUser`           | 生成 Mutation；保留列表和详情缓存失效     |
| POST   | `/api/v1/admin/users/{id}/avatar`   | `uploadAdminUserAvatar`     | 生成 Mutation；保留头像业务处理           |
| DELETE | `/api/v1/admin/users/{id}/avatar`   | `deleteAdminUserAvatar`     | 生成 Mutation；保留头像业务处理           |
| PATCH  | `/api/v1/admin/users/{id}/status`   | `updateAdminUserStatus`     | 生成 Mutation；保留状态缓存处理           |
| POST   | `/api/v1/admin/users/{id}/password` | `resetAdminUserPassword`    | 生成 Mutation；保留重置密码反馈           |
| GET    | `/api/v1/admin/users/{id}/sessions` | `listAdminUserSessions`     | 生成 Query；保留目标用户上下文            |

### 7.4 Settings（5）

| Method | Path                              | operationId                 | 计划                                |
| ------ | --------------------------------- | --------------------------- | ----------------------------------- |
| GET    | `/api/v1/settings/public`         | `getPublicSettings`         | 生成 Query                          |
| GET    | `/api/v1/settings/public/{group}` | `getPublicSettingsGroup`    | 生成 Query                          |
| GET    | `/api/v1/admin/settings`          | `getAdminSettings`          | 生成 Query；保留权限和缓存策略      |
| GET    | `/api/v1/admin/settings/{target}` | `getAdminSettingsTarget`    | 生成 Query；保留 target 语义        |
| PATCH  | `/api/v1/admin/settings/{target}` | `updateAdminSettingsTarget` | 生成 Mutation；保留设置更新缓存策略 |

### 7.5 Media / Storage（6）

| Method | Path                     | operationId         | 计划                                     |
| ------ | ------------------------ | ------------------- | ---------------------------------------- |
| POST   | `/api/v1/media`          | `uploadMedia`       | 生成 Mutation；保留上传进度和文件处理    |
| GET    | `/api/v1/media`          | `listMedia`         | 生成 Query；保留筛选、排序和分页参数整理 |
| GET    | `/api/v1/media/{id}`     | `getMedia`          | 生成 Query                               |
| DELETE | `/api/v1/media/{id}`     | `deleteMedia`       | 生成 Mutation；保留列表缓存失效          |
| GET    | `/storage/{storage_key}` | `getStorageObject`  | 保留请求函数；排除普通 JSON Query Hook   |
| HEAD   | `/storage/{storage_key}` | `headStorageObject` | 保留请求函数；排除 Query / Mutation Hook |

**数量核对：** 1 + 12 + 12 + 5 + 6 = 36，与当前 OpenAPI 快照总数一致。

## 8. 关键业务设计

### 8.1 登录成功后的认证状态

生成器只负责调用登录接口并提供 Mutation。Auth Feature 继续负责：

1. 调用生成的登录 Mutation。
2. 由浏览器和 Axios 请求配置管理 Session Cookie，不手动复制 Session Cookie。
3. 按当前认证架构同步 CSRF Token。
4. 更新当前用户 Query 缓存和认证状态。
5. 触发必要的路由状态刷新或导航。
6. 防止旧请求、旧 Session generation 或并发登录结果覆盖新认证状态。

登录副作用不能写进生成文件，否则重新生成时会被覆盖。

### 8.2 CSRF Token

- CSRF Token 获取仍使用 OpenAPI 对应接口。
- Token 保存、读取、更新和请求头注入属于公共认证 / Axios 基础设施。
- Axios 请求拦截器继续统一处理需要 CSRF 的写请求。
- 不允许每个 Feature 手动拼接 CSRF Header。
- 验证登录、登出、Token 刷新、并发请求和 CSRF 失败行为。
- 生成 Hook 只负责请求，不接管 Token 生命周期。

### 8.3 登出与私有缓存清理

退出登录必须保持以下语义：

1. 防止重复触发或并发登出产生状态竞争。
2. 发起后端 logout 请求；即使请求失败，也按现有安全策略完成本地认证态收敛。
3. 清除当前用户身份状态和 CSRF 相关缓存。
4. 清除所有受保护 Query，包括 Account、Sessions、Admin Users、Admin Settings 等，不只清除 `accountKeys`。
5. 取消或隔离旧身份下尚未完成的请求，避免旧请求回写新用户缓存。
6. 清理后导航到合适的公开页面。

建议统一识别受保护 Query，例如 Query `meta` 中的 `authScope` / `requiresAuth` 标记，或经过验证的统一 Query Key 根节点。选择不需要每个 Feature 手动登记、且不会误删公开 Query 的机制。

不能只根据 URL 是否包含 admin 判断私有缓存，必须依据真实认证要求和权限边界分类。

### 8.4 用户身份隔离

部分 API URL 不包含用户 ID，但缓存必须隔离身份，例如 `/api/v1/user/me/sessions`。

- Orval 生成基础 Query Key。
- 业务适配层为当前用户相关缓存增加稳定身份维度，或通过 Query meta + 身份 generation 实现等价隔离。
- 用户 A 登出、用户 B 登录后，不得复用 A 的私有 Query 数据。
- Router Loader、组件 Hook、预取和缓存失效必须使用同一套 Key 约定。
- 不同调用位置不能手动拼出不一致的 Query Key。

需要验证 Orval Query Key 工厂是否允许安全扩展或包装。若不能满足身份隔离，不手工修改生成文件，应在 Feature adapter 中提供唯一稳定入口。

### 8.5 特殊错误处理

| 错误 / 状态            | 业务行为                                               |
| ---------------------- | ------------------------------------------------------ |
| `AUTH_REQUIRED`        | 当前用户查询可映射为未认证；不能把所有网络错误当成登出 |
| `ROLE_FORBIDDEN`       | 展示权限不足或执行现有权限失效策略                     |
| `USER_NOT_FOUND`       | 按现有用户详情约定处理，不吞掉所有 404                 |
| `SESSION_NOT_FOUND`    | 按现有撤销会话幂等/容错规则处理                        |
| 429                    | 保留限流反馈，不自动无限重试                           |
| 网络错误 / 503         | 区分服务不可用和未认证，不清除登录态                   |
| AbortError / Cancelled | 取消请求不应显示成普通业务失败                         |

Axios 响应拦截器负责传递统一错误结构；Feature 根据错误码决定业务行为。不要在 Axios 全局层塞入某个 Feature 独有的提示或缓存动作。

### 8.6 参数规范化

以 Admin Users 列表为例：

- 页面输入可能包含空白关键词、未选择的筛选项或缺省分页值。
- Feature 将页面输入转换成稳定 API 参数。
- 生成的 Query Hook / Options 接收规范化后的 API 参数。
- Query Key 反映最终请求参数，避免相同请求参数生成不同 Key，或不同请求参数共用 Key。
- 参数转换不能复制进生成文件，也不能让每个页面各自实现一份。

### 8.7 缓存更新策略

- 列表、详情、当前用户等缓存更新规则由所属 Feature 负责。
- 优先利用生成 Query Key / Options 定位缓存，不再手写另一套基础 Key。
- 更新资料、头像、状态时，明确哪些缓存直接 setQueryData，哪些需要 invalidate。
- 批量操作统一处理列表缓存和选中项状态。
- Mutation 成功/失败副作用放在 Feature 包装或业务服务层，不写进生成文件。

## 9. 全项目一次性迁移步骤

以下是一次整体迁移的技术顺序，不是按 Feature 分批交付。最终验收必须在所有 Feature、所有页面调用点完成切换后统一进行；不允许中途把某个 Feature 作为长期新旧并行状态。

### 步骤 1：冻结基线并完成全仓调用清单

- 确认 `development` 工作区状态、HEAD 和 OpenAPI 快照。
- 全仓搜索 `useQuery`、`useMutation`、`queryOptions`、`mutationOptions`、Query Key、QueryClient 操作和所有生成 API 导入。
- 搜索 `fetch`、直接 Axios 请求、手写请求函数和未通过 Orval 的 API 调用。
- 搜索 `invalidateQueries`、`setQueryData`、`getQueryData`、`removeQueries`、`resetQueries`、`cancelQueries`。
- 将调用点映射到 36 个 OpenAPI operations，或明确标记为非 OpenAPI 业务查询。
- 核实每个 operationId 的生成/排除策略，确保没有漏项和重复项。

**交付：** 完整迁移清单、调用方清单、排除清单。

### 步骤 2：确定正式生成器配置与目录

- 主 Orval client 改为 React Query v5。
- 显式使用 Axios HTTP Client 和现有 custom mutator。
- 验证 AbortSignal 透传。
- 明确 tags-split 输出结构、生成文件命名和 index barrel。
- 配置 Storage GET / HEAD 不生成普通 Query / Mutation Hook。
- 检查错误类型、请求体、multipart、参数和响应类型。
- 决定生成代码是否仍与 Axios 请求函数共置于 `generated/`。

**交付：** 唯一正式 Orval 主配置，不保留临时实验配置。

### 步骤 3：建立生成代码与业务适配边界

- 设计 Feature 使用生成 Hooks / Options 的唯一导入方式。
- 设计基础 Query Key 的业务扩展机制。
- 设计受保护 Query 的标记与统一清理机制。
- 设计 Query Options 的 meta、retry、enabled、select 和回调合并规则。
- 确认 Router Loader 可使用 Query Options factory，而不依赖 React Hook。
- 明确生成目录禁止手改、页面禁止深层导入。

**交付：** 生成层与 Feature adapter 的稳定边界。

### 步骤 4：一次性迁移全部 Feature 和页面调用方

在同一迁移变更中完成以下模块，不拆成单独试点交付：

- Auth / 当前用户 / CSRF / 登录 / 登出。
- Admin Users 的列表、详情、创建、修改、删除、头像、密码、状态和批量操作。
- Account Sessions 列表、摘要、单条撤销和批量撤销。
- Account Profile 资料和头像操作。
- Health Query。
- Public / Admin Settings。
- Media 列表、详情、上传、删除；Storage 保留专用请求处理。
- 所有页面级 `useQuery`、Router Loader、预取与 QueryClient 直接操作。

每个调用点都必须：替换为生成 Hook / Options 或业务包装；保留必要参数转换、错误语义和缓存副作用；删除重复手写 Query Key / Options / Mutation Hook；更新 Feature `public.ts` 和调用方；不留下未使用旧实现或新旧两套导出。

**交付：** 全项目 API 查询和变更调用统一使用新生成体系。

### 步骤 5：统一认证缓存和身份隔离

- 统一标记所有需要认证的 Query。
- 覆盖 Account、Sessions、Admin Users、Admin Settings 等受保护数据。
- 完成登出、401、权限失效、用户切换和旧请求回写测试。
- 确认 Health / Public Settings 等公开 Query 不会被错误清理。

**交付：** 用户身份切换安全，私有缓存清理范围完整。

### 步骤 6：清理旧实现并更新文档

- 删除被生成代码替代的手写底层 Hooks、Keys、重复 Options 和请求函数。
- 保留有明确业务含义的 Feature wrapper。
- 更新 `docs/architecture/api-integration-architecture.md`。
- 更新 Orval 生成规范、Feature public entry 规则和相关测试说明。
- 检查仓库中不再有绕过生成体系的 API 调用。

**交付：** 单一生成体系、清晰业务边界、无重复实现。

### 步骤 7：全项目统一验收

全部迁移完成后运行：

```bash
pnpm api:generate
pnpm api:check
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm check:full
```

同时回归：

- 用户登录、刷新页面、当前用户加载。
- CSRF Token 获取和受保护写请求。
- 登出后私有缓存清理。
- A 用户登出后 B 用户登录，不复用 A 的私有缓存。
- 健康检查失败不误判为登出。
- 用户资料、头像更新后缓存同步。
- Admin Users 搜索、分页、详情、修改、删除、批量操作。
- Sessions 列表、撤销和批量撤销。
- Settings 读取和修改。
- Media 上传、列表、详情和删除。
- Storage GET / HEAD 专用处理未被 Query 生成器破坏。
- Query 取消、重试、错误提示和 Router Loader 预取。

**交付：** 全部 Feature 同时完成迁移并通过统一验收。

## 10. 文件级预期变更清单

### 10.1 预计修改

| 文件 / 目录                                         | 预计变更                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `orval.config.ts`                                   | 主生成器切换为 React Query + Axios，配置 v5、signal 和操作排除规则 |
| `src/integrations/api/orval-mutator.ts`             | 适配 React Query 生成代码所需参数、错误和响应类型                  |
| `src/integrations/api/generated/`                   | 重新生成请求、Query / Mutation、Keys、Options 和 Models            |
| `src/features/auth/api/*`                           | 使用生成产物，保留认证业务逻辑                                     |
| `src/features/admin/users/api/*`                    | 使用生成产物，保留参数规范化和缓存策略                             |
| `src/features/account/sessions/api/*`               | 使用生成产物，保留身份隔离和撤销逻辑                               |
| `src/features/account/profile/api/*`                | 使用生成产物，保留资料/头像缓存同步                                |
| `src/integrations/api/health-query.ts`              | 使用生成请求与基础 Key，保留健康状态语义                           |
| `src/integrations/auth/auth-keys.ts`                | 合并/删除被生成 Key 替代部分，保留认证域语义 Key                   |
| `src/integrations/account/account-keys.ts`          | 合并/删除被生成 Key 替代部分，保留私有缓存根/域 Key                |
| `src/integrations/auth/user-private-queries.ts`     | 扩展并统一受保护 Query 清理                                        |
| `src/app/providers/auth-session-bridge.tsx`         | 验证新 Query Key、身份切换和缓存事件兼容性                         |
| 页面级 Query 调用文件                               | 改用 Feature 公开入口或生成 Options 的受控包装                     |
| `scripts/check-api-generated.mjs`                   | 检查 React Query 产物、Zod 隔离和排除操作                          |
| `src/test/api-generation-isolation.test.ts`         | 扩展生成目录隔离与产物检查                                         |
| 新增/调整 API 生成测试                              | 验证 Query Key、Hook、Options、signal 和特殊操作排除               |
| `docs/architecture/api-integration-architecture.md` | 更新 API / Query 生成职责与业务边界                                |
| 相关 Feature 架构文档                               | 更新公共入口和禁止深层导入约定                                     |

### 10.2 预计删除或大幅精简

以下文件不预先承诺整文件删除。若文件只重复定义通用 Query / Mutation / Key，应删除；若还承载业务逻辑，则保留并精简为业务适配层。

- `src/features/auth/api/auth-queries.ts`
- `src/features/auth/api/auth-mutations.ts`
- `src/features/admin/users/api/users-queries.ts`
- `src/features/admin/users/api/users-mutations.ts`
- `src/features/account/sessions/api/sessions-queries.ts`
- `src/features/account/sessions/api/sessions-mutations.ts`
- `src/features/account/profile/api/profile-mutations.ts`
- `src/integrations/auth/auth-keys.ts` 中被生成 Key 完全取代的部分
- `src/integrations/account/account-keys.ts` 中被生成 Key 完全取代的部分

禁止为了减少文件数量而把认证、缓存和业务逻辑塞进一个大文件。清理目标是消除重复职责，不是盲目减少文件数。

## 11. 测试与质量门禁

### 11.1 生成产物检查

`pnpm api:check` 应确保：

- Axios / React Query 产物与 OpenAPI 快照一致。
- Models 与 Zod 两套产物不会互相覆盖。
- Storage GET / HEAD 只保留专用请求能力，不产生不合适的 Hook。
- 生成文件没有手工修改。
- 每个 operationId 的生成结果符合迁移清单。
- 所有生成文件可被 TypeScript 编译。

### 11.2 单元与集成测试

至少覆盖：

- 生成 Hook 使用统一 Axios Mutator。
- AbortSignal 传递到 Axios 请求配置。
- Query Key 对参数变化保持稳定区分。
- 当前用户相关 Query 的身份隔离。
- 登出清理所有受保护 Query，不清理公开 Query。
- 登录状态同步不会被旧请求覆盖。
- AUTH_REQUIRED、ROLE_FORBIDDEN、USER_NOT_FOUND、SESSION_NOT_FOUND 语义不变。
- Profile 更新后当前用户缓存正确更新。
- Admin Users / Sessions 列表和详情缓存失效范围正确。
- Health 503、网络失败和取消请求不会误触发登出。
- multipart 上传、文件响应和 Storage HEAD 行为正确。

### 11.3 质量门禁

最终必须通过：

```bash
pnpm api:generate
pnpm api:check
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm check:full
```

`pnpm check:full` 已包含 `pnpm check` 和生产构建，还需检查构建包体积变化。若构建警告变化，记录原因，不忽略新引入的异常增长。

## 12. 风险与应对

| 风险                               | 影响                                   | 应对                                              |
| ---------------------------------- | -------------------------------------- | ------------------------------------------------- |
| 默认生成不合适的文件流 / HEAD Hook | 文件处理行为错误                       | 对 Storage GET / HEAD 做 operation 级排除并测试   |
| 默认 HTTP Client 变成 Fetch        | 绕过统一 Axios、Cookie / CSRF / 拦截器 | 显式指定 `httpClient: 'axios'` 并使用现有 Mutator |
| 生成 Query Key 不含用户身份        | 用户切换后复用私有缓存                 | 身份隔离包装和登出清理测试                        |
| Hook 回调覆盖/合并规则不清楚       | 缓存副作用丢失                         | 验证生成代码行为，统一业务 wrapper                |
| Loader 与 Hook Options 不一致      | 预取和页面缓存分叉                     | 共用同一 Options factory 和 Key                   |
| 错误类型与 AxiosError 不一致       | TS 类型误导或错误处理失效              | Mutator ErrorType 与生成产物编译验证              |
| Auth / Health 被当作普通 API       | 认证状态和服务状态混淆                 | 保留专用业务适配层和回归测试                      |
| 生成产物手工修改                   | 下次生成覆盖修复                       | 生成目录禁止手改                                  |
| 漏迁移页面直接调用                 | 项目仍有两套 Query 实现                | 全仓搜索和架构测试作为验收条件                    |
| 生成代码进入首屏 bundle            | 首屏包体积增加                         | 构建后检查 chunk，保持 Feature 导入边界           |

## 13. 完成标准

只有同时满足以下条件，才算迁移完成：

1. 主 Orval 配置正式生成 TanStack Query v5 + Axios 产物。
2. 全部适用 operations 均被覆盖，排除项有明确理由和测试。
3. Auth、Admin Users、Sessions、Profile、Health、Settings、Media 全部切换完成。
4. 所有页面和 Router Loader 的 API Query 使用点均完成迁移。
5. 旧手写通用 Query / Mutation / Query Key / Options 已删除或精简为纯业务包装。
6. 不存在长期新旧两套 API / Query 体系。
7. Axios、Zod、CSRF、Cookie Session 认证机制保持原有设计。
8. 登录、退出、用户切换、私有缓存清理和特殊错误语义回归通过。
9. `pnpm api:check`、`pnpm check:full` 通过。
10. 架构文档、生成规则和 Feature 导入边界与实际代码一致。
11. 生成目录没有手工维护代码，重新运行生成不会覆盖业务逻辑。

## 14. 审阅时需要重点确认的设计决定

| 决策                    | 推荐方案                                         |
| ----------------------- | ------------------------------------------------ |
| 迁移方式                | 一次性全项目迁移，不按 Feature 分批              |
| Query / Mutation 生成器 | Orval React Query v5                             |
| HTTP Client             | 当前 Axios 实例，不引入 Fetch                    |
| Zod                     | 继续独立生成                                     |
| Query Key               | Orval 生成基础 Key，业务适配补充身份等维度       |
| 业务逻辑                | 保留在 Integrations / Feature，不写入生成文件    |
| 受保护缓存清理          | 统一 Query 标记或 Key 根节点，覆盖全部受保护模块 |
| Storage GET / HEAD      | 保留请求函数，排除普通 Query / Mutation Hook     |
| 旧实现                  | 删除重复通用实现，只保留业务包装                 |
| 验收                    | 全部 Feature 同时完成后统一验收                  |

---

## 附录 A：审计时执行的检查

本次只读审计执行或核对了：

- Git 分支、HEAD、工作区状态。
- OpenAPI 快照全部 36 个 operations。
- 当前 Orval 主配置、Zod 配置、Axios Mutator、生成目录和生成检查脚本。
- Auth、Admin Users、Account Sessions、Account Profile、Health、QueryClient、Auth Session Bridge 和私有缓存清理实现。
- 全仓 useQuery、useMutation、queryOptions、Query Key 和 QueryClient 缓存操作调用点。
- Orval React Query + Axios 的临时生成与 TypeScript 检查。
- 项目 lint、typecheck、test、api:check 和 build。

审计时单项命令结果：`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm api:check`、`pnpm build` 均通过。此前 `pnpm check` 被当时未跟踪的计划文档 Prettier 格式检查提前阻断；本次重写后应重新运行 `pnpm format:check` 和 `pnpm check:full` 验证文档格式与项目状态。

## 附录 B：执行约束

- 当前文件是计划，不是执行授权。
- 未经用户明确批准，不修改业务代码、配置、依赖、生成产物或架构文档。
- 用户批准后，仍按全项目一次性迁移目标执行；允许按技术依赖安排操作顺序，但不允许把单个 Feature 作为独立交付并长期保留新旧并行。
- 若实施中发现计划与实际代码不符，先更新计划并说明差异，再继续，不擅自扩大范围。
