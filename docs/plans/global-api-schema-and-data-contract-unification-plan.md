# Console 全局 API 数据契约与 Schema 统一实施计划

> **当前状态说明：** 本计划记录早期 API 契约统一阶段的实施基线。文中 Axios-only（`axios-functions`）生成策略已由后续的 [Orval + TanStack Query 全项目迁移计划](./orval-react-query-generation-adoption-plan.md)取代；当前以该后续计划和 `docs/architecture/api-integration-architecture.md` 为准。

> 状态：已实施（2026-12-16）
> 适用范围：E:/full-stack/console
> 基线日期：2026-12-16
> 计划类型：全局架构与数据校验体系升级

## 1. 背景与现状

本计划不是单独增加 Orval Zod 插件，也不是替换现有表单库，而是建立贯穿整个 Console 的统一 API 数据定义与校验体系。

当前已核实的基线（2026-12-16，按本次工作区重新统计；不得沿用旧 HEAD 数据）：

| 项目                 | 当前状态                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| OpenAPI              | openapi/backend.openapi.json，3.1.0                                                                           |
| Console 分支 / HEAD  | development / `9d543ff`                                                                                       |
| Backend 对应基线     | development / `410bb4d51111c4bac75afad60e86157c9eb08d37`                                                      |
| 契约规模             | 26 paths / 36 operations / 21 component schemas                                                               |
| OpenAPI 快照 SHA-256 | `6f8b71f92e180d14909721587b255443f9317d7f66dbb984fddbddb0bc2098ba`                                            |
| Orval                | 8.53.0，axios-functions + tags-split                                                                          |
| 现有产物             | Axios 请求函数与 TypeScript Models                                                                            |
| Zod                  | 4.6.7 已安装，尚未接入 Orval 生成                                                                             |
| Feature              | auth、account、admin，含 profile、security、sessions、users                                                   |
| Axios 生成文件       | 79 个文件                                                                                                     |
| 表单                 | 9 个 RHF useForm 调用点：Auth 2、Account 3（含 Change Email Demo 1 个，实际参与本轮迁移 2 个）、Admin Users 4 |
| Feature Schema       | 5 个独立 Schema 源文件（Auth 2、Account Profile 1、Account Security 1、Admin Users 1），另有测试文件          |
| Shared Validation    | password.ts、user-nickname.ts、avatar-file.ts                                                                 |
| api:check            | 目前只检查 Axios / TypeScript 生成产物                                                                        |
| pnpm check           | 已包含格式、Lint、TypeScript、Vitest、api:check                                                               |

现有 Feature 已广泛引用 Orval 生成的 TypeScript Model，但表单校验仍由 Feature 手写 Zod Schema 负责。部分规则复用共享验证模块，部分 API 基础约束仍在 Feature 重复声明。

本次核对时 Console 工作区除本计划文件外没有其他未提交改动；Backend `development` 工作区干净，HEAD 为 `410bb4d`。Console 的 `openapi/backend.openapi.json` 为 3.1.0，当前快照与本次同步基线对应。以上数量只描述本次检查时的工作区；实施 Phase 0 时仍须重新核对快照哈希和 HEAD，若有变化，以实施时实际状态为准。

## 2. 总体目标

完成后必须具备：

1. 后端正式 OpenAPI 是所有 API Request、Response、Parameter、Enum 契约的唯一来源。
2. Orval 同时生成 API TypeScript 类型、Axios API 函数和 API Zod Schema。
3. 所有 Feature 使用生成的 API 类型，不再自行复制后端 DTO。
4. Feature 表单 Schema 以生成的 API Schema 为基础进行 pick、omit、extend、组合或 refine；不得重新手写一份完整 API 字段约束。
5. 密码、昵称等跨 Feature 共享业务规则由 src/lib/validation 统一维护。
6. 表单专属字段、确认字段、跨字段关系、交互规则与 i18n 错误呈现由 Feature 维护。
7. 表单输入值与 API Request DTO 明确分离，提交时显式构造请求对象。
8. 自动化检查覆盖生成一致性、类型兼容性、运行时契约行为和架构边界。
9. 新增 Feature（例如 Media、Settings）必须直接遵循该规范，不再引入第二套 API 数据定义方式。

## 3. 范围与非目标

本计划只处理数据定义、Schema 组合、类型一致性和自动化契约检查。

不包含：

- 将 React Hook Form 迁移到 TanStack Form；当前表单库保持不变，表单库迁移另行计划。
- 改造 TanStack Table、列定义或表格 UI。
- 迁移 Zustand 或改变全局状态管理。
- 改造 Axios、TanStack Query 缓存职责、认证 Session、CSRF 或请求流程。
- 改变后端业务逻辑、数据库结构或 API 运行行为。
- 为迎合生成器而虚构或放宽 OpenAPI 契约。
- 强制所有 API Response 每次请求都执行 Zod parse。
- 自动生成页面、表单布局、字段组件、表格列或业务交互。
- 删除 Feature Schema；它仍负责业务表单层。
- 在本计划中实现尚不存在的 Media / Settings 页面。

## 4. 全局架构原则

### 4.1 唯一契约来源

OpenAPI 是 API 数据结构的唯一权威定义。TypeScript Model 和 API Zod Schema 都是从同一份 OpenAPI 生成的派生产物，不得各自成为第二个事实来源。

禁止：

- 在 Feature 中重新定义与后端 Request / Response DTO 等价的接口或类型。
- 在 Feature 中重新复制 API Schema 的必填、可选、可空、枚举、格式、长度、范围和正则规则。
- 为绕过生成类型错误而使用 any、双重断言或宽泛索引签名。
- 手动修改 generated 或 generated-zod 目录中的文件。

允许：

- UI Props、组件状态、表格 View Model、Router Search Params、表单输入类型等前端专属类型。
- Feature 对 API Schema 派生或组合后的表单 Schema。
- Feature 增加 confirmPassword 等纯前端字段。
- Feature 增加跨字段 refine、条件校验和交互约束。
- Shared Validation 提供 API 描述无法准确表达的复杂业务规则。
- 通过明确 mapper 将表单值转换为 API DTO。

### 4.2 四层职责

| 层级              | 位置                                               | 负责内容                                      |
| ----------------- | -------------------------------------------------- | --------------------------------------------- |
| API 契约          | openapi/backend.openapi.json                       | 后端真实请求、响应、参数和约束                |
| Generated API     | src/integrations/api/generated 与独立 Zod 生成目录 | API TypeScript 类型、请求函数、API Zod Schema |
| Shared Validation | src/lib/validation                                 | 跨 Feature 共享的复杂业务校验                 |
| Feature Schema    | 对应 Feature 的 schemas                            | 表单字段组合、额外字段、跨字段校验、i18n 呈现 |

### 4.3 API DTO 与 Form Values 分离

必须分别表达：

- API Request Type：Orval 生成。
- API Request Schema：Orval 生成。
- Form Values Type：由 Feature Form Schema 推导。
- Form Schema：基于 API Schema 派生并增加前端规则。
- Submit Mapper：只输出 API DTO 允许的字段。

禁止把整个 Form Values 对象直接传给 API Mutation，尤其不能把 confirmPassword、UI 临时字段或后端不允许的属性传入请求。

## 5. Orval 双产物生成设计

### 5.1 保留现有 Axios 配置

当前 orval.config.ts 使用 axios-functions、tags-split、自定义 mutator，并对现有 generated 输出启用 clean: true。必须保留现有职责，不改变 API 函数行为、mutator、Tags 分组或 Axios 生成路径。

### 5.2 独立 Zod 配置

新增独立 Orval Zod 配置，建议命名 orval.zod.config.ts。读取同一份 OpenAPI，使用已验证的 Orval Zod client，明确 Zod 4 目标版本与可复用 Component Schema 生成选项。

Zod 输出必须与现有 Axios 生成清理目录隔离。建议以 src/integrations/api/generated-zod/ 为独立根目录；最终文件布局、单文件或多文件模式、导出名称和引用关系，以 Orval 8.53.0 正式生成实验为准。

严禁让两个配置对同一个目录执行互相覆盖的 clean 操作。不得把 Zod 输出放入当前 Axios 配置会整体清理的 generated 根目录，除非已证明清理范围安全并有自动化测试。

### 5.3 生成脚本

建议最终职责：

- api:generate：依次生成 Axios / TypeScript 产物与 Zod 产物。
- api:check：在临时目录分别运行两套配置，与仓库内两套产物逐文件比较。
- 可增加 api:zod:generate 作为调试入口，但不能让开发者只更新一套后误认为完整生成已同步。

api:check 必须检查新增、缺失、内容变化和意外多余文件。生成失败、输入契约不合法或产物不一致时必须非零退出。

当前 scripts/check-api-generated.mjs 只处理 Axios 输出。实施时应扩展为统一入口或拆分两个检查器，但不得丢失当前 79 个 Axios 生成文件的检查能力。

### 5.4 生成代码管理

- 两套生成代码均纳入 Git，禁止手工修改。
- ESLint / Prettier 对生成目录保持明确忽略。
- 将 `src/integrations/api/generated-zod` 明确加入 `.prettierignore`；同时核对 ESLint、TypeScript 和测试发现范围，避免生成文件被格式化或重复收集。
- 生成配置纳入 TypeScript / Lint 检查范围。
- 生成工具版本锁定，不使用未锁定的 npx / latest 作为 CI 生成器。
- 生成检查只写入系统临时目录，不污染工作区。
- 必须有隔离测试，证明运行 Zod 生成不会删除或改变 Axios 产物，反向亦然。

## 6. API 公共导出与 Feature 导入边界

当前 Feature 存在直接从 `integrations/api/generated` 导入类型、枚举和请求函数的情况；这些引用分布在 API 适配层、组件、页面和测试中，迁移时必须区分生产代码与测试 mock，不能把搜索命中数直接当作独立调用点数量。

本计划固定以下边界，不再留待实施时决定：

1. `src/integrations/api/index.ts` 是 API 契约公共入口，导出 Feature 所需的所有生成模型类型与运行时常量枚举（如 `User`、`Session`、`UserRole`、`UserStatus`、`ListAdminUsersStatus` 等）、Request / Response / Query Parameter 类型、枚举和生成 Zod Schema。公共入口的实现可以 re-export 生成目录，但 Feature 与 Route 侧只依赖该公共入口。
2. Feature 的 `api/` 适配层可以直接导入并调用 Orval 生成的请求函数及所需 DTO 类型；生成请求函数不要求全部通过公共 barrel 重导出，以免公共入口暴露不必要的实现。API 适配层需要生成 Zod Schema 时从 `#/integrations/api` 获取，不得深层导入 `generated-zod`。
3. 除对应 Feature 的 `api/` 适配层和测试文件外，Feature 的其余生产代码（components、pages、schemas、lib、hooks、utils 等）以及 `src/routes` 不得直接导入 `generated/model`、`generated-zod` 或生成请求函数；需要类型、枚举或 Schema 时从 `#/integrations/api` 导入。
4. API 适配层中的请求函数与 DTO 类型导入必须限制在对应 Feature 的 `api/` 目录；测试中的 `vi.mock` 应 mock Feature API 适配层，不能借测试例外掩盖生产代码越界。
5. `generated` 与 `generated-zod` 均为内部生成目录，禁止手工编辑；由 `api:check` 检查生成一致性。

Architecture Guard 只强制检查上述可验证的导入边界，并提供覆盖 components / pages / schemas / lib / hooks / utils / routes 与合法 Feature `api/` 适配层的正反向 fixtures。不导出 Axios 实例、拦截器内部状态或生成器实现细节。

## 7. Feature Schema 迁移范围

迁移时保持现有表单交互、页面布局、默认值、提交时机、Mutation 缓存策略和错误反馈语义不变。

### 7.1 Auth

涉及 login-schema.ts、register-schema.ts、login-form.tsx、register-form.tsx 及对应测试。

1. Console 登录实际调用 `loginAdmin`，即 `POST /api/v1/admin/auth/login`；登录表单必须基于 `LoginAdminBody`，不得误用 `LoginUserBody`。
2. 登录密码使用独立的“已有密码”校验：只校验非空和 24 UTF-8 字节上限，不套用新密码的 8 字符最小长度、字符集或空白限制，以兼容后端已经存在的合法凭据。
3. 登录邮箱保留前端 `z.email()` 作为 UX 格式提示；后端 `LoginAdminBody` 的实际运行时契约是 trim、非空和最多 254 字符的普通字符串，不要求邮箱格式。前端 UX 限制不得被误写成后端 API 契约。
4. 注册表单从 `RegisterUserBody` Schema 派生，保留 `confirmPassword` 和两次密码一致校验。
5. 当前 OpenAPI 的注册 `email`、`nickname` 只有普通 string，后端运行时格式、长度、pattern 等约束尚未完整反映。Phase 0 必须推动 Backend 补齐真实 OpenAPI 约束；若某条规则暂时无法补齐，必须逐项记录为 Shared Validation 例外及其责任方，不得宣称它已由生成 Schema 覆盖。
6. 保留现有 i18n 错误语义。Feature 迁移前必须完成 Phase 3 的错误映射 PoC；不得通过重写完整字段 Schema 来保留错误文案。
7. 提交前剔除 `confirmPassword`，显式构造 `RegisterUserBody`。

### 7.2 Account Profile

涉及 profile-schemas.ts、edit-nickname-dialog.tsx、Profile API / Mutation 类型和测试。

1. 昵称字段以 UpdateCurrentUserBody Schema 为基础。
2. 继续使用共享 nickname 规则，但先比较后端 OpenAPI 的长度、trim、Unicode 字符计数和正则语义。
3. 若 API Schema 已包含昵称 min/max，Feature 与 Shared Validation 不得再重复声明这些长度约束；共享校验只补充 OpenAPI 无法精确表达的语义（如 trim 与昵称字符 pattern），具体拆分见 8.2。
4. 将组件内联 Schema 归入 Feature schemas。
5. 只提交允许更新的字段，不将表单或用户对象整体发送给 API。

### 7.3 Account Security

涉及 account-security-schemas.ts、change-password-dialog.tsx、相关页面与 API 测试。`change-email-dialog.tsx` 当前只有 Demo 提示，没有调用后端 API。

1. 本轮只迁移 Change Password：从 `ChangeCurrentUserPasswordBody` Schema 派生。
2. `currentPassword` 使用后端实际契约；`newPassword` 使用后端真实最小长度、字符集与 UTF-8 字节规则。
3. `confirmPassword` 仅属于表单层，提交时剔除。
4. 修复当前新密码 Schema 仅有 `min(8)` 而未完整复用共享密码规则的问题；组合时不得再次复制生成 Schema 已有的 min/max/pattern。
5. Change Email 明确标记为 UI Demo / 暂无后端 API，不参与本轮 Schema 迁移，也不作为 Account Security 密码迁移的阻塞条件。未来 Backend 新增真实接口后，再单独纳入契约同步。
6. 当前密码与新密码不同等规则，只有后端确实要求时才归入 API 契约；纯产品交互要求归入 Feature。

### 7.4 Admin Users

涉及 user-schemas.ts、user-create-dialog.tsx、user-edit-dialog.tsx、user-password-dialog.tsx、user-status-dialog.tsx、相关 Mutation、mapper 和测试。当前没有角色修改 API，也没有角色修改表单。

1. 创建用户从 CreateAdminUserBody Schema 派生。
2. 编辑资料从 UpdateAdminUserProfileBody Schema 派生，保留至少提供一个可更新字段的 API 语义。
3. 修改状态从当前真实存在的状态接口 Schema 派生。
4. 重置密码从 `ResetAdminUserPasswordBody` Schema 派生，`confirmPassword` 只属于表单。
5. 本轮不包含角色修改：Backend `410bb4d` 已移除管理员角色修改接口及对应 Session 写接口；当前 OpenAPI 不含 `UpdateAdminUserRoleBody`、角色修改路径或角色修改 operation。不得在计划或实现中引用已删除的 `user-role-dialog.tsx`、`UpdateAdminUserRoleBody` 或 `CreateAdminUserBodyRole`。
6. 复用共享密码和昵称规则，不重复定义 email / nickname / password / status 的 API 基础约束；但注册/管理员创建用户的 OpenAPI 字段约束缺口必须先按 Phase 0 处理。
7. 保留 `buildAdminUserProfilePatch`、`hasActualEmailChange` 等业务 mapper。
8. Mutation 参数必须满足生成 Request DTO，Form Values 不得直接越过 mapper。

Admin Users 当前有四个 `useForm` 调用点：创建、编辑、重置密码、状态。删除、批量删除、批量状态等交互如未使用 Zod Form Schema，不强制机械创建表单 Schema；如 API body 有复杂输入或确实需要运行时校验，再使用生成 Schema。

### 7.5 Account Sessions

Sessions 主要使用生成的 Session / 参数类型，没有发现独立 RHF 表单 Schema。不为简单撤销操作机械创建 Form Schema。未来增加批量撤销或筛选输入时，按实际需求使用生成类型与 Schema。

### 7.6 未来 Media

OpenAPI 已包含 Media API，但 Console 尚无独立 Media Feature。未来 Media 必须直接使用生成的 Media、UploadMediaBody、MediaListItem 类型与对应 Zod Schema。

File / Blob、multipart、MIME、文件大小和浏览器 File 可用性属于特殊边界。API 字段结构使用生成 Schema；浏览器文件预检、文件内容读取和 UI 选择规则保留在 Media Feature / Shared Validation。不能假设 OpenAPI binary 自动等价于浏览器 File 约束。

### 7.7 未来 Settings

当前 Settings 类型与更新 Body 较宽泛，包含 unknown / Record<string, unknown>。后端没有提供稳定设置组 Schema 前，前端不能伪造完整强类型契约。先记录为 OpenAPI 质量缺口；未来按稳定设置组补齐后端契约，再由 Orval 生成。动态性只允许存在于明确字段。

### 7.8 API Response Runtime Validation 与 Query Parameter

全局盘点不只覆盖表单 Schema，还必须覆盖 Feature 中手写的 API Response 类型守卫、unknown 数据校验和查询参数校验。

1. 检查 src/features/auth/api/auth-api.ts 中现有的 isAuthUser 运行时类型守卫，评估用生成的 User / UserResponse Zod Schema 替代其重复结构检查。
2. 若生成 Schema 能准确覆盖 User 结构，基础字段验证应复用生成 Schema；Auth 专属的身份状态、Session 处理或错误语义仍留在 Auth 层。
3. 不得为了减少代码而删除必要的 unknown 边界校验；只有输入确实来自可信且已类型化的内部 API 调用时，才可考虑不再重复 parse。
4. 盘点各 Route 对 search params 的校验。Search Params 是前端导航状态，不是 API DTO；但当它镜像后端 query parameter 的枚举、范围或格式时，应优先引用生成类型 / Schema 或从其派生，避免重复维护同一组 API 约束。
5. API Query Parameter 的请求类型仍以 Orval 生成类型为准；Route 可额外定义默认值、URL 规范化和前端导航容错规则。
6. 上述盘点在 Phase 4 逐项落地并进入 Phase 5 验收。当前已确认的迁移点：Auth 的 `isAuthUser` 守卫评估复用生成 `User` / `UserResponse` Schema；Users 路由的 `ListAdminUsersStatus` 通过 `#/integrations/api` 公共入口获取；Sessions 路由的 `sortBy` / `sortOrder` 从生成的 `ListCurrentUserSessionsParams` 相关类型派生，保留路由默认值与规范化规则。

## 8. Shared Validation 规则

保留 src/lib/validation 作为跨 Feature 共享验证目录。

### 8.1 Password

保留 PASSWORD_MIN_LENGTH、PASSWORD_MAX_BYTES、PASSWORD_CHARACTER_PATTERN 等共享常量，并将当前 `createPasswordSchema` 重构为可组合的“新密码附加规则”与“已有密码登录规则”：

| 场景           | 规则来源                                                             |
| -------------- | -------------------------------------------------------------------- |
| 登录           | LoginAdminBody Schema + 非空 / UTF-8 byte 上限；不套用新密码强度规则 |
| 注册           | RegisterUserBody Schema + 共享新密码规则                             |
| 当前用户改密   | ChangeCurrentUserPasswordBody Schema + 共享新密码规则                |
| 管理员创建用户 | CreateAdminUserBody Schema + 共享新密码规则                          |
| 管理员重置密码 | ResetAdminUserPasswordBody Schema + 共享新密码规则                   |

`createPasswordSchema` 当前同时声明 minLength、pattern、空白和 UTF-8 byte 规则。迁移后不得把它与完整生成字段 Schema 直接叠加造成重复约束；应拆分为可组合的共享附加规则（UTF-8 byte、字符集/空白及统一消息），API Schema 已覆盖的基础约束由生成产物负责。登录必须使用独立的 `createExistingPasswordSchema` 或等价 helper，只做非空与 UTF-8 byte 上限。

UTF-8 字节数不能用 JavaScript string.length 或 OpenAPI maxLength 等价替代。生成 Schema 无法表达 byte length 时，必须由共享校验补充，并覆盖 ASCII 边界与多字节输入测试。

### 8.2 Nickname

保留 `USER_NICKNAME_MIN_LENGTH`、`USER_NICKNAME_MAX_LENGTH`、`USER_NICKNAME_PATTERN` 作为共享常量来源，但将昵称校验按生成 Schema 与共享附加规则组合，避免与已生成的约束重复：

- `UpdateCurrentUserBody`、`CreateAdminUserBody`、`UpdateAdminUserProfileBody` 的 OpenAPI 已声明 `minLength: 2 / maxLength: 20`，长度约束由生成 Schema 负责，Feature 与 Shared Validation 不再重复声明 min/max。
- Shared Validation 提供可组合的昵称附加规则（`trim` 与 `USER_NICKNAME_PATTERN` 字符格式约束），在生成 Schema 之上通过统一的 refine / 包装 helper 应用；`createUserNicknameSchema` 应相应重构或拆分，保留精确的 i18n 错误消息。
- `RegisterUserBody` 当前 OpenAPI 未声明 nickname 约束；在 Backend 补齐前，该接口的昵称长度与 pattern 逐字段登记为 Shared Validation 临时例外，待 OpenAPI 补齐并重新生成后移除重复长度检查。
- Zod 4 字符串长度按 Unicode code point 计数，已与 Backend `Array.from` 语义核对一致；仍需测试区分 UTF-16 code unit、Unicode code point、UTF-8 byte 和 grapheme cluster，共享规则不能无证据改变后端行为。
- Phase 3 验收必须确认：已声明 min/max 的接口不重复声明长度约束，仅有 OpenAPI 无法表达的 trim / pattern 由共享规则补充。

### 8.3 Avatar / Media File

avatar-file.ts 提供 MIME、扩展名和大小的前端预检，不应强行塞入 Orval API Schema。若后端有明确限制，记录契约来源并验证前端范围；若仅是 UX 预检，标记为前端附加规则。

## 9. OpenAPI 契约质量审查

Orval 不能修复不完整或错误的 OpenAPI。正式迁移前必须核对：

| 领域                 | 当前关注点                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| Login                | email、password required / minLength / maxLength；description 不是运行时校验                                |
| Register             | email format / maxLength、nickname 规则、password pattern / minLength                                       |
| Admin Create User    | email / nickname / password 的运行时约束是否完整反映；status 在 DTO 中可选，表单默认值不能改变 API 可选语义 |
| Admin Update Profile | `minProperties: 1` 至少一个字段、email/nickname 可选及格式；Orval Zod 是否保留该语义                        |
| Admin Status         | status 枚举与 required / optional 语义                                                                      |
| Current User Update  | 当前生成 UpdateCurrentUserBody 仅含 nickname；Change Email 是否有契约                                       |
| Change Password      | currentPassword / newPassword 约束与 UTF-8 字节规则                                                         |
| Settings             | 稳定设置组的请求 / 响应结构，目前宽泛 unknown                                                               |
| Media Upload         | multipart file、access、大小与 MIME 语义                                                                    |
| Response             | optional / nullable、日期、枚举、分页和 envelope                                                            |
| Error                | 错误响应 schema / details；未声明结构继续视为 unknown                                                       |

处理原则：

1. 前端只记录差异，不自行改写后端契约。
2. 契约错误由 Backend 修正并重新同步 OpenAPI 快照。
3. description 仅用于文档，不自动视为运行时约束。
4. maxLength 不能代替 UTF-8 byte length。
5. optional 与 nullable 必须分别测试。
6. additionalProperties、oneOf、anyOf、allOf、format、pattern、default、readOnly / writeOnly 等关键字必须验证 Orval 8.53.0 的行为。
7. 不支持或语义丢失的结构必须显式记录，不得静默生成弱化 Schema。

本次已确认的具体差异与处理决定：

- `LoginAdminBody` 的 OpenAPI `email` 是普通字符串，后端运行时 trim、min(1)、max(254)，不要求邮箱格式；登录表单额外保留 `z.email()` UX 校验。
- `LoginAdminBody.password` 的契约弱于注册密码：登录仅非空并受 24 UTF-8 byte 上限约束；description 中的 byte 规则不是 Orval 可生成的 `maxLength`。
- `RegisterUserBody` 的 email、nickname 当前 OpenAPI 未表达后端运行时的完整格式/长度/pattern 约束。优先由 Backend 补齐 OpenAPI；若短期不能补齐，逐字段登记 Shared Validation 例外，并将其视为未完成的契约债务。
- 昵称 OpenAPI 已有 minLength 2 / maxLength 20；Zod 4 字符串长度按 Unicode code point 计数，与 Backend `Array.from` 计数一致。但 trim 和 `USER_NICKNAME_PATTERN` 仍需 Shared Validation 补充。
- 可写密码的 24 UTF-8 byte 上限无法由 OpenAPI `maxLength` 表达，必须保留 Shared Validation byte 检查。
- `UpdateAdminUserProfileBody` 的 OpenAPI `minProperties: 1` 对应生成 TypeScript 的交叉联合语义；Orval Zod 是否保留“至少一个字段”必须由 Phase 1 实测，丢失时采用明确的 Patch Schema helper 补足。
- `UpdateCurrentUserBody` 仅接受 nickname；Change Email 当前没有后端契约，且 UI 只显示 Demo 提示。
- `CreateAdminUserBody.status` 是可选字段。表单默认值通过 RHF `defaultValues` 提供，不得为了填默认值而篡改 API Schema 的 optional 语义。

## 10. 类型一致性与运行时契约测试

### 10.1 生成一致性

扩展 api:check，检查 Axios / TypeScript 和 Zod 两套产物；检查新增、缺失、变化、多余文件；保证输出目录互不清理；检查只写临时目录。

### 10.2 TypeScript 类型一致性

使用现有 Vitest 类型断言能力（例如 expectTypeOf）检查生成 Zod 的 z.infer 与对应 Orval TypeScript Model 的双向兼容或精确类型关系。

覆盖 required / optional、nullable、enum / literal、union / intersection、additionalProperties，以及 Request DTO mapper 返回值。

不得只做单向赋值检查；不得把 unknown、any 或宽泛 string 当成“类型相等”。生成器无法精确表达的模型必须列入例外清单。

### 10.3 运行时契约测试

对生成 Schema 建立 Vitest 测试，覆盖：

- required / optional / nullable。
- enum 合法值与非法值。
- 字符串 minLength / maxLength / pattern / format。
- number minimum / maximum / integer。
- 数组 minItems / maxItems / uniqueItems（契约声明时）。
- additionalProperties。
- oneOf / anyOf / allOf。
- Patch 至少一个字段的约束。
- date-time / UUID 等 format。
- multipart / File / Blob 特殊 Schema。

优先从 OpenAPI Schema 自动枚举边界或生成 fixture，避免人工维护第二套业务规则。生成器无法表达的语义用明确契约测试补足。

### 10.4 Feature Schema 测试

继续覆盖 confirmPassword、跨字段条件、前端额外字段、共享密码和昵称规则、i18n 错误映射、mapper 不携带额外字段、登录不误用注册密码强度、Feature 不放宽 API 基础约束。

### 10.5 架构边界与重复定义检查

硬门禁只包含可稳定验证的规则：

- 除对应 Feature 的 `api/` 适配层和测试文件外，Feature 的其余生产代码（components、pages、schemas、lib、hooks、utils 等）以及 `src/routes` 禁止深层导入 `integrations/api/generated`（含模型、枚举、请求函数）或 `generated-zod`；统一从 `#/integrations/api` 获取类型、枚举和 Schema。
- 生成 API 请求函数及所需 DTO 类型只允许在 Feature 的 `api/` 适配层直接导入；Feature 其他生产代码不得直接导入生成目录；API 适配层需要 Schema 时同样从 `#/integrations/api` 获取，不得深层导入 `generated-zod`。
- 生成目录由 `api:check` 做逐文件一致性检查；`.prettierignore` 忽略生成目录，禁止通过格式化命令改写生成产物。
- 为上述导入规则建立 Architecture Guard 正向与反向 fixtures，覆盖 components、pages、schemas、lib、hooks、utils、routes 及合法的 Feature `api/` 适配层导入。

以下属于代码审查约定，不作为高误报的 AST / 正则硬门禁：

- Feature Schema 应基于生成 API Schema 派生，不重复定义 API 基础字段约束。
- 允许 Form Values、View Model、UI Props、前端附加字段和业务规则。
- Shared Validation 只补充 OpenAPI 无法准确表达或跨 Feature 共用的规则。

不得禁止 Feature 中所有 type/interface，也不得用简单正则匹配 `z.string()` / `.min()` 就判定重复 DTO 或重复校验。此类约定通过 PoC、测试和 Code Review 落实。

## 11. 自动化命令与质量门禁

| 命令         | 职责                                                 |
| ------------ | ---------------------------------------------------- |
| api:generate | 同步生成 Axios / TypeScript 与 Zod                   |
| api:check    | 临时重生成并比对全部产物                             |
| typecheck    | 检查应用类型及 Zod infer / Orval Model 类型关系      |
| test         | 运行全部 Vitest，包含 API 契约与 Feature Schema 测试 |
| check        | format、lint、typecheck、test、api:check             |
| check:full   | check + build                                        |

不新增 `api:typecheck` / `api:test` 包装命令：现有 `pnpm check` 已执行 `typecheck` 与完整 `test`，契约类型断言和运行时测试直接纳入现有 tsc / Vitest 范围，避免重复执行同一套检查。当前未发现根目录现成 CI 工作流；本计划不假定远端 CI 已存在，至少要求本地 `pnpm check` 执行完整契约门禁。

## 12. 实施阶段与顺序

### Phase 0：契约基线复核

- 固定 OpenAPI 快照来源、版本、哈希和后端对应提交。
- 复核第 9 节契约缺口。
- 确认 Console 登录调用 `loginAdmin` / `POST /api/v1/admin/auth/login`，登录表单使用 `LoginAdminBody`。
- 将 Change Email 记录为当前 UI Demo，不作为本次迁移范围或阻塞项。
- 确认管理员角色修改 API 已由 Backend `410bb4d` 移除，本计划不再包含角色修改 Schema / 表单。
- 核对 `RegisterUserBody`、`CreateAdminUserBody` 的 email / nickname 运行时约束与 OpenAPI 差异；向 Backend 提出补齐真实约束的契约事项。未补齐前，相关字段只能以明确登记的 Shared Validation 例外处理，不得声称已由 OpenAPI 完整覆盖。
- 核对 `LoginAdminBody` 的 email 普通字符串契约与前端 `z.email()` UX 校验差异；确认密码只需非空与 24 UTF-8 byte 上限。
- 确认 nickname 的 min/max 与 Unicode code point 语义，并登记 trim / pattern 仍由 Shared Validation 补充。
- 确认密码 24 UTF-8 byte 上限不能用 OpenAPI maxLength 替代。
- 确认 `UpdateAdminUserProfileBody` 的 `minProperties: 1` 和 `CreateAdminUserBody.status` optional 语义。
- 整理 Phase 1 待验证的 Orval 8.53.0 / OpenAPI 3.1 关键字清单（optional / nullable / minProperties / oneOf / anyOf / allOf / additionalProperties / format / pattern / multipart 等）；本阶段不做正式生成实验。
- 后端契约问题形成清单，明确哪些需要 Backend 单独变更和重新同步快照；本计划不擅自修改 Backend。

验收：快照哈希与后端提交可追溯；登录、注册、密码、昵称、Patch 和 optional 字段语义均有明确结论；不把 description 误当运行时约束；不虚构 DTO；Backend 契约待办有责任方与处理方式。

### Phase 1：Orval Zod 隔离实验

- 创建独立 Zod Orval 配置。
- 对当前 OpenAPI 快照真实生成。
- 验证 Zod 4、reusable schema、命名、引用、optional / nullable、union / intersection、format、pattern、additionalProperties、multipart。
- 专门验证 `UpdateAdminUserProfileBody` 的 `minProperties: 1` 是否在生成 Zod Schema 中保留；若丢失，设计并测试专用 Patch Schema helper，确保空对象失败、仅 email 或仅 nickname 成功。
- 验证 Zod 产物在临时目录生成时的相对 import 路径；如路径随输出目录变化，参考现有 `check-api-generated.mjs` 的归一化方式处理，不能因此误报生成文件不一致。
- 验证与 clean: true 的 Axios 目录完全隔离。
- 连续运行两次检查稳定性。
- 在临时目录验证，不污染工作区。

验收：Zod 生成成功；Axios 产物未变化或删除；覆盖所需 components / request models；Patch 至少一个字段的运行时语义有测试证明；临时目录路径归一化可靠；不兼容语义有记录。

### Phase 2：双产物生成与公共入口

- 固化独立 Zod 配置和目标目录。
- api:generate 统一双生成流程。
- api:check 扩展为双目录临时生成比对。
- 建立 integrations/api 公共导出入口。
- 补充生成目录忽略、类型检查和 Architecture Guard 规则。
- 不改现有 Axios API 调用行为。

验收：可重复生成；清理隔离测试通过；Feature 通过稳定入口引用 API Type / Schema；生成文件不手改。

### Phase 3：共享验证与 Feature Schema 基础适配

- 盘点 password、nickname、avatar-file 与 OpenAPI 约束。
- 明确登录、注册、改密等场景的共享规则策略。
- 设计可复用的 API Schema 字段组合 helper，明确将 optional API 字段用于必填表单时的写法；例如 `UpdateCurrentUserBody.nickname` 在 API DTO 中保持 optional，但 Profile 表单字段可以通过统一 `requireApiField` helper 派生为 required。helper 只移除字段的 optional 包装，不得擅自移除 nullable 或其他基础约束，并以类型与运行时测试验证。
- `CreateAdminUserBody.status` 保持 API optional；表单初始状态由 RHF `defaultValues` 提供。若表单提交时确实要求该字段，使用表单层派生 Schema 处理，不得修改生成的 API Schema。
- 做 i18n 错误映射 PoC：至少比较 RHF resolver 包装层与 Zod 4 error customization 两种方案。已核实 Zod 4.6.7 的 `safeParse()` 返回 issue 不含 `input`（`input` 只在 schema error 自定义回调参数中可用），因此 resolver 包装层必须在闭包中捕获本次原始 form values 并按 `path` 取值，与 `issue.code` 等组合映射；不得依赖 resolver 层不可见的 `issue.input`。优先选择不污染生成 Schema、能保留字段级 missing / invalid / tooLong / whitespace / type 差异的方案。
- PoC 必须覆盖登录、注册、昵称、密码和 Admin User 表单现有精确错误文案；覆盖空字符串、错误格式、超长、多字节、空白、错误类型、嵌套路径和跨字段错误；证明错误映射不改变 `safeParse` 的通过/失败结果。
- 选定错误呈现方案前，不得开始任何 Feature Schema 迁移。
- 将 `createPasswordSchema` 拆为生成 API Schema 与 Shared Validation 可组合的附加规则，避免重复声明生成 Schema 已覆盖的 min/max/pattern；新增独立已有密码 helper。
- 建立表单值到 API DTO 的 mapper 约定和测试。

验收：密码和昵称只有一个共享事实来源；API 基础约束不被放宽；i18n 错误映射 PoC 与现有精确消息回归测试通过；optional API 字段转 required Form Field 有统一 helper 和测试；默认值不改变 API optional 语义；Form Values 与 API DTO 分离。

### Phase 4：迁移现有 Feature

建议顺序：

1. Auth：登录使用 LoginAdminBody；注册使用 RegisterUserBody；保留登录 UX 邮箱格式提示与登录/注册密码策略差异；评估将 `auth-api.ts` 的 `isAuthUser` 改用生成 `User` / `UserResponse` Schema（保留 `InvalidAuthUserResponseError` 与 401 / `AUTH_REQUIRED` 语义）。
2. Account Profile：迁移昵称编辑和 inline Schema；API nickname optional 与表单 required 分离；昵称附加规则按 8.2 与生成 Schema 组合。
3. Account Security：只迁移 Change Password；Change Email Demo 保持原状，不等待虚构接口。
4. Admin Users：迁移创建、编辑、状态、重置密码；不包含已删除的角色修改能力；Users 路由 search 参数中的 `ListAdminUsersStatus` 改从 `#/integrations/api` 公共入口获取，不再深层导入生成目录。
5. Account Sessions：确认无表单 Schema 迁移需求；统一生成类型导入边界；Sessions 路由的 `sortBy` / `sortOrder` 等镜像后端 Query Parameter 的枚举从生成的 `ListCurrentUserSessionsParams` 相关类型派生，保留路由默认值、规范化与导航容错规则。
6. Media / Settings：按后端契约成熟度接入，不预先创建空 Feature。

每个 Feature 迁移保持 UI、交互、Mutation、Query Key、缓存失效和 API 调用行为不变，只调整类型与 Schema 来源、派生关系和必要 mapper。

验收：现有表单全部使用生成 API Schema 派生或有明确例外；没有重复 API DTO；提交值满足生成 Request Type；现有测试与交互回归通过。

### Phase 5：契约自动化测试与架构门禁

- 建立 generated Zod 与 TypeScript Model 类型一致性测试。
- 建立 OpenAPI 关键约束运行时测试。
- 建立 Feature Schema 组合与 mapper 测试。
- 扩展 Architecture Guard，强制执行 API 公共入口与深层导入边界，fixtures 覆盖 Feature 的 components / pages / schemas / lib / hooks / utils、`src/routes` 以及合法 Feature `api/` 适配层；重复 DTO / 重复字段约束由代码审查约定和针对性测试保障，不增加高误报 AST 规则。
- 确认 `api:check` 与契约测试由现有 `pnpm check` 覆盖（`api:check` 已在 check 中，契约测试纳入现有 `test` / `typecheck`），并对第 7.8 节的 Response Guard 与 Route Search Params 盘点给出结论与测试。
- 评估执行时间，避免重复测试。

验收：OpenAPI 变化导致产物变化时检查失败并提示更新命令；Schema 语义回归可被类型或运行时测试发现；深层导入违规可被 Architecture Guard 阻止；重复 DTO / 字段约束有明确 Code Review 约定和针对性测试；第 7.8 节的守卫与 search params 盘点结论有测试或书面记录；`pnpm check` 与 `check:full` 通过。

### Phase 6：规范收口

- 将确认后的强制规则写入 api-contract-conventions.md 与 code-organization.md。
- 更新 api-integration-architecture.md。
- 更新 docs/README.md 索引。
- 为未来 Media、Settings 记录接入模板与示例。
- 记录生成器兼容性例外和契约质量待办。

验收：文档与配置一致；新 Feature 可直接引用 API Type / Schema；不再依赖口头约定维护字段一致性。

## 13. 每个 Feature 的完成定义

- API Request / Response / Parameter 类型来自 Orval，例外有书面记录。
- API 基础 Zod Schema 来自 Orval。
- Feature Schema 只做派生、组合、前端字段扩展和业务规则。
- 共享规则只从 src/lib/validation 引用。
- Form Values 与 API DTO 分离。
- mapper 不输出前端额外字段。
- 生成类型与 Schema 对应关系有类型测试。
- 关键约束有运行时测试。
- 不存在重复 API DTO。
- 不改变原有 API 行为与 UI 交互。
- typecheck、相关 Vitest、lint 通过。

## 14. 风险与处理

| 风险                                    | 影响                       | 处理                                                                                            |
| --------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------- |
| Orval Zod 与 OpenAPI 3.1 语义不完全一致 | 约束丢失或类型差异         | Phase 1 验证关键字；不支持语义明确列例外并补测试                                                |
| clean: true 目录冲突                    | Zod 生成删除 Axios 产物    | 独立输出根目录并做隔离测试                                                                      |
| i18n 难以注入生成 Schema                | Feature 重写基础字段       | Phase 3 先做 resolver 包装（闭包捕获原始 values）与 Zod error customization PoC；未通过不得迁移 |
| 登录与注册密码规则不同                  | 合法旧密码被拒绝           | 分离登录策略和新密码策略                                                                        |
| UTF-8 字节长度无法由 maxLength 表达     | 前后端不一致               | Shared Validation 补充 byte-length 检查                                                         |
| Settings Schema 过宽                    | 类型与校验过宽泛           | 后端按稳定设置组补契约，不在前端伪造                                                            |
| 旧角色接口已删除                        | 计划误迁移不存在的能力     | 排除角色修改 Schema、表单和验收项                                                               |
| OpenAPI 未完整表达注册字段约束          | 生成 Schema 弱于后端运行时 | 优先补齐 Backend OpenAPI；暂时无法补齐时逐字段登记 Shared Validation 例外                       |
| minProperties 在 Zod 生成时丢失         | 空 Patch 被错误接受        | Phase 1 实测；必要时增加 Patch Schema helper 和运行时测试                                       |
| 临时生成路径改变 Zod import             | api:check 误报             | 规范化相对 import 路径并测试新增/缺失/变化文件                                                  |
| 可选 API 字段与必填表单字段混淆         | API 契约被前端表单改写     | 统一 required-field 派生 helper；表单默认值独立维护                                             |
| 类型测试过严                            | 合法生成差异阻塞开发       | 区分精确相等、双向兼容与有理由的例外                                                            |
| AST 规则误报                            | 正常 Form Schema 被禁止    | 使用目录边界和正反向 fixtures                                                                   |
| 一次迁移过大                            | 回归风险高                 | 分阶段迁移、逐 Feature 验收                                                                     |

## 15. 回滚策略

- Phase 1 / 2 可独立回滚 Zod 配置、生成目录和脚本，不影响现有 Axios Orval。
- Feature 迁移按模块提交，单个 Feature 可独立回退。
- 不在迁移时同时修改后端 API 行为。
- 不允许通过删除 api:check、跳过类型测试或放宽 Schema 解决失败。
- 若生成器无法准确表达某个 OpenAPI 结构，先冻结该结构迁移，记录例外并补测试，再决定修复后端契约还是调整生成策略。

## 16. 最终 Definition of Done

1. OpenAPI 是唯一 API 数据契约来源。
2. Orval 同时生成 TypeScript API 类型和 Zod API Schema。
3. Axios 与 Zod 生成目录完全隔离。
4. 所有现有 Feature 不再复制后端 API Request / Response DTO；暂时无法从 OpenAPI 表达的真实运行时约束均有逐字段例外记录。
5. 所有 API 表单 Schema 基于生成 Schema 派生，例外有明确记录。
6. Shared Validation 只维护跨 Feature 共享且不能由 OpenAPI 直接表达的业务规则。
7. API Request DTO 与 Form Values 明确分离。
8. 生成一致性、类型一致性、运行时契约和 API 导入边界均有自动化检查；不以高误报 AST 规则强制判断业务 Schema 是否重复。
9. pnpm check / pnpm check:full 通过。
10. 现有页面、表单、API 调用和交互没有非计划变化。
11. i18n 错误映射 PoC、required-field 派生 helper、Patch helper（若需要）均有测试覆盖；API 集成架构、契约规范和代码组织规范已更新。
12. Media / Settings 等未来模块直接遵循同一规则，不创建平行 API Schema 体系。

## 17. 实施结果与审查记录

用户已批准并按 Phase 0 至 Phase 6 完成实施。

- Orval 双产物：`orval.config.ts` + `orval.zod.config.ts`，输出 `generated`（79 文件）与 `generated-zod`（`zod.ts`）；`api:generate` / `api:check` 覆盖两套产物并完成双向隔离测试。
- 公共入口与边界：建立 `src/integrations/api/index.ts`、Schema 组合 helper 与生成目录深层导入 Architecture Guard 规则及 fixtures。
- 共享校验与 Feature 迁移：完成 password/nickname 组合 helper、i18n 表单错误映射 resolver、Auth / Account / Admin Users Schema 与组件 resolver 迁移、Route Search Params 生成枚举派生及 Auth `isAuthUser` 生成 Schema 校验。
- 契约测试与文档：新增类型一致性、运行时契约、Feature Schema 测试；更新 `api-contract-conventions.md`、`code-organization.md`、`api-integration-architecture.md` 与 `docs/README.md`。
- 验证：`pnpm check`（83 个测试文件 / 594 个测试，含格式、Lint、Typecheck、Test、api:check）及 `pnpm check:full`（含生产构建）通过。

审批前门禁（以下为历史流程要求）：

用户明确批准前：

- 不修改源代码。
- 不修改 Orval 配置或 package.json。
- 不安装依赖。
- 不生成或提交正式 Zod 文件。
- 不修改 OpenAPI 快照。
- 不迁移 Feature。
- 不修改现有架构规范文档。

用户批准后，仍按 Phase 0 至 Phase 6 分阶段实施；每一阶段先核对当时项目实际状态，完成后运行相应检查并报告 Git Diff。
