# Console 前端工程文档索引

> 文档集：Console 前端工程规范与阶段计划
>
> 状态：维护中（Stage 5.5.3 Architecture Guard 已实施；2026-12-16 完成 TanStackDataTable 统一迁移、路由按需拆分与文档同步）
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 文档目的

本目录用于定义前端路由、应用架构、业务模块边界、代码组织和命名规则。它是后续功能开发、API 集成和代码审查的共同依据，避免路由文件承载业务实现、业务代码散落到全局目录，以及模块之间形成隐式耦合。

## 2. 已确认的架构决策

| 决策           | 结论                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-001 路由组织 | 以 TanStack Router 目录式文件路由为主；通过 Pathless Layout 区分公开区域和认证区域；使用嵌套路由表达页面层级；路由树自动生成，禁止手工修改生成文件。 |
| D-002 代码组织 | 采用 Feature-Based Architecture；业务代码归属对应 Feature；公共 UI 与业务组件严格分离；跨模块访问通过显式公开接口；明确依赖方向并禁止循环依赖。      |

## 3. 文档目录

### 3.1 架构与规范

| 文档                                                                  | 主要内容                                                                                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Stage 5 代码规范索引](standards/README.md)                           | 格式、类型、命名与导入、React、Hooks、状态、错误处理和测试规范的总览与规则映射。        |
| [前端总体架构](architecture/frontend-architecture.md)                 | 技术定位、SPA 边界、分层职责、Router / Query / Axios 关系、数据流及安全边界。           |
| [API 集成总体架构](architecture/api-integration-architecture.md)      | OpenAPI、Orval、Axios、TanStack Query 职责、数据流、Session / CSRF 与生成策略。         |
| [文件路由规范](standards/routing-conventions.md)                      | 路由目录、文件命名、Pathless Layout、动态参数、Search Params、路由文件职责及错误处理。  |
| [项目结构规范](standards/project-structure.md)                        | `src/` 目标结构、目录归属、Feature 内部结构、全局目录准入规则。                         |
| [模块边界与依赖规范](standards/module-boundaries.md)                  | Feature 边界、公开接口、依赖方向、跨 Feature 协作和循环依赖规则。                       |
| [命名规范](standards/naming-conventions.md)                           | 文件、目录、组件、Hook、变量、类型、常量、路由及测试命名。                              |
| [代码组织与测试规范](standards/code-organization.md)                  | 组件、Hook、类型、Schema、API、状态、样式、测试和质量门禁规则。                         |
| [表单基础 UI 组件](standards/form-ui-components.md)                   | Field、Input、Textarea、Select、Checkbox 的通用 API、可访问性和 Form 职责边界。         |
| [表格与 DataTable UI 组件](standards/data-table-ui-components.md)     | Table、工具栏、DataTable 功能组件、受控状态、分页、批量操作和国际化边界。               |
| [API 契约规范](standards/api-contract-conventions.md)                 | OpenAPI operationId、Schema、安全、错误、分页、Settings、媒体与生成规范。               |
| [Git 分支与提交信息规范](standards/git-workflow.md)                   | `main` / `development` 双分支管理、开发与合并流程，以及英文提交前缀和具体中文描述约定。 |
| [当前 API 领域映射与契约审查](architecture/current-api-domain-map.md) | 当前接口清单、候选 Feature 映射、API-001 至 API-022 契约问题及确认状态。                |

### 3.2 阶段计划与记录

| 文档                                                                                                           | 说明                                                                                         |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [Stage 5 实施计划](plans/stage-5-code-standards-and-local-quality.md)                                          | 代码规范与本地质量体系的任务、边界、调整意见与验收标准。                                     |
| [Stage 3 实施计划](plans/stage-3-openapi-and-api-integration-plan.md)                                          | OpenAPI 契约审查与 API 集成任务、门禁与验收标准。                                            |
| [Stage 3 实施记录](plans/stage-3-implementation-record.md)                                                     | 快照基线、文档拆分、契约确认状态与验证记录。                                                 |
| [CSRF Interceptor Hardening 计划](plans/csrf-interceptor-hardening-plan.md)                                    | CSRF 401 语义、目标限制、请求体重放与 Session generation                                     |
| [Console Sidebar 防误选与防原生拖拽计划](plans/console-sidebar-selection-and-drag-prevention-plan.md)          | 后台侧边栏 Select None、原生拖拽控制、测试与验收范围。                                       |
| [Auth Data Layer Hardening 计划](plans/auth-data-layer-hardening-plan.md)                                      | Token 单一数据源、Session 状态、认证失效与登出语义                                           |
| [Auth 服务可用性与访问控制计划](plans/auth-service-availability-and-access-control-plan.md)                    | 健康检查、公开页横幅、受保护路由重定向与登录状态验证                                         |
| [Console 管理员登录准入与全局访问控制计划](plans/console-admin-login-access-control-plan.md)                   | 后台专用管理员登录、根路由准入、运行期角色撤销及注册回归边界。                               |
| [Console 管理员用户管理真实业务接入计划](plans/admin-users-real-logic-integration-plan.md)                     | 用户列表、详情 Sheet、创建、资料编辑、密码重置与状态管理接入。                               |
| [TanStack Table 统一表格与用户管理迁移计划](plans/tanstack-data-table-unification-and-users-migration-plan.md) | `TanStackDataTable`（V9）设计、用户/会话表格迁移与服务端排序。                               |
| [旧 DataTable children API 收敛与移除计划](plans/legacy-data-table-removal-plan.md)                            | 移除旧 children 组合 API，保留共享表格 UI 组件。                                             |
| [Console 通用表单 UI 组件计划](plans/console-form-ui-components-plan.md)                                       | Field 与基础控件的设计范围、实施阶段、Form 兼容性及验收边界。                                |
| [Console 未保存更改与悬浮保存栏计划](plans/console-unsaved-changes-and-floating-save-bar-plan.md)              | 已作废（2026-12-15）：相关实现已移除，仅保留作历史记录。                                     |
| [Zustand 跨页面客户端状态管理计划](plans/zustand-client-state-management-plan.md)                              | 主题、Locale 与 Session 通知状态迁移到 Zustand；边界与验收。                                 |
| [全局 API Schema 与数据契约统一计划](plans/global-api-schema-and-data-contract-unification-plan.md)            | OpenAPI 双产物（Axios/TS + Zod）、公共契约入口、共享校验与 Feature 迁移、契约门禁。          |
| [API 契约与运行时校验一致性统一计划](plans/api-contract-runtime-alignment-plan.md)                             | Backend OpenAPI 与运行时字段对齐、Console 字段组合收口、不可表达规则例外与契约测试；已实施。 |
| [Stage 2 实施计划](plans/stage-2-routing-and-project-standards.md)                                             | 文件路由与项目架构规范化的任务、边界、验收标准与交付物。                                     |
| [Stage 2 实施记录](plans/stage-2-implementation-record.md)                                                     | 基线检查、执行结果、验证记录与未解决问题。                                                   |
| [Stage 1 实施计划](plans/Stage-1-Engineering-Foundation-Standardization-Implementation-Plan.md)                | 工程基础规范化阶段计划。                                                                     |
| [Stage 1 实施记录](plans/Stage-1-Implementation-Record.md)                                                     | Stage 1 执行、验证与验收记录。                                                               |

### 3.3 报告

| 文档                                                                                                                | 说明                                                              |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Stage 5.0 现状审查报告](reports/stage-5-current-state-audit.md)                                                    | 工具链、代码抽样、基线命令、缺口与审查后工作区变化。              |
| [Stage 5.2 工具链配置记录](reports/stage-5.2-toolchain-configuration.md)                                            | ESLint / TypeScript / Prettier / 测试配置、Lint 结果与未解决项。  |
| [Stage 5.3 代码整改记录](reports/stage-5.3-code-remediation.md)                                                     | 边界修复、Lint 告警清零、API 测试补充与本地门禁结果。             |
| [Stage 5.5 长期维护审查](reports/stage-5.5-maintenance-audit.md)                                                    | 质量体系审查、问题清单与 Stage 5 收尾判断。                       |
| [Stage 5.5.2 Guard 设计](reports/stage-5.5-architecture-guard-design.md)                                            | Architecture Guard 规则、依赖矩阵与决策基线。                     |
| [Stage 5.5.3 Guard 实施](reports/stage-5.5.3-architecture-guard-implementation.md)                                  | Zone 实现、fixture 测试与门禁结果。                               |
| [Stage 5 本地质量验收报告](reports/stage-5-local-quality-acceptance.md)                                             | 最终工具、命令、架构/API 回归结果与遗留风险。                     |
| [生产预览 SPA Shell 与登录态刷新排查报告](reports/production-spa-shell-auth-refresh-investigation.md)               | 刷新后登录态丢失的原因、Vite Preview SPA 回退修复与验证结果。     |
| [Console 账户页面开发经验](reports/console-account-pages-development-experience.md)                                 | 账户模块 UI 占位、组件复用、嵌套 Feature 目录与验证流程经验总结。 |
| [Console 管理员登录准入与全局访问控制实施记录](reports/console-admin-login-access-control-implementation-record.md) | 后台专用管理员登录、全局准入、运行期角色撤销与质量门禁结果。      |
| [Console 管理员用户管理真实业务接入实施记录](reports/admin-users-real-logic-integration-implementation-record.md)   | 用户管理真实 API 接入、共享校验提取、测试与质量门禁结果。         |

## 4. 规范优先级

发生规则冲突时，按以下顺序处理：

1. 用户明确确认的架构决策（D-001、D-002 及后续登记的决策）。
2. 本文档集中的强制规范（MUST / MUST NOT）。
3. 本项目实际采用的框架版本与官方 API 约束。
4. 推荐实践（SHOULD / SHOULD NOT）。
5. 局部代码习惯。

不得为了沿用旧代码习惯而违反已确认的架构决策。若实际框架版本与文档引用的最新官方文档存在差异，应以锁定版本对应的 API 为准，并提交文档修订，不得静默引入另一套风格。

## 5. 规范用语

- **必须 / MUST**：强制规则，代码审查必须阻止违反项进入主分支。
- **禁止 / MUST NOT**：明确不可采用的做法。
- **应该 / SHOULD**：默认采用；如有充分理由偏离，需在 PR 或决策记录中说明。
- **可以 / MAY**：允许采用，但不是默认要求。

## 6. 当前阶段范围

Stage 2 的目标是建立规范与实施计划。它不等于立即迁移现有代码。本阶段不得擅自重写路由、移动业务文件、创建无内容占位目录、引入新依赖或实现新业务功能。具体代码迁移应在计划通过审查后单独执行，并以当时仓库实际状态为准。

Stage 2 已按文档规范完成，未修改 `src/` 业务代码。

Stage 3 API 基础设施已完成：Axios、Orval、TanStack Query、MSW 已安装；Orval 客户端、统一 Axios、错误归一化、QueryClient / Provider 与 Router Context 已接入。本阶段不调用后端接口、不实现 UI。

Stage 3 P0 契约已按后端实现（`f6e452e`）确认：Session Cookie、CSRF Header、CORS、401/403 错误码均已记录；API-003 已确认登录/注册不要求 CSRF，登录响应返回后续写请求所需 Token。

Stage 3 CSRF Interceptor Hardening 已完成：401 按错误码清理、CSRF 目标 Origin/路径限制、请求体重放检查、Session 恢复迟到写入保护，以及带 Session generation 的 single-flight 刷新均已实现；当时 10 个测试文件 / 59 个测试通过。记录见 [Stage 3 实施记录](plans/stage-3-implementation-record.md#task-7ccsrf-interceptor-hardening2026-12-12)。

Stage 3 Auth Data Layer Hardening 已完成：CSRF Token 只保留在内存 Module 中，Query 仅保存同步完成标记；`useAuthSession` 拆分 `isAuthenticated`、`isPending`、`isSessionReady` 和 `csrfError`；`AUTH_REQUIRED` 通过认证失效通知清理 currentUser 与认证 Query；登出网络错误和 5xx 保留本地状态。当时 12 个测试文件 / 78 个测试通过。记录见 [Stage 3 实施记录](plans/stage-3-implementation-record.md#task-7dauth-data-layer-hardening2026-12-12)。

Stage 3 Auth Flow Integration 最小范围已完成：登录/注册表单接入真实 API；登录成功以 `replace` 跳转受守卫保护的空白 `/` 并弹出成功提示，注册成功以 `replace` 回到 `/login`；未认证访问 `/` 重定向登录，已认证访问登录/注册页跳回 `/`；刷新恢复用户后守卫同步 CSRF Token；公开页会话探测 API 失败时页面仍可加载，以 info 提示“API 请求失败”并禁用提交按钮。暂未实现登出 UI、业务页面和完整权限体系。当时 15 个测试文件 / 106 个测试通过。记录见 [Stage 3 实施记录](plans/stage-3-implementation-record.md#task-7eauth-flow-integration最小范围2026-12-12)。

Auth 服务可用性与访问控制已按简化方案完成：健康检查独立 Query 与 200/503/网络/超时/格式异常分类，不可用时轮询恢复；公开页会话检查成功时重定向 `/`，验证失败时仍渲染登录/注册 UI 并用 Sonner `info` 提示，服务不可用时异步显示横幅并禁用提交；受保护路由身份验证失败统一重定向 `/login`；已移除独立服务/身份验证错误页、`AuthStatus` 和预览路由。该阶段完成时为 25 个测试文件 / 173 个测试通过。记录见 [实施计划](plans/auth-service-availability-and-access-control-plan.md#11-实施结果)。

Stage 5.0 只读审查已通过用户验收。Stage 5.1 已完成并提交代码规范文档。

Stage 5.2 工具链配置已完成：启用 React Hooks 官方 `recommended`、`import/order`、`import/no-cycle`、`no-explicit-any`、`ban-ts-comment` 和类型感知 Promise 规则；新增 `pnpm check:full`。记录见 [Stage 5.2 工具链配置记录](reports/stage-5.2-toolchain-configuration.md)。

Stage 5.3 现有代码整改已完成：移除越过依赖边界的 `components/shared` 切换组件，将其归入 `app/layouts`；清零 16 条 Lint warning，并将 `lint` 固定为 `--max-warnings 0`；补充 API 错误归一化、baseURL 解析、mutator 返回值与 AbortSignal 透传测试。`pnpm check` 与 `pnpm check:full` 均通过。记录见 [Stage 5.3 代码整改记录](reports/stage-5.3-code-remediation.md)。

Stage 5.4 本地质量验收已完成：格式、Lint、类型、测试、API 生成检查和构建全部通过；架构边界与 API 数据层回归项已人工复核；已验证 `pnpm check` 失败时返回非零退出码。验收报告见 [Stage 5 本地质量验收报告](reports/stage-5-local-quality-acceptance.md)，等待用户最终确认。

Stage 5.5.3 Architecture Guard 已实施：`import/no-restricted-paths` 已接入主 ESLint 配置，Feature/Routes/Integrations/基础层边界和 i18n 公开 Hook 已纳入检查；fixture 测试覆盖正向与反向场景。`pnpm check` 与 `pnpm check:full` 均通过（10 个测试文件 / 36 个测试）。记录见 [Stage 5.5.3 Guard 实施记录](reports/stage-5.5.3-architecture-guard-implementation.md)。

## 7. 修订记录

- API 契约与运行时校验一致性统一（2026-12-17）：按 D-001 至 D-005 完成实施——Backend OpenAPI 补齐注册/登录/昵称/邮箱约束与媒体查询参数非 nullable 修复，新增头像专用 2 MiB 服务端上限，批量 `ids` 补 `uniqueItems: true`；Console 同步快照（SHA-256 `b806394e…ee359`）并重新生成客户端，Register Schema 删除整字段覆盖、共享校验删除 `createUserNicknameSchema` fallback，补齐基础约束/2 MiB 边界/openapi 契约测试；更新契约规范、架构与领域映射文档。Backend 全套检查与测试通过，Console `pnpm check`（86 个测试文件 / 606 个测试）与 `pnpm check:full` 通过。详见 [实施计划](plans/api-contract-runtime-alignment-plan.md)。
- 全局 API Schema 与数据契约统一（2026-12-16）：Orval 双产物新增 `generated-zod`（Zod 4、single、reusable schemas、strict），`api:generate` / `api:check` 覆盖两套目录；建立 `#/integrations/api` 公共契约入口与 `requireApiField` / `requireAtLeastOneApiField`；共享密码/昵称校验与 Feature Auth、Account、Admin Users Schema 迁移为基于生成 Schema 的组合校验，加入 RHF i18n 错误映射 resolver；Auth `isAuthUser` 改用生成 `UserResponse` Schema；Users/Sessions 路由参数改用生成枚举；新增类型一致性、运行时契约、生成隔离与 Architecture Guard fixtures 测试。详见 [计划](plans/global-api-schema-and-data-contract-unification-plan.md)。
- Zustand 跨页面客户端状态管理实施（2026-12-17）：完成主题、Locale 与 Session 通知状态迁移到 Zustand；删除 Theme/Locale Context，保留 `useTheme` / `useLocale` / `useSessionExpiredNotice` 兼容契约与原有浏览器存储格式；同步更新状态管理、架构、Hooks、项目结构和测试规范；`pnpm typecheck`、`pnpm test`（85 个测试文件 / 604 个测试）、`pnpm api:check`、`pnpm build` 通过。详见 [实施计划](plans/zustand-client-state-management-plan.md)。
- 管理员权限边界与 Session 管理接口同步（2026-12-16）：同步 Backend OpenAPI 快照（26 paths / 36 operations）；Console 移除角色修改入口/API、创建用户角色字段，管理员 Session 仅保留指定用户只读查看；会话批量撤销改为调用当前用户单条会话删除接口；管理员用户写操作入口仅对普通用户启用；同步更新 Orval 生成客户端、测试、文案与契约文档。
- 头像业务与 Console API 同步（2026-12-16）：同步 Backend 头像专用接口（`POST/DELETE /api/v1/user/me/avatar`、`POST/DELETE /api/v1/admin/users/{id}/avatar`）与 OpenAPI 快照（31 paths / 42 operations）；Console 账户资料头像改为直接上传/删除，管理员用户详情增加目标用户头像更换/移除；同步更新 Orval 生成客户端、测试、错误文案与契约文档。
- 路由按需拆分与文档同步（2026-12-16）：拆分 Auth 认证基础入口与 Login/Register 页面入口，拆分 Users/Sessions 路由配置与页面组件入口；消除 `INEFFECTIVE_DYNAMIC_IMPORT`，首屏主包降至约 580 kB（gzip 约 185 kB）；同步更新规范、架构说明与 OpenAPI 快照统计（29 paths / 38 operations）。`pnpm check:full` 通过（75 个测试文件 / 549 个测试）。
- TanStackDataTable 与旧 DataTable 清理（2026-12-16）：引入 TanStack Table V9，新增 `TanStackDataTable` 并迁移用户管理、会话管理表格，支持受控服务端分页/排序、行选择与列显隐；移除旧 children 组合式 `DataTable` API；用户管理支持删除账户及状态/删除批量操作。详见 [统一与迁移计划](plans/tanstack-data-table-unification-and-users-migration-plan.md) 与 [旧 API 移除计划](plans/legacy-data-table-removal-plan.md)。
- Console 管理员用户管理真实业务接入（2026-12-15）：完成 `/users` 列表、详情 Sheet、创建、普通用户资料编辑/密码重置/状态管理与共享密码规则提取；首版不开放角色变更、删除、头像上传和最后管理员保护，未修改 Backend。`pnpm check:full` 通过。详见 [实施记录](reports/admin-users-real-logic-integration-implementation-record.md)。
- Console 管理员登录准入与全局访问控制实施（2026-12-15）：完成 Backend 管理员专用登录、Console 登录/路由准入、运行期角色撤销与注册回归保护；两端自动化门禁通过，真实浏览器联调待确认。详见 [实施记录](reports/console-admin-login-access-control-implementation-record.md)。
- Console 管理员登录准入与全局访问控制计划（2026-12-15）：新增后台专用管理员登录与全局管理员路由准入计划；v1.3 修正 Query Cache 事件模型、补充公开路由缓存类型约定并恢复计划索引。计划已实施。详见 [实施计划](plans/console-admin-login-access-control-plan.md)。
- 未保存更改与悬浮保存栏（2026-12-14）：按已批准计划交付 `useUnsavedChanges` Hook、`UnsavedChangesBar`、中英文文案与单元/组件测试；首版不接入业务页面。该实现已于 2026-12-15 随昵称编辑器重做移除，历史计划保留作记录（已作废）。
- Console 账户页面开发经验（2026-12-14）：新增账户模块 UI 占位、组件复用、嵌套 Feature 目录、i18n、无障碍与验证流程的经验总结，并补入报告索引。详见 [Console 账户页面开发经验](reports/console-account-pages-development-experience.md)。
- 通用表单与数据表格 UI（2026-12-14）：整理 Field、Input、Textarea、Select、Checkbox、Table、TableToolbar 与 DataTable 组件的职责、组合方式、国际化和调用方边界；移除用户管理表格演示路由；新增 [表单基础 UI 组件规范](standards/form-ui-components.md) 与 [表格和 DataTable UI 组件规范](standards/data-table-ui-components.md)。本轮 `pnpm check` 通过（41 个测试文件 / 291 个用例），相关代码变更的 `pnpm build` 已通过。
- 生产预览登录态排查（2026-12-13）：为 Vite Preview 增加 SPA Shell 路径回退，完成格式、类型、构建和 HTTP 路由验证；真实浏览器登录后刷新待最终验收。详见 [排查报告](reports/production-spa-shell-auth-refresh-investigation.md)。
- Auth 服务可用性与访问控制（2026-12-12）：简化为公开页会话验证失败仍渲染、Sonner 提示并保留服务横幅；完整会话重定向首页；受保护路由验证失败统一重定向登录；移除独立错误页与 `AuthStatus`。
- Stage 3 Auth Flow Integration（2026-12-12）：登录/注册表单接入真实 API；根路由增加登录守卫并在刷新恢复用户后同步 CSRF Token；注册成功回到登录页。
- Stage 3 Auth Data Layer Hardening（2026-12-12）：CSRF Token 单一数据源；拆分 `isAuthenticated` / `isSessionReady`；增加认证失效通知与 Auth 缓存 Bridge；明确登出错误策略。
- Stage 5.5.3（2026-12-12）：实施 Architecture Guard；接入 ESLint，增加 Zone 规则、fixture 测试和动态 Feature 约束。
- Stage 5.5（2026-12-12）：完成质量体系长期维护审查，识别 Architecture Guard 缺口并确定收尾条件。
- Stage 5.4（2026-12-12）：完成本地质量验收；所有检查命令通过，生成验收报告并确认无远程 CI/CD。
- Stage 5.3（2026-12-12）：完成现有代码整改；修复 `components/shared` 依赖边界、清零 Lint warning、补充 API 基础测试并验证 AbortSignal 链路。
- Stage 5.2（2026-12-12）：完成 ESLint / TypeScript / Prettier / 测试工具链配置；启用 React Hooks recommended、导入排序、循环依赖、类型感知规则；新增 `check:full`。
- Stage 5.1（2026-12-12）：新增 Stage 5 代码规范索引、8 份代码规范文档、Stage 5.0 审查报告；Stage 5 计划移至 `docs/plans/`。
- Stage 3 Draft 1.0（2026-12-11）：新增 API 集成架构、API 契约规范、当前契约审查与 Stage 3 实施计划；完成 OpenAPI 快照基线。
- Stage 3 API 基础设施（2026-12-12）：安装 Axios、Orval、TanStack Query、MSW；接入生成客户端、统一 Axios、QueryClient / Provider 与 Router Context；增加 `api:check`。
- Stage 3 契约确认（2026-12-12）：按后端 `f6e452e` 确认 P0 的 Session Cookie、CSRF、CORS 与错误码；API-003 确认登录/注册不要求 CSRF，登录响应返回后续写请求 Token。
- v1.1（2026-12-11）：合并审查修订 R-01 至 R-09；修正 SPA 现状、Nitro 现状与 QueryClient API 表述；明确自动化检查仅评估、不修改 ESLint 配置。详见 [Stage 2 实施计划](plans/stage-2-routing-and-project-standards.md#0-修订说明)。
- v1.0：初始规范基线。

## 8. 官方参考

- [TanStack Router — File-Based Routing](https://tanstack.com/router/latest/docs/routing/file-based-routing)
- [TanStack Router — File Naming Conventions](https://tanstack.com/router/latest/docs/routing/file-naming-conventions)
- [TanStack Router — Routing Concepts](https://tanstack.com/router/latest/docs/routing/routing-concepts)
- [TanStack Router — Search Params](https://tanstack.com/router/latest/docs/guide/search-params)
- [TanStack Router — Data Loading](https://tanstack.com/router/latest/docs/guide/data-loading)
- [TanStack Router — External Data Loading](https://tanstack.com/router/latest/docs/guide/external-data-loading)
- [TanStack Router — Authenticated Routes](https://tanstack.com/router/latest/docs/guide/authenticated-routes)
- [TanStack Router — Router Context](https://tanstack.com/router/latest/docs/guide/router-context)
- [TanStack Start — SPA Mode](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode)
- [TanStack Query — Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)

> 官方文档链接使用 `latest` 路径，实际实施时必须对照项目锁定的 TanStack 版本验证，不应把不同大版本的配置混用。
