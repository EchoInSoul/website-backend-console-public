# Console 管理员用户管理真实业务接入实施计划

> 版本：v1.3
> 状态：已批准并实施（2026-12-15）；实施记录见 [admin-users-real-logic-integration-implementation-record.md](../reports/admin-users-real-logic-integration-implementation-record.md)
> 项目：E:\full-stack\console + E:\full-stack\backend
> 页面路由：/users
> Feature：src/features/admin/users/
> 日期：2026-12-15
> 本文性质：实施计划；阶段、范围和已确认决策以本版为准
>
> v1.3 修订：冻结创建用户 role/status 可选、首版不开放角色变更、仅普通用户目标可写、不对管理员目标提供写操作、移除最后管理员保护及相关 Backend 条件性变更；用户详情确定使用现有 Sheet 侧边抽屉；保留 v1.2 的邮箱比较口径、DialogFrame 复用与 pageSize 约束。

## 1. 背景与目标

Console 的 /users 路由和侧边栏入口已经存在，但当前路由仍为占位页面，尚未接入真实用户管理数据。Backend 的 Users 模块已经提供管理员用户列表、创建、详情、资料更新、状态更新、角色更新、密码重置和会话管理接口；Console 也已经生成对应 Orval 客户端。

本计划的目标是在不重建用户体系、不绕过 Backend 业务逻辑、不破坏现有 Console 架构的前提下，将 /users 建设为可实际使用的管理员用户管理页面。

完成后，具备管理员权限的操作者可以：

1. 查看真实用户列表及用户基本资料。
2. 按关键词和账号状态筛选，并使用服务端分页。
3. 通过 Sheet 侧边抽屉查看单个用户的详细资料。
4. 创建用户，并选择 role 和初始 status。
5. 修改普通用户允许编辑的资料，包括邮箱和昵称。
6. 重置普通用户密码。
7. 修改普通用户状态：active、banned、disabled。
8. 只读查看用户角色；首版不提供角色变更或针对管理员目标的写操作。
9. 看到每项操作真实的加载、成功、失败和确认反馈。

所有写操作均调用 Backend API，由 Backend 负责最终身份授权、输入校验、事务、密码哈希、Session 清理和数据持久化。

## 2. 当前代码基线（已只读核对）

### 2.1 仓库状态

- Console：E:\full-stack\console；分支、ahead/behind 和工作区状态以阶段 0 重新执行 `git status --short --branch` 的结果为准，不沿用本计划 v1.0 编写时的 ahead 数量。
- Backend：E:\full-stack\backend；阶段 0 必须重新记录 Git 状态，并原样保留当时已有的未提交/未跟踪工作。已知至少包括 `docs/media-v2.0-streaming-upload-implementation-plan.md` 和 `docs/media-v2.1-streaming-upload-implementation-plan.md`；不得覆盖、移动或删除。
- 本次计划编写不得覆盖、移动或删除上述已有工作。

### 2.2 Backend 用户管理实现

主要代码位于 Backend 的 src/features/users/：

- http/authRoutes.ts：管理员用户路由注册。
- handler/adminUserHandlers.ts：HTTP Handler、请求 Schema 与响应映射。
- service/adminUserService.ts：管理员用户业务逻辑。
- service/adminTargetPolicy.ts：禁止管理员通过管理员接口操作自己。
- repository 与数据库 Users / Sessions 实现：数据读取、更新和事务。
- schemas/adminHttpSchemas.ts、schemas/authHttpSchemas.ts：输入和 OpenAPI Schema。
- errors/userErrors.ts：稳定业务错误码。

### 2.3 Console 当前基础设施

- 路由占位：src/routes/_authenticated/users/index.tsx。
- 侧边栏入口：src/app/layouts/console-sidebar/console-sidebar-data.ts。
- Orval 生成客户端：src/integrations/api/generated/admin/admin.ts。
- 生成 DTO：src/integrations/api/generated/model/。
- API 传输：现有 Axios 实例、自定义 Orval mutator、CSRF 拦截器和错误归一化。
- 数据层：TanStack Query。
- UI：现有 DataTable、DataTablePagination、DataTableColumnHeader、DataTableRowActions、TableToolbar、Form、Field、Input、Select、Dialog、Sheet、ConfirmDialog 和 Sonner。
- 国际化：src/integrations/i18n/locales/zh-CN.json、en.json。

已运行 Console 的 pnpm api:check，结果为 Orval 客户端与当前 OpenAPI 快照一致（80 个生成文件）。该检查只证明快照与生成产物一致，不代表自动证明快照与 Backend 源码在未来始终同步。

## 3. 本次范围与明确不做

### 3.1 本次包含

- /users 页面从占位页替换为真实用户管理页面。
- 用户列表、关键词搜索、状态筛选、服务端分页。
- 用户详情通过 Sheet 侧边抽屉展示。
- 创建用户表单：email、nickname、password、role、初始 status；role 与 status 均可选择。
- 普通用户资料编辑表单：昵称、邮箱。
- 普通用户密码重置表单。
- 普通用户状态操作：正常、封禁、停用及恢复。
- 角色仅只读展示；首版不提供角色变更入口、Mutation 或对应 API 调用。
- 管理员目标（包括当前登录管理员自己）仅支持查看详情，不提供资料编辑、密码重置、状态变更或角色变更入口。
- Query Key、AbortSignal、缓存失效和用户操作并发保护。
- 错误码映射、加载/空/错误状态、成功失败反馈。
- 中英文翻译、组件与 Feature 测试、项目质量门禁。
- 必要的计划和架构文档同步。

### 3.2 本次明确不做

- 不重新实现 Backend 用户认证、密码哈希、权限判断或 Session 管理。
- 不直接访问 PostgreSQL，不在 Console 复制 Repository 或 Service 逻辑。
- 不修改 Session Cookie、CSRF、Axios 拦截器、全局 AuthSessionBridge 或路由认证体系。
- 不修改 Backend 业务代码、API 契约、数据库 Schema、错误码或 Repository；首版无 Backend 变更。
- 不实现最后管理员保护，也不在首版新增相关字段、错误码、并发锁或 Repository 契约。
- 不手工修改 Orval 生成文件。
- 不新增请求库、表格库、表单库、状态管理库或其他依赖。
- 不开放角色变更：不调用 `PATCH /admin/users/{id}/role`，不创建角色变更表单、菜单或 Mutation。
- 不对管理员目标执行任何写操作：资料编辑、密码重置、状态操作和角色变更均不面向管理员目标开放。该限制是 Console 首版 UI 范围约束，不改变 Backend 当前授权实现。
- 不实现用户物理删除 UI。Backend 虽有 DELETE /admin/users/{id}，但它是不可恢复的物理删除；首版不将其放入普通行操作菜单。
- 不实现头像上传或 Media 选择流程。列表和详情可以显示 Backend 已返回的头像；本轮资料编辑先只包含昵称和邮箱。
- 不实现用户会话管理页面或全站会话管理页面；现有用户会话 API 暂不纳入首版 UI。
- 不实现独立用户详情路由或详情页；详情统一使用现有 Sheet 侧边抽屉。
- 不实现服务端不支持的角色筛选、任意排序或仅针对当前页的伪搜索。
- 不实现批量封禁、批量停用、批量改角色或批量重置密码。
- 不将前端隐藏按钮当作安全授权；Backend 仍是身份授权和业务校验的最终执行者。对管理员目标的写操作限制仅表示首版 Console 不提供这些入口。
- 未经用户批准，不修改业务代码、API 契约、数据库或依赖。

## 4. 已有 API 与前端功能映射

以下为当前已核对的 API operation。路径均以 /api/v1 为前缀。

| 功能             | 方法与路径                                    | Orval 函数              | 首版用途                              |
| ---------------- | --------------------------------------------- | ----------------------- | ------------------------------------- |
| 用户列表         | GET /admin/users                              | listAdminUsers          | 必须接入                              |
| 创建用户         | POST /admin/users                             | createAdminUser         | 必须接入（role 与初始 status 可选择） |
| 用户详情         | GET /admin/users/{id}                         | getAdminUser            | 必须接入（Sheet 侧边抽屉）            |
| 修改资料         | PATCH /admin/users/{id}                       | updateAdminUserProfile  | 必须接入（仅普通用户目标）            |
| 修改状态         | PATCH /admin/users/{id}/status                | updateAdminUserStatus   | 必须接入（仅普通用户目标）            |
| 修改角色         | PATCH /admin/users/{id}/role                  | updateAdminUserRole     | 首版不接入（不开放角色变更）          |
| 重置密码         | POST /admin/users/{id}/password               | resetAdminUserPassword  | 必须接入（仅普通用户目标）            |
| 删除用户         | DELETE /admin/users/{id}                      | deleteAdminUser         | 首版不提供 UI                         |
| 用户会话列表     | GET /admin/users/{id}/sessions                | listAdminUserSessions   | 首版不接入                            |
| 撤销用户全部会话 | DELETE /admin/users/{id}/sessions             | deleteAdminUserSessions | 首版不接入                            |
| 撤销指定用户会话 | DELETE /admin/users/{id}/sessions/{sessionId} | deleteAdminUserSession  | 首版不接入                            |
| 全站会话列表     | GET /admin/sessions                           | listAdminSessions       | 首版不接入                            |

### 4.1 用户列表查询能力

Backend 当前支持：

- search：按 username、email、nickname 搜索，最多 100 个字符。
- status：按 USER_STATUSES 筛选。
- page：从 1 开始。
- pageSize：默认 20，最大 100。
- 最大 offset：10,000；超过范围会返回 PAGINATION_OUT_OF_RANGE。
- 响应包含 items、total、page、pageSize、totalPages。

Backend 当前没有 role 查询参数，也没有列表排序参数。因此：

- UI 可以提供关键词搜索和状态筛选。
- UI 可以提供服务端分页。
- 表格可以展示 role，但不能宣称角色筛选已经由后端支持。
- 不得仅在当前页做本地搜索，再把结果伪装成全量搜索。
- 不得提供看似服务端排序、实际只排序当前页的表头交互。
- 若未来确实需要 role 筛选或排序，应另行修改 Backend 查询 Schema、Repository、OpenAPI 和 Orval 生成链路。

### 4.2 生成函数签名

以当前生成文件为准：

- listAdminUsers(params?, options?)。
- createAdminUser(body, options?)。
- getAdminUser(id, options?)。
- updateAdminUserProfile(id, body, options?)。
- updateAdminUserStatus(id, body, options?)。
- resetAdminUserPassword(id, body, options?)。

生成客户端中也存在 updateAdminUserRole 与 deleteAdminUser，但首版不得调用。Query 必须把 TanStack Query 提供的 AbortSignal 传入生成函数的 options；不得另建 Axios 实例或绕过自定义 mutator。实施阶段再次核对参数和返回 envelope，不凭本文示例猜测类型。

## 5. 页面与交互方案

### 5.1 页面整体

/users 页面沿用现有 Console 页面 Header 和内容容器规范，不重新设计 Console Shell。

页面建议由以下部分组成：

1. 页面标题与简短说明。
2. 用户列表工具栏：关键词搜索、状态筛选、创建用户按钮。
3. 用户数据表格。
4. 服务端分页。
5. 创建、编辑、密码重置和状态确认交互。
6. 详情使用现有 Sheet 组件从侧边打开，不新增独立详情路由或详情页。

### 5.2 用户列表列

建议首版列：

- 用户：头像、昵称、username。
- 邮箱。
- 角色。
- 状态。
- 创建时间。
- 更新时间（若空间允许，可通过列显隐提供）。
- 行操作。

字段来自 Backend User DTO，不在前端拼造用户属性。时间戳单位按生成 DTO 与后端契约处理，使用项目统一 Locale 格式化方式。

行操作根据目标用户角色展示：

- 查看详情：所有目标用户均可用，打开 Sheet 侧边抽屉。
- 编辑资料：仅 `role === 'user'` 的普通用户目标展示。
- 重置密码：仅普通用户目标展示。
- 修改状态：仅普通用户目标展示。
- 不提供修改角色入口；角色仅在列表、详情中只读展示。

管理员目标（包括当前登录管理员自己）只提供查看详情，不展示任何写操作入口。前端按目标角色控制入口，Backend 校验仍是最终依据；不得把前端隐藏当作安全授权。

### 5.3 URL 状态

建议由 TanStack Router Search Params 管理可分享、可恢复的列表状态：

- page：默认 1，正整数。
- search：可选，trim 后最长 100 个字符。
- status：可选，仅允许 Backend 的 USER_STATUSES。
- pageSize：首版固定使用 Backend 默认 20，不开放任意 pageSize 控件；不在 URL 中接受用户指定的 pageSize（或由 validateSearch 强制回退为 20），Feature 请求固定传 20。

Route 层负责 validateSearch、非法参数回退和 useNavigate；Feature 通过明确 props 接收查询条件，不反向依赖具体 Route 文件。

搜索输入应采用受控输入和合理 debounce；输入变化将 page 重置为 1。状态筛选变化同样将 page 重置为 1。刷新、前进和后退应恢复 URL 对应的筛选和页码。

越界处理：

- PAGINATION_OUT_OF_RANGE：按稳定错误码处理，回退到 page=1 并重试一次；避免无限重试。
- 若列表响应出现 total>0 但当前页 items 为空，先按 totalPages 校正页码；total=0 时展示真实空状态，不触发导航。
- page 和 pageSize 必须同时满足 Backend MAX_OFFSET 约束；不允许无限增长页码。

### 5.4 创建用户表单

字段：

- email：必填。
- nickname：必填。
- password：必填。
- role：必填，可选择 `user` / `admin`，默认 `user`。
- status：必填，可选择 `active` / `banned` / `disabled`，默认 `active`。

role 与初始 status 均已确认在首版开放选择，直接使用 Backend 创建接口支持的枚举值，不在前端扩展或拼造。成功后：

- 关闭表单。
- 显示成功反馈。
- 失效用户列表 Query。
- 若当前筛选条件不包含新用户，不强制跳转筛选条件；由用户主动清除筛选或搜索查找。
- 不将新建用户密码写入缓存、日志或 Toast。

### 5.5 编辑用户资料表单

首版字段：

- nickname。
- email。

表单打开时使用详情或列表中的最新数据作为初始值；提交时只发送实际允许修改的字段，避免把未修改字段和未知字段一并提交。

Backend 的资料更新接口只允许目标为普通用户，且不能通过管理员接口操作操作者自己。首版仅对普通用户展示资料编辑入口；管理员目标（包括当前登录管理员自己）不提供资料编辑入口，只读展示详情；不能在失败后伪装为保存成功。

邮箱发生实际变化时，Backend 会在同一事务中删除该用户的全部 Session。前端判断“实际变化”必须使用与 Backend 一致的口径：先 trim，再将完整邮箱转为小写后与初始值比较（Backend 使用 `email.toLowerCase()` 比较），避免仅本地部分大小写变化时误报 Session 被清空；只有确认变化时才显示“目标用户需要重新登录”的提示，并在成功后刷新详情和列表。

### 5.6 密码重置表单

字段：

- newPassword。
- confirmPassword（仅前端确认字段，不发送给 Backend）。

提交前必须校验两次输入一致。请求只发送 newPassword。

密码重置入口仅对普通用户目标展示，管理员目标不提供该写操作。密码不得出现在 URL、Query Key、日志、错误详情、Toast 或持久化缓存中。成功后清空表单并关闭弹窗。Backend 会删除目标用户全部 Session，界面必须明确告知目标用户需要重新登录。

### 5.7 状态操作（仅普通用户目标）

状态仅使用 Backend 定义的 active、banned、disabled，不在前端扩展新状态。状态操作入口仅对普通用户目标展示；管理员目标（包括当前登录管理员自己）只提供详情查看，不提供状态操作。

对会撤销用户全部 Session 的状态变化，使用 ConfirmDialog 明确说明后果。重复设置为相同状态时 Backend 当前实现为幂等行为，前端仍应避免无意义的重复请求。状态变更成功后刷新列表和详情。

首版不开放角色变更：不提供角色变更表单或入口，不创建角色变更 Mutation，不调用 `PATCH /admin/users/{id}/role`。角色仅在列表和详情中只读展示。

## 6. Feature 结构与依赖边界

建议新增独立业务 Feature：

src/features/admin/users/

按实际复杂度增量建立目录，建议：

- api/users-queries.ts：列表和详情 Query Options、Query Key。
- api/users-mutations.ts：创建、普通用户资料更新、普通用户状态、普通用户密码重置 Mutation。
- components/users-table.tsx：用户表格与行操作。
- components/user-detail-sheet.tsx：基于现有 Sheet 组件的详情侧边抽屉。
- components/user-create-dialog.tsx：创建表单（DialogFrame）。
- components/user-edit-dialog.tsx：资料编辑表单（DialogFrame）。
- components/user-password-dialog.tsx：密码重置表单（DialogFrame）。
- pages/users-page.tsx：页面组合。
- schemas/user-schemas.ts：Zod 表单 Schema。
- lib/user-errors.ts：用户管理稳定错误码到业务反馈的映射。
- index.ts：Feature 根公共入口，仅导出 Route / 其他消费者实际需要的稳定公开能力。

以上是逻辑建议，不要求机械创建空目录或每个文件。Feature 公共入口必须遵循当前项目规范，使用 `src/features/admin/users/index.ts`，不得改用 `public.ts`。

依赖要求：

- Route 只通过 Feature 根 `index.ts` 访问页面入口；该约定与 `docs/standards/module-boundaries.md`、`eslint.architecture.js` 和现有 Feature 一致。
- Feature 可依赖 `components/ui`、`components/shared`、`integrations/api`、`integrations/query`，以及 Architecture Guard 明确允许的其他公共模块。
- 普通文案使用 `react-i18next` 的 `useTranslation`；需要读取或切换 Locale 时，只能通过 `#/integrations/i18n/use-locale`，不得从 Feature 导入 `integrations/i18n` 的其他内部文件。
- 不从其他 Feature 深层导入内部 Hook、Query Key 或组件。
- 不将用户管理业务逻辑放入 components/ui、components/shared、全局 hooks 或 lib。
- 不复制 Orval DTO；确有 UI View Model 时使用明确映射函数。
- 不把业务 Query Options 放入 integrations/query。

## 7. 安全边界与已确认业务决策

### 7.1 已有后端安全规则

- 所有管理员接口需要有效 Session 和管理员权限。
- 写接口由现有 CSRF Header / Axios 拦截器处理。
- Backend 通过稳定错误码拒绝无权限或非法目标。
- 管理员不能通过这些管理员目标接口操作自己（SELF_TARGET_FORBIDDEN）。
- 资料编辑接口只允许目标角色为普通 user（USER_TARGET_FORBIDDEN）。
- 状态、角色和密码管理接口当前只明确禁止 self-target；Backend 当前允许目标为其他管理员。Console 首版仅对普通用户目标开放写操作，不修改 Backend 该授权实现；该 UI 限制不是 Backend 安全保证。
- 密码仅由 Backend 哈希；Console 只传输新密码，不读取或存储密码哈希。

### 7.2 已确认业务决策

2026-12-15 已确认的首版范围：

1. **创建用户**：role 和初始 status 均可选择。role 仅 `user` / `admin`，默认 `user`；status 仅 `active` / `banned` / `disabled`，默认 `active`。
2. **角色与目标写操作**：首版不开放角色变更；只允许对普通用户目标进行状态操作，且不操作管理员目标。资料编辑、密码重置和状态操作均仅对 `role === 'user'` 的目标展示；管理员目标（包括当前登录管理员自己）只读查看详情。角色只在列表和详情中展示，不提供角色变更入口、Mutation 或 API 调用。
3. **最后管理员保护**：首版不考虑管理员保护，不新增相关字段、错误码、并发锁或 Repository 契约，也不修改 Backend；这是明确接受的首版范围。未来若开放管理员目标写操作或其他敏感入口，再单独评估是否需要在 Backend 实现保护。
4. **用户详情**：采用 Sheet 侧边抽屉，复用现有 `src/components/ui/sheet.tsx`，不新增独立详情路由或详情页。
5. **删除用户**：首版不提供删除入口。
6. **头像**：首版不提供头像上传或更换，仅展示 Backend 已返回的现有头像。

首版对管理员目标的写操作限制属于 Console 页面范围约束，不改变 Backend 既有接口行为；实施时不得顺带修改 Backend 授权、错误码或数据库逻辑。

### 7.3 删除用户

Backend 删除为物理删除、不可恢复，并清理头像引用和 Session。首版不提供删除入口，也不修改 Backend 删除接口。未来若要开放，必须单独审核关联数据、审计记录、确认文案和恢复策略，不得顺带加入本次实现。

## 8. 表单校验与字段约束

前端 Schema 必须与 Backend 当前写入 Schema 一致；实施阶段再次核对实际常量与测试，不得凭 UI 偏好放宽。

当前已核对的约束：

- email：有效邮箱格式，最多 254 个字符。
- nickname：2–20 个字符。
- password：最少 8 个字符，最多 24 个 UTF-8 字节；不允许空白；只允许 Backend 当前定义的 ASCII 字母、数字和指定特殊字符。前端与 auth Feature 必须复用同一共享规则，不得复制常量。
- role：仅在创建表单开放，使用生成类型 `CreateAdminUserBodyRole`（`user` / `admin`），默认 `user`。首版不开放角色变更，不调用 `updateAdminUserRole`；生成的 `UpdateAdminUserRoleBody.role` 为 `string` 与首版无关，不做相应契约变更。
- status：创建表单使用 `CreateAdminUserBodyStatus`，状态更新使用 `UpdateAdminUserStatusBodyStatus`，仅允许 `active` / `banned` / `disabled`。
- avatarMediaId：虽然资料接口支持 UUID 或 null，但首版不开放头像编辑。

特别说明：密码最大值是 24 UTF-8 字节，不等同于任意 Unicode 字符的 24 个字符。前端必须按与 Backend 一致的字节语义校验；不能仅使用 JavaScript string.length 代替 UTF-8 字节长度。中文密码当前不符合 Backend 写入规则。

当前密码规则位于 `src/features/auth/schemas/password-rules.ts`，新用户管理 Feature 不得深层导入该文件，也不得从 auth Feature 公共入口暴露 auth 内部实现。实施时应将 `PASSWORD_MAX_BYTES`、`PASSWORD_CHARACTER_PATTERN` 及必要的共享校验逻辑提取到 `src/lib/validation/password.ts`（或经阶段 0 确认的同等 `lib/validation` 共享模块），由 auth 与 admin/users 两个 Feature 共同依赖。同步迁移 auth 现有 Schema 引用，并更新/补充共享规则测试及 auth schema 测试，确保规则只有一个事实来源。

确认密码只用于前端一致性校验，不得发送到 API。

## 9. Query、Mutation 与缓存策略

### 9.1 Query Key

由 Users Feature 自己维护 usersKeys，至少区分：

- all。
- lists。
- list(params)。
- details。
- detail(userId)。

Query Key 必须包含规范化后的 search、status、page、pageSize 等实际请求参数，避免不同筛选结果复用缓存。

### 9.2 请求取消

列表和详情 Query 接收 TanStack Query 的 AbortSignal，并传递给 Orval 生成函数的 options。取消请求不应显示为普通错误。

### 9.3 Mutation 成功后的缓存更新

- 创建用户：失效列表 Query；请求体包含所选 role 和初始 status。
- 修改资料（仅普通用户目标）：失效目标详情和列表 Query。
- 修改状态（仅普通用户目标）：失效目标详情和列表 Query。
- 重置密码（仅普通用户目标）：失效目标详情和列表 Query；密码本身不进入缓存。
- 不实现角色变更 Mutation，不调用角色更新接口。
- 若未来接入用户会话列表：邮箱、密码、状态变化成功后还需失效对应用户会话 Query。

首版不应为了立即更新一行数据而复杂地手工拼接所有分页缓存；优先采用精准失效与重新请求。若使用 setQueryData，必须保证响应 DTO 完整、分页总数和筛选归属正确。

### 9.4 并发与重复提交

- Mutation pending 时禁用相关提交控件。
- 对创建、状态、密码重置等敏感操作，在触发 Mutation 前使用同步 ref 锁或等效同步守卫，防止 React 状态刷新前快速重复点击。
- 不允许同一目标的状态/密码操作无控制并发。
- 资料编辑若遇到并发更新或冲突，按 Backend 错误语义提示用户刷新后重试；不覆盖服务端最新数据。

## 10. 错误处理与用户反馈

使用现有 normalizeApiError() 和统一 ApiError，不新建第二套 HTTP 错误解析。

至少明确处理：

| 错误码 / 状态              | 页面行为                                                                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| AUTH_REQUIRED              | 交由现有认证流程处理；Feature 不重复弹 Session 过期 Toast                                                                                             |
| CSRF_TOKEN_INVALID         | 交由现有 CSRF 拦截器刷新并重试；最终失败由调用方显示反馈                                                                                              |
| ROLE_FORBIDDEN             | 由现有全局 Axios / AuthSessionBridge 统一处理角色拒绝事件、缓存清理、Session generation、导航和一次性拒绝提示；Users Feature 不重复 Toast、不重复导航 |
| SELF_TARGET_FORBIDDEN      | 提示不能对当前管理员账号执行该操作                                                                                                                    |
| USER_TARGET_FORBIDDEN      | 提示该操作仅适用于普通用户                                                                                                                            |
| USER_NOT_FOUND             | 提示用户记录已不存在，并刷新列表                                                                                                                      |
| EMAIL_TAKEN                | 映射到邮箱字段错误，保留用户已填写的其他字段                                                                                                          |
| VALIDATION_ERROR           | 优先映射可识别字段错误；无法映射时显示表单级错误                                                                                                      |
| PAGINATION_OUT_OF_RANGE    | 校正页码并有限重试                                                                                                                                    |
| RATE_LIMITED               | 显示请求过于频繁的反馈                                                                                                                                |
| DATABASE_UNAVAILABLE / 503 | 显示服务暂不可用，提供重试                                                                                                                            |
| 网络错误 / 未知错误        | 显示可理解的失败反馈，不展示服务端内部细节                                                                                                            |

错误反馈层级遵循现有规范：

- 字段错误显示在对应字段附近。
- 单项操作失败显示局部反馈或 Toast。
- 列表首次加载失败显示页面错误状态和重试入口。
- 空列表只在真实 total=0 时显示。
- 同一个错误不得同时由拦截器、Feature 和 Dialog 重复提示。`AUTH_REQUIRED` 同样由现有认证流程统一处理；Users Feature 不重复显示 Session 过期 Toast 或自行导航。`ROLE_FORBIDDEN` 的导航与拒绝提示由全局 AuthSessionBridge 独占处理，Feature 只允许结束本地 pending 状态，不得再弹“权限不足”Toast。

ConfirmDialog 会捕获 onConfirm rejection；调用方必须自行 catch、归一化并显示错误。Mutation 失败时不得静默吞错。

## 11. 国际化、可访问性与视觉约束

- 所有用户可见文案必须同时进入 zh-CN.json 和 en.json。
- 不在业务组件中写死唯一语言文案。
- 表单字段必须正确关联 Label、Description、Error 的 id / aria-describedby / aria-invalid。
- 所有纯图标按钮必须提供可访问名称。
- Dialog 打开、关闭、提交中、失败和焦点返回行为沿用现有 Dialog 规范。
- 用户详情使用现有 Sheet 组件（`src/components/ui/sheet.tsx`）从侧边展示，正确关联 SheetTitle / SheetDescription，保留键盘关闭、焦点管理与可访问名称；不新增 Sheet 基础组件，不修改通用组件来塞入用户领域逻辑。
- 使用现有 DataTable、TableToolbar、Form、Field、Input、Select、ConfirmDialog；创建、编辑、密码重置表单弹窗统一复用现有 `DialogFrame`，不新增 Dialog 基础组件，也不修改通用组件来塞入用户领域逻辑。
- 不新增彩色 Badge 作为装饰；状态展示遵循项目既有视觉约定，颜色必须表达真实状态语义。
- 页面需覆盖桌面和窄屏布局；窄屏下允许表格横向滚动或按现有模式调整，不得丢失关键操作入口。

## 12. 测试矩阵

### 12.1 Query 与 API 适配

- 列表参数 search、status、page 正确传入 Orval；pageSize 固定传 20，不读取 URL 中用户提供的其他值。
- Query Key 对不同参数隔离；规范化后的相同参数复用缓存。
- AbortSignal 正确传递到生成函数。
- 详情 Query Key 包含 userId。
- 未提供合法 userId 时详情 Query 不发请求。
- API envelope 按生成类型正确解包。
- PAGINATION_OUT_OF_RANGE 只进行有限回退，不发生无限请求。

### 12.2 Mutation

- 创建成功后列表缓存失效；请求包含所选 role 和初始 status。
- EMAIL_TAKEN 映射到邮箱字段。
- 资料更新只发送允许字段；空 Patch 不发送；仅对普通用户目标发起。
- 邮箱变化成功后显示 Session 全部撤销提示。
- 状态变更成功后列表与详情刷新；仅对普通用户目标发起。
- 密码重置仅发送 newPassword，confirmPassword 不进入请求；仅对普通用户目标发起。
- 不实现角色变更 Mutation；不调用 updateAdminUserRole 或 deleteAdminUser。
- Mutation 失败不吞错；AUTH_REQUIRED 不重复 Toast。
- `ROLE_FORBIDDEN` 由全局 Bridge 处理时，只出现全局一次性拒绝提示；Users Feature 不产生第二条 Toast，也不重复导航。
- 快速连续点击不会产生重复写请求。
- 目标用户不存在、无权限、自我操作限制和目标角色限制均有正确反馈。
- 管理员目标不会触发任何写请求，也不会展示编辑、密码、状态或角色写操作入口。

### 12.3 组件与页面

- loading、error、empty、success 四种列表状态。
- search debounce、状态筛选、分页和 URL 刷新恢复。
- 创建表单：必填、邮箱格式、昵称长度、密码字节限制、role 选项（user/admin，默认 user）、status 选项（active/banned/disabled，默认 active）。
- 编辑表单：初始值、脏值、字段错误、提交中、成功和失败；管理员目标不显示编辑入口。
- 密码表单：两次输入一致、密码不出现在可见错误或缓存中；管理员目标不显示重置入口。
- 共享密码规则提取后，auth 与 admin/users 共用同一常量/校验实现；原 auth Schema 和测试全部更新且不发生规则回归。
- 状态确认与取消流程、pending 禁用；管理员目标不显示状态操作入口。
- 详情 Sheet 展示用户字段、loading、error、重试、关闭与焦点返回；管理员目标与普通用户目标均只读展示详情。
- 中英文切换后无缺失文案。
- 键盘可操作、焦点可见、Dialog 与 Sheet 焦点管理正确。

### 12.4 首版不修改 Backend

- 首版不修改 Backend 业务代码、API 契约、数据库 Schema、错误码、Repository 或测试。
- 不新增错误码或 OpenAPI 变更，不重新生成 Orval；不接入 updateAdminUserRole 和 deleteAdminUser。
- 若核对发现现行 API 契约与计划不符，或任务需要 Backend 变更，应暂停并先修订计划，不得在实施中静默扩大 Backend 范围。
- 测试不得连接真实生产后端或使用真实用户凭据。优先使用现有 Vitest 测试体系；只有确有 HTTP 边界验证需求时才评估 MSW，不为使用依赖而强制引入。

## 13. 分阶段实施

### 阶段 0：基线复核与决策冻结

- 再次核对 Console / Backend 当前 Git 状态、分支和未提交文件。
- 明确记录两仓库 `git status --short --branch` 完整输出；逐项登记并保护已有未跟踪文件，尤其 Backend 的 `docs/media-v2.0-streaming-upload-implementation-plan.md` 与 `docs/media-v2.1-streaming-upload-implementation-plan.md`（若仍存在）。不得沿用旧分支 ahead/behind 结论。
- 核对 OpenAPI 快照与 Backend 当前 operation、Schema、错误码。
- 核对所有 Orval 函数签名和返回 envelope；以当前生成客户端的实际导出名称为准，不直接照搬 `docs/architecture/current-api-domain-map.md` 等历史文档中的 operationId / 函数名。
- 核对 `eslint.architecture.js`、`docs/standards/module-boundaries.md` 与现有 Feature 公共入口规则，确保使用根 `index.ts`。
- 核对 auth 密码规则的实际引用、Schema 和测试，为共享规则提取确定完整迁移范围。
- 核对用户列表分页边界、密码规则、昵称规则和角色/状态枚举。
- 核对创建接口的 role/status 可选项与生成类型；核对现有 Sheet 组件接口和路由/Feature 边界。
- 确认首版无需修改 Backend，不引入最后管理员保护或相关契约。
- 冻结第 7 节已确认决策：创建 role/status 可选、不开放角色变更、仅普通用户目标可写、不对管理员目标提供写操作、无最后管理员保护、详情 Sheet、无删除 UI、无头像上传。
- 若发现本文与代码不一致，先修订计划，不以计划强迫代码改变。

验收：已确认决策无歧义；API 契约事实与实施基线一致；明确首版不改 Backend；没有覆盖已有工作。

### 阶段 A：用户列表只读接入

- 建立 Feature 最小结构和根 `index.ts` 公共入口。
- 实现 usersKeys、列表 Query、AbortSignal 透传。
- 将 /users 路由占位替换为页面入口。
- 实现关键词搜索、状态筛选、服务端分页。
- 使用真实 User DTO 展示用户头像、昵称、username、邮箱、角色、状态和时间。
- 完成 loading、error、empty、retry。
- 增加 URL Search Params 校验与恢复。
- 完成列表 Query 和页面测试。

验收：列表不再使用静态模拟数据；搜索、筛选和分页与 Backend 参数一致；无本地伪搜索或伪排序。

### 阶段 B：创建、详情与资料编辑

- 实现创建用户 Schema、表单和 Mutation。
- 创建表单开放 role（默认 user）和初始 status（默认 active）字段，选项与 Backend 枚举一致。
- 实现详情 Query 和基于现有 Sheet 的详情侧边抽屉。
- 实现普通用户资料编辑表单和 Mutation；管理员目标不显示编辑入口。
- 编辑仅提交允许字段。
- 映射 EMAIL_TAKEN、USER_TARGET_FORBIDDEN 等错误。
- 对邮箱变化提供 Session 撤销说明。
- 完成创建、详情 Sheet 和资料编辑测试。

验收：创建、详情和资料编辑均真实调用 Backend；管理员目标只读；缓存刷新正确；表单规则与服务端一致。

### 阶段 C：密码与状态管理（仅普通用户目标）

- 实现密码重置表单和 Mutation，仅对普通用户目标展示入口。
- 实现状态变更菜单、确认流程和 Mutation，仅对普通用户目标展示入口。
- 不实现角色变更入口、表单或 Mutation，不调用 updateAdminUserRole。
- 对密码和状态变化明确提示 Session 撤销后果。
- 实现同步重复提交守卫和稳定错误码处理。
- 完成写操作测试。

验收：密码不进入缓存/日志；密码重置和状态更新使用各自 API；管理员目标无写入口；Session 语义说明准确；危险操作可确认、可取消、失败可见。

### 阶段 D：完整质量门禁与文档闭环

- 检查 Feature 公开入口和 Architecture Guard。
- 检查中英文 Locale Key 与占位符一致。
- 运行相关 Vitest 测试。
- 运行 pnpm check。
- 运行 pnpm build。
- 审查 Git diff，确保没有生成文件手工修改、无关重构或未授权依赖变更。
- 更新当前 API 领域映射或相关架构文档（仅在实际信息确有变化时）。
- 形成实施记录，列出测试结果、未解决问题和实际文件清单。

验收：类型、Lint、测试、API 契约检查、构建全部通过；计划范围与最终 diff 一致。

## 14. 文件范围预估

### Console 预计新增 / 修改

- src/routes/_authenticated/users/index.tsx。
- src/features/admin/users/ 下的 Query、Mutation、页面、表格、详情 Sheet、表单、Schema、错误映射及根 `index.ts`。
- src/lib/validation/password.ts（共享密码规则提取；同步修改 auth Feature 原 Schema 引用和相关测试）。
- src/integrations/i18n/locales/zh-CN.json。
- src/integrations/i18n/locales/en.json。
- 对应共置测试文件。

最终文件清单以阶段 0 复核和实际实现需要为准，不为了匹配目录示意图创建空文件。

### Backend 范围

首版不修改 Backend。不修改 Admin User Service、错误定义、OpenAPI Schema / Handler、Repository、Drizzle Adapter、数据库 Schema 或测试；不新增最后管理员保护或相关错误码/契约。若实施中发现必须修改 Backend 才能满足本计划，先暂停并经用户确认后修订计划。

### 明确不应修改

- Orval 生成文件（只能通过生成器更新）。
- Backend 全部业务代码、API 契约、数据库与测试。
- Console 全局 Axios、CSRF、AuthSessionBridge 和 QueryClient 默认策略。
- 通用 DataTable、Form、Field、Dialog、Sheet、ConfirmDialog 的业务行为。
- 与用户管理无关的 Media、Profile、Sessions 和其他 Feature。

## 15. 验收标准

- [x] /users 不再是占位页。
- [x] 列表数据全部来自 Backend。
- [x] 搜索、状态筛选和分页与服务端能力一致。
- [x] 用户详情通过现有 Sheet 侧边抽屉正确展示，不泄露密码或内部敏感数据。
- [x] 创建用户成功并刷新列表；role 与初始 status 均可选择，默认值正确。
- [x] 仅普通用户目标提供资料编辑入口；编辑昵称、邮箱成功；邮箱变更的 Session 后果说明准确。
- [x] 仅普通用户目标提供密码重置入口；重置成功；新密码不被持久化或记录。
- [x] 仅普通用户目标提供状态操作入口；状态管理成功；封禁/停用的 Session 后果说明准确。
- [x] 角色仅只读展示，不提供角色变更入口或 Mutation。
- [x] 管理员目标（包括当前登录管理员自己）只读查看详情，不展示写操作入口。
- [x] 首版未修改 Backend；不包含最后管理员保护或其他 Backend 变更。
- [x] 自我操作、目标角色限制和权限错误均正确呈现。
- [x] loading、error、empty、retry、pending 和重复提交行为完整。
- [x] 中英文翻译完整。
- [x] Query Key、缓存失效和 AbortSignal 测试通过。
- [x] pnpm check 通过。
- [x] pnpm build 通过。
- [x] Git diff 只包含批准范围内的文件。

## 16. 已确认决策与实施前置

以下事项已于 2026-12-15 确认，并已落入第 3、4、5、7、12、13、14、15 节：

1. **创建用户**：role 和初始 status 均可选择；role 默认 user，选项 user/admin；status 默认 active，选项 active/banned/disabled。
2. **角色与目标写操作**：首版不开放角色变更；只允许状态操作普通用户；资料编辑、密码重置和状态操作都仅对普通用户目标提供；不操作管理员目标；管理员目标（含当前登录管理员自己）只读查看详情。
3. **最后管理员保护**：不考虑管理员保护，已移除相关字段、错误码、并发锁、Repository 契约和 Backend 条件性变更；首版不修改 Backend。
4. **用户详情**：使用 Sheet 侧边抽屉，复用现有 Sheet 组件。
5. **删除用户**：首版不提供删除入口。
6. **头像**：首版不提供上传或更换，仅展示 Backend 返回的现有头像。

无待决策项。本版（v1.3）已获用户批准并作为实施基线；实施结果见记录文档。

## 17. 实施约束

- 按阶段推进，每个阶段先核对基线再修改。
- 不覆盖、清理或重置已有未提交文件。
- 不创建或切换 Git 分支，不自动提交。
- 首版不修改 Backend；不新增最后管理员保护或相关契约。若发现必须修改 Backend，暂停并先修订计划。
- 不安装新依赖；若发现不可避免的依赖需求，先单独说明并等待批准。
- 不运行会覆盖生成文件或改写大量文件的命令，除非已确认输入契约和预期 diff。
- 每个阶段完成后运行对应测试并汇报结果，再进入下一阶段。
- 任何发现与计划冲突的代码事实，先停下来更新计划并说明，不以实现迁就错误计划。
