# API 契约与运行时校验一致性统一实施计划

> 文档类型：实施计划（已实施，2026-12-17）
>
> 目标项目：E:\full-stack\console
>
> 配套后端：E:\full-stack\backend
>
> 基线分支：development
>
> 基线提交：Console `9d543ff`（当前工作区包含前序 API 契约统一计划未提交改动）；Backend `410bb4d`
>
> 基线日期：2026-12-17
>
> 关联规范：[API 契约规范](../standards/api-contract-conventions.md)、[API 集成总体架构](../architecture/api-integration-architecture.md)、[代码组织与测试规范](../standards/code-organization.md)、[前端总体架构](../architecture/frontend-architecture.md)
>
> 前置计划：[全局 API Schema 与数据契约统一计划](./global-api-schema-and-data-contract-unification-plan.md)

---

## 1. 背景与目标

### 1.1 前置计划的成果与遗留问题

前序计划已完成 Orval 双产物生成、公共契约入口、共享校验组合 helper、i18n 表单错误映射、架构守卫和契约测试等基础设施。进一步逐个对照 Backend 运行时校验、Backend OpenAPI 描述和 Console Feature Schema 后，发现仍有三类遗留问题：

1. **Backend OpenAPI 描述与运行时 Zod 校验不一致**：部分字段运行时已经有规则，但 OpenAPI 只声明为普通类型或缺少部分关键字，导致 Console 生成 Schema 弱于真实后端行为。
2. **Console Feature Schema 仍在整字段替换生成结果**：`RegisterUserBody` 的 `email` 和 `nickname` 因 OpenAPI 缺少约束，在 `register-schema.ts` 中被前端手写 Schema 完全替换，未来后端契约更新时存在规则漂移风险。
3. **OpenAPI/Orval 无法表达的规则缺少统一归档**：密码 24 UTF-8 字节上限、trim/域名转小写、Unicode 昵称 pattern、大小写不敏感去重、媒体文件内容与大小限制、Settings 动态结构等规则分散在运行时或前端，需要明确归属、测试和文档，而不是继续隐式重复。

### 1.2 本次目标

1. **凡是 OpenAPI 能表达的运行时规则，必须写进 Backend OpenAPI**，并与运行时 Zod 校验、Console 生成 Schema 保持一致。
2. **Console Feature Schema 禁止整字段替换生成的 API 字段**：已有字段必须从生成 Schema 的 `shape` 出发进行 `pipe` / `refine` / `unwrap`；只有纯前端新增字段才通过 `extend` 添加。
3. **删除注册表单的临时整字段覆盖**：Backend 补齐 `RegisterUserBody` 的 email/nickname 约束后，重新生成并简化 Console Register Schema，同时移除 Register 专用的完整昵称 fallback。
4. **建立明确的例外清单**：对 OpenAPI/JSON Schema 无法表达或 Orval 生成器无法准确表达的规则，逐项记录归属（Backend 运行时 / Console Shared Validation / 生成器 helper）、测试位置和待办，不再让规则静默漂移。
5. **补齐跨端契约测试**：Backend 增加 OpenAPI 输出断言测试；Console 更新生成 Schema 的类型与运行时契约测试、Feature 基础约束保留测试。
6. **保持已有行为稳定**：不改变既有接口路径、方法、状态码、认证/CSRF 流程、响应结构和业务语义；涉及产品策略的头像大小上限按 D-002 统一为 2 MiB 并在 Backend 服务端执行。
7. **同步文档与基线**：更新 OpenAPI 快照哈希/后端提交记录、契约规范、架构说明、后端 API 文档和计划索引。

## 2. 范围与非目标

### 2.1 本次范围

| 类别                         | 内容                                                                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend OpenAPI 对齐         | 补齐 `RegisterUserBody`、登录请求体等字段的可表达约束；修复媒体查询参数 nullable 偏差；补充 multipart/Settings/媒体字段的契约描述或明确例外；增加 Backend OpenAPI 输出契约测试 |
| Backend 运行时（已确认决策） | 按 D-002 为头像上传增加独立的 2 MiB 服务端限制并补充测试；普通媒体上传限制保持不变；其他运行时行为不在本计划改变                                                               |
| Console 契约同步             | 从 Backend `/api/v1/openapi.json` 重新同步快照，运行 `pnpm api:generate`，审查生成差异，更新契约测试                                                                           |
| Console Feature Schema 收口  | 清理 Register `email`/`nickname` 整字段替换；收敛共享昵称 helper；保留并验证密码字节上限、昵称 pattern 等不可表达规则的 base-preserving 组合                                   |
| 自动化门禁                   | Backend OpenAPI 契约测试；Console 生成 Schema 类型/运行时契约测试、Feature 基础约束保留测试、`api:check`、`pnpm check`、`pnpm check:full`                                      |
| 文档与索引                   | 更新 Console API 契约规范/架构文档/当前 API 映射、Backend README 或相关 API 文档、计划索引与修订记录                                                                           |

### 2.2 明确不做

- 不重写 Backend 业务逻辑、数据库 schema、认证/CSRF 流程或响应格式。
- 不为了前端生成器而放宽或虚构 Backend 运行时校验。
- 不将 OpenAPI 无法表达的限制伪装成 JSON Schema 约束（例如用 `maxLength` 冒充 UTF-8 字节上限）。
- 不在本计划中实现完整 Settings 分组强类型契约；该项保留为后续独立计划，本计划只记录并测试当前宽泛契约的例外。
- 不新增 Console Media/Settings 页面或业务功能；只处理契约、校验、测试和文档。
- 不在本计划中解决所有前端 UI 交互或状态管理问题。
- 不手工修改 `src/integrations/api/generated`、`src/integrations/api/generated-zod` 或 `openapi/backend.openapi.json`。
- 未获得用户明确批准前，不修改任何源代码、配置、OpenAPI 或生成文件。

## 3. 契约分类与统一原则

后续所有字段按四类处理，禁止混用：

| 类别                              | 定义                                                                                                  | 处理方式                                                                                                         | 示例                                                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| A. OpenAPI 可表达                 | JSON Schema/OpenAPI 能准确表达的 required、enum、format、min/max、pattern、数组边界、minProperties 等 | Backend 写入 OpenAPI，运行时与 OpenAPI 保持同值；Console 从生成 Schema 继承，不再手写覆盖                        | 注册 email 格式/长度、注册昵称长度、登录 email 非空/最大长度、UUID、枚举、状态枚举                                           |
| B. OpenAPI 无法表达或工具链不支持 | trim/大小写转换、UTF-8 字节长度、Unicode 正则 flags、大小写不敏感唯一性、动态请求体等                 | 由 Backend 运行时作为权威；Console `src/lib/validation` 维护可组合共享规则或明确例外；文档记录来源、责任方与测试 | 昵称 pattern 与 trim、密码 24 UTF-8 字节上限、域名转小写、批量 ID 忽略大小写去重、Settings 动态结构                          |
| C. 纯前端表单/交互规则            | 不属于 API DTO 的字段或 UX 附加校验                                                                   | 由 Feature Schema 或 Feature 组件维护，可基于生成字段追加，但不得替换生成字段                                    | `confirmPassword`、两次密码一致、登录邮箱 `z.email()` UX 提示、前端文件选择预检                                              |
| D. Orval 生成器限制               | OpenAPI 已声明但 Orval 当前版本生成结果语义有差异                                                     | Console 使用明确的组合 helper/补丁并记录例外；不修改生成文件                                                     | `UpdateAdminUserProfileBody` 的 `minProperties` 丢失、multipart `Blob`/`File` 类型差异、带 default 查询参数的 `z.input` 差异 |

### 3.1 字段组合硬规则

1. 修改生成已有的 API 字段时，必须从 ` GeneratedSchema.shape.field` 出发，使用 `pipe`、`refine`、`unwrap` 或 helper 组合，禁止用全新的 `z.string()` / `z.email()` 完整替代 `shape.field`。
2. 只有纯前端新增字段（如 `confirmPassword`）才直接通过 `.extend` 添加。
3. Feature Schema 测试必须包含“生成基础约束仍然生效”的反向断言，防止后续覆盖或宽松组合把生成规则删掉。
4. OpenAPI 补齐 Register 约束后，删除 `createUserNicknameSchema` 这类仅因生成缺失而存在的完整 fallback；共享校验只保留 OpenAPI 无法表达的附加规则。

## 4. 现状盘点与目标处理

### 4.1 Backend 运行时与 OpenAPI 差异

| 接口 / 字段                                                             | 当前运行时规则                                                                    | 当前 OpenAPI 现状                                                                  | 目标处理                                                                                                                           |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `POST /user/auth/register` `email`                                      | trim、最大 254、email 格式、域名转小写                                            | 普通 `string`                                                                      | **OpenAPI 补齐 `format: email`、`maxLength: 254`；trim/域名转小写作为 Backend 归一化记录**                                         |
| `POST /user/auth/register` `nickname`                                   | trim、2-20 Unicode code point、昵称 pattern                                       | 普通 `string`                                                                      | **OpenAPI 补齐 `minLength: 2`、`maxLength: 20` 和 description，不写 pattern（D-001）；Console 共享校验定义字符规则**               |
| `POST /user/auth/login`、`POST /admin/auth/login` `email`               | trim、`min(1)`、`max(254)`，不要求邮箱格式                                        | 普通 `string`                                                                      | **OpenAPI 补齐 `minLength: 1`、`maxLength: 254`，不添加 email format**                                                             |
| 登录密码                                                                | handler `min(1)`，Service 限制最多 24 UTF-8 字节                                  | `minLength: 1`，24 字节在 description                                              | **保留 B 类例外：Console 已有密码字节上限 helper**                                                                                 |
| 可写密码（注册、改密、管理员创建/重置）                                 | 至少 8 码点、24 UTF-8 字节、空白与字符集 pattern                                  | `minLength: 8` + pattern，24 字节在 description                                    | **保持现状：24 字节由 Console Shared Validation 补；除非后续 OpenAPI 支持字节限制**                                                |
| `PATCH /admin/users/{id}` `nickname`、`nickname` 系列                   | trim、2-20 码点、昵称 pattern                                                     | 有 `minLength/maxLength`，无 pattern/trim                                          | **保留 B 类例外：补充 description，不写 pattern（D-001）；Console 共享校验定义字符规则，Backend 保留服务端校验**                   |
| `POST /admin/users` `status`                                            | 可选，缺省默认 `active`                                                           | 可选枚举，未声明 default                                                           | **D-003：暂不直接添加 `default`，先做 Orval 对比实验；仅在确认无负面影响后决定是否添加；Backend 运行时默认值继续保证**             |
| `PATCH /admin/users/bulk/status`、`POST /admin/users/bulk/delete` `ids` | 1-100 个 UUID；忽略大小写拒绝重复                                                 | `minItems/maxItems` + UUID + description，无 `uniqueItems`                         | **D-004：先验证 Orval 对 `uniqueItems: true` 的生成行为；确认无负面影响后补充该约束；忽略大小写重复继续由 Backend 运行时负责**     |
| `GET /media` `createdFrom` / `createdTo` / `minSize` / `maxSize`        | `z.coerce.number().int()...optional()`，非可空                                    | OpenAPI 生成为 `type: ["integer","null"]`，生成 Model 允许 `number \| null`        | **修复 Backend OpenAPI 参数 nullable 偏差，改为普通 optional integer；同步生成结果与测试**                                         |
| `GET /media` `originalName`、`GET /admin/users` `search` 等             | 运行时先 trim                                                                     | OpenAPI 只有长度约束，无 trim                                                      | **记录为 Backend 归一化例外；Console 路由/提交 mapper 保持显式 trim**                                                              |
| 头像上传 `POST /user/me/avatar`、`POST /admin/users/{id}/avatar`        | 只接受 `file`；图片类型限制；大小受媒体配置限制；文件内容校验                     | 只声明 binary `file`，无 `additionalProperties: false`、无大小/类型说明            | **D-002：Backend 增加独立头像上传上限 2 MiB 并在服务端校验，OpenAPI description 明确 2 MiB；普通媒体上限不变；Console 保持 2 MiB** |
| 媒体上传 `POST /media`                                                  | 扩展名/MIME/内容校验、文件名清理、分类型大小上限、`access` 默认 `public`          | binary `file` + 可选 `access`，无 `additionalProperties: false`、无默认值/限制说明 | **OpenAPI 补 `additionalProperties: false` 与文件限制说明；`access` 默认值暂不直接标注，按 D-003 先做 Orval 实验**                 |
| `PATCH /admin/settings/{target}` 与 Settings 响应                       | 单设置必须 `{ value, 不含其他字段 }`；分组为动态 key/value 对象；通过代码定义校验 | 请求体为 `additionalProperties: true` 宽泛对象，响应 `record<string, unknown>`     | **D-005：保留现有宽泛契约并记录例外与测试；本轮不设计完整分组 Schema，后续独立计划处理**                                           |
| `GET/HEAD /storage/{storage_key}`、`Range`                              | storage_key 按格式校验，非法返回 404；Range 按实际解析规则返回 206/416            | 普通 string + Range string 描述                                                    | **保持现状并记录为运行时权威规则，不在本计划虚构客户端 pattern**                                                                   |

### 4.2 Console Feature Schema 字段处理现状

| 文件 / 字段                                               | 当前做法                                                                                  | 是否保留生成 base | 本次目标                                                                        |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------- |
| `auth/schemas/register-schema.ts` `nickname`              | `createUserNicknameSchema` 完整重写                                                       | 否                | **删除整字段替换；改用生成 base + `createApiNicknameSchema` 附加 trim/pattern** |
| `auth/schemas/register-schema.ts` `email`                 | `z.email()` 完整替换                                                                      | 否                | **删除覆盖；使用生成 email base（Backend 补齐后自带格式与最大长度）**           |
| `auth/schemas/register-schema.ts` `password`              | 生成 base + 24 字节 refine                                                                | 是                | 保留                                                                            |
| `auth/schemas/login-schema.ts` `email`                    | 生成 base `.pipe(z.email())` UX 格式                                                      | 是                | 保留，并验证 Backend 补齐长度约束后 base 仍生效                                 |
| `auth/schemas/login-schema.ts` `password`                 | 生成 base + 24 字节 refine                                                                | 是                | 保留（登录不套用新密码强度）                                                    |
| `account/profile/schemas/profile-schemas.ts` `nickname`   | `requireApiField` + 生成 base trim/pattern 组合                                           | 是                | 保留；依赖生成的 min/max                                                        |
| `account/security/schemas/account-security-schemas.ts`    | 生成 base + 字节上限；`confirmPassword` 纯前端                                            | 是                | 保留；Change Email Demo 保持现状并记录例外                                      |
| `admin/users/schemas/user-schemas.ts` 创建/编辑/状态/重置 | 生成 base + 昵称/密码组合；`requireApiField` / `requireAtLeastOneApiField`                | 是                | 保留；补齐基础约束保留测试                                                      |
| `lib/validation/user-nickname.ts`                         | `createApiNicknameSchema` 基于 base 组合；`createUserNicknameSchema` 仅 Register fallback | 前者是，后者否    | **Register 契约补齐后删除完整 fallback，仅保留 base 组合 helper**               |
| `lib/validation/password.ts`                              | UTF-8 字节上限附加规则                                                                    | 是                | 保留并记录为 B 类例外                                                           |
| `lib/validation/avatar-file.ts`                           | 前端固定 MIME/扩展名/2 MiB 预检                                                           | 不涉及            | 保持 2 MiB，与 D-002 的 Backend 头像专用上限一致，并补齐边界测试与文档          |

### 4.3 已知 Orval 生成器差异

- `UpdateAdminUserProfileBody`：OpenAPI `minProperties` 未被生成 Zod 保留，已有 `requireAtLeastOneApiField` helper 与测试。
- multipart 文件：Zod 为 `z.instanceof(Blob)`，TypeScript Model 为 `Blob | File`，已有类型例外测试。
- 带 default 的 query 参数：input 类型可选，output 包含默认值；类型测试使用 `z.input`。
- 按 D-001，昵称 Unicode pattern 不写入 OpenAPI；OpenAPI 只声明类型、长度和 description，Console 共享校验定义字符规则，Backend 保留服务端运行时校验。

## 5. Phase 0 已确认决策与实施门禁

以下设计决策已确认（2026-12-17）：

### D-001：昵称字符规则与 OpenAPI Pattern

**决策：** OpenAPI 不直接声明昵称的 Unicode 正则表达式，仅声明昵称的数据类型、最小长度和最大长度。具体字符允许范围由 Console 共享校验模块负责定义，Backend 负责执行对应的服务端运行时校验。

**实施要求：**

1. OpenAPI 补充昵称的 `minLength`、`maxLength` 和描述。
2. Console 通过共享 Zod Schema 统一定义昵称字符规则。
3. Backend 保留对应的服务端字符校验，不允许仅依赖前端校验。
4. 前后端的字符范围和长度限制必须保持一致。

### D-002：头像上传大小上限

**决策：** 统一头像文件大小上限为 2 MiB（2 × 1024 × 1024 字节）。Backend 增加明确的头像专用大小限制，不再直接依赖通用媒体上传的默认大小限制。

**实施要求：**

1. Backend 增加独立的头像上传大小限制，明确设置为 2 MiB，并在服务端执行校验。
2. Console 头像上传限制同步保持为 2 MiB。
3. 普通媒体上传继续使用原有大小限制，不因头像限制而受到影响。
4. OpenAPI 明确描述头像上传的大小上限。
5. Backend 必须在服务端执行文件大小校验，不能仅依赖前端限制。

### D-003：OpenAPI Default 标注

**涉及字段：** `CreateAdminUserBody.status`、`UploadMediaBody.access`

**决策：** 暂不直接添加 OpenAPI `default` 标注，先验证 Orval 对相关字段的生成行为；只有确认生成结果符合预期后，才决定是否正式添加。

**实施要求：**

1. 分别为两个字段添加临时测试用例，对比添加和不添加 `default` 时的 Orval 生成结果。
2. 检查 TypeScript 类型、请求参数及默认值处理是否发生变化。
3. 只有在确认生成结果符合预期后，才决定是否正式添加。
4. 后端实际默认值必须由 Backend 实现保证，不能仅依赖 OpenAPI 标注。

### D-004：批量 IDs 唯一性约束

**涉及字段：** 批量操作请求中的 `ids` 数组。

**决策：** 先验证 Orval 对 OpenAPI `uniqueItems: true` 的生成行为；若不影响现有生成结果，则在 OpenAPI 中补充该约束。

**实施要求：**

1. 验证添加 `uniqueItems: true` 前后的 Orval 生成结果，确认不会引入不必要的类型变化或请求调用问题。
2. 验证通过后，在相关 `ids` 数组 Schema 中添加 `uniqueItems: true`。
3. Backend 继续负责运行时重复校验。
4. 对于忽略大小写的重复 ID 判断，仍由 Backend 负责，不能依赖 `uniqueItems: true`，因为该约束本身不提供忽略大小写的比较语义。

### D-005：Settings 动态契约

**决策：** 本轮不设计完整的 Settings 分组 Schema，不强行将动态设置结构转换为静态契约；保留现有 Settings API 契约，在契约文档中记录例外，后续单独制定 Settings 动态契约设计方案。

### 5.1 Phase 0 任务

1. 记录当前 Console/Backend commit、OpenAPI 快照 SHA-256（当前 `6f8b71f92e180d14909721587b255443f9317d7f66dbb984fddbddb0bc2098ba`）、生成文件数量和基线检查结果。
2. 确认前序 API 契约统一计划的未提交改动是否需要先提交/冻结，避免本次 Backend 快照变更混入无关 diff。
3. 实施前按 D-003、D-004 分别完成 Orval 临时对比实验，记录字段的临时测试用例与生成结果差异，再决定是否将 `default` / `uniqueItems: true` 写入 OpenAPI。
4. 复核 Backend 各请求体/查询参数的运行时 Zod 与 OpenAPI 输出差异，确认本计划表格无遗漏。
5. 验收：基线、哈希、已确认决策和例外清单可追溯；未修改源代码、依赖或 OpenAPI（除非用户明确批准进入实施）。

## 6. 分阶段实施

### Phase 1：Backend OpenAPI 与运行时契约对齐

1. **`src/features/users/schemas/authHttpSchemas.ts`**
   - `registerRequestBodySchema`：
     - `email` 增加 `format: 'email'`、`maxLength: 254`；
     - `nickname` 增加 `minLength: 2`、`maxLength: 20`，补充 description 说明 trim/字符规则，不写入 Unicode pattern（D-001）。
   - `loginRequestBodySchema`：
     - `email` 增加 `minLength: 1`、`maxLength: 254`；不添加 `format: email`（登录契约不要求邮箱格式）。
   - 密码 OpenAPI 描述保持不变；24 字节限制继续由 Console Shared Validation 补。
2. **`src/features/users/handler/adminUserHandlers.ts` / `userHttpSchemas.ts`**
   - `createUserRequestBodySchema` / `updateUserRequestBodySchema` / `updateProfileRequestBodySchema` 补充昵称/邮箱归一化说明，不写入昵称 pattern（D-001）。
   - `CreateAdminUserBody.status`：按 D-003 分别生成“加 default / 不加 default”的临时对比结果并记录；确认不影响 TypeScript 类型和请求参数后才决定是否正式添加 `default`。
   - `bulkIdsOpenApiSchema`：按 D-004 分别生成“加 `uniqueItems: true` / 不加”的临时对比结果并记录；确认无负面影响后正式添加 `uniqueItems: true`；忽略大小写的重复判定仍由 Backend 运行时负责。
3. **Media / Avatar / Settings**
   - 修正 `GET /media` 可选数值查询参数 OpenAPI 输出为普通 optional integer，不再生成 `integer | null`；确保生成的 `ListMediaParams` 与运行时 `mediaQuerySchema` 一致（trim/coerce 作为归一化例外记录）。
   - **D-002 头像上限**：Backend 增加值 2 MiB 的头像专用上传限制并在服务端校验（必须在上传流程中拦截超限文件）；普通媒体上传继续使用原有分类型限制，不受头像限制影响；补充 2 MiB 边界、超限拒绝及普通媒体不受影响的测试。
   - 为头像上传与媒体上传的 multipart schema 增加 `additionalProperties: false`，并在 description 中说明文件类型、内容校验和大小策略；头像 description 明确 2 MiB 上限，媒体说明可配置的大小限制。
   - `UploadMediaBody.access` 默认值按 D-003 先做 Orval 对比实验，再决定是否添加 `default`；Backend 运行时继续保证缺省 `public`。
   - Settings PATCH/响应按 D-005 保留现有契约，补充例外说明与契约测试，不强行声明动态字段。
4. **Backend 测试**
   - 扩展 `src/adapter/runtime/node/main.test.ts` 或新增专用 OpenAPI 契约测试，逐项断言：
     - 注册 email/nickname/password 约束；
     - 登录 user/admin 的 email 长度与 password 约束；
     - 管理员创建/编辑/重置密码/状态与批量 ID 约束；
     - 媒体列表查询参数类型（非 nullable）与边界；
     - 头像/媒体 multipart 的 `additionalProperties: false`、file required、access enum/默认行为说明；
     - Settings 宽泛 body 现状与目标行为；
     - 所有涉及接口的 required/property 集合不被误改。
   - 运行 Backend：`pnpm format:check`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm check:architecture`、`pnpm check:dead`（以仓库实际脚本为准）。
5. 验收：Backend 运行时校验与 OpenAPI 契约对齐；D-002 头像 2 MiB 限制已由 Backend 服务端执行且普通媒体限制未受影响；所有可表达规则已进入 OpenAPI；新增 OpenAPI 契约测试通过；Backend 工作区测试全绿。

### Phase 2：Console 快照同步与生成结果验证

1. 从 Backend `/api/v1/openapi.json` 同步 `openapi/backend.openapi.json`，记录来源、日期、Backend 提交和 SHA-256。
2. 运行 `pnpm api:generate`，审查 `src/integrations/api/generated` 与 `generated-zod` 的生成 diff；禁止手工修改生成文件。
3. 更新/验证 Console 契约测试：
   - `src/integrations/api/generated-zod.contract.test.ts`：
     - 移除“Register email/nickname 可接受非法值”的缺口断言，改为断言非法 email、昵称过短/过长等被拒绝；
     - 更新媒体查询参数 nullable、multipart、默认行为等断言；
     - 保留并明确标记剩余 B/D 类例外（密码字节上限、昵称 pattern、Settings 宽泛结构、minProperties 等）。
   - `src/integrations/api/generated-zod.type.test.ts`：若 D-003 补充 default 或其他 schema 变更导致类型关系变化，按实际生成结果更新断言；不得用 `any`/`unknown` 掩盖。
   - 运行 `pnpm api:check` 确认双产物一致。
4. 验收：快照与 Backend 当前 OpenAPI 一致；生成产物可重复生成；契约测试反映最新真实契约；无手工生成文件改动。

### Phase 3：Console Feature Schema 收口与基础约束保留

1. **Register Schema**
   - 删除 `email: z.email()` 覆盖，使用生成 `RegisterUserBody.shape.email`（Backend 补齐后已带 `format` 与 `maxLength`）；如保留前端 UX 需求，必须以 `shape.email.pipe(...)` 方式保留 base。
   - `nickname` 改为基于 `RegisterUserBody.shape.nickname` 的 `createApiNicknameSchema`（生成 base 负责长度，共享 helper 追加 trim/pattern）。
   - 删除仅用于 Register 缺口的 `createUserNicknameSchema` 完整 fallback 及其测试/文档引用。
   - 保留 `confirmPassword`、两次密码一致 refine 和显式 DTO 提交构造；更新错误消息映射，确保新增的 `maxLength`/format 错误有稳定 i18n 文案。
2. **其他 Feature Schema**
   - Login：保留生成 email base + `z.email()` UX pipe 与密码字节上限；验证补长后的生成 base 不被覆盖。
   - Account Profile / Account Security / Admin Users：逐一确认仍使用生成 `shape` 组合；保留 `requireApiField`、`requireAtLeastOneApiField`、密码字节上限 helper；补测试断言生成基础约束在 Feature 组合后仍生效。
   - `Change Email` Demo 保持原状，文档标注无 Backend API，不纳入 API Schema 派生。
3. **头像与共享校验**
   - 按 D-002 保持 Console `avatar-file.ts` 的 2 MiB 限制，补齐与 Backend 服务端 2 MiB 一致的边界/超限测试与文档说明。
   - `src/lib/validation/password.ts` 与 `user-nickname.ts` 保留仅限不可表达规则的组合 helper；更新文档和测试。
4. **查询默认值复核（低风险收尾）**
   - 复核 `USERS_PAGE_SIZE`、`DEFAULT_USERS_SEARCH`、`DEFAULT_SESSIONS_SEARCH` 及路由 `parseUsersSearchValue` 的 100 字符限制：能直接引用生成常量/类型的改为引用；若属于前端导航默认值，补充注释说明来源，避免重复维护后端默认值。
5. 验收：所有 API 表单 Schema 都从生成 base 派生；不存在已有字段完整替换；基础约束保留测试通过；现有表单交互和 i18n 文案无回退。

### Phase 4：自动化门禁、文档与最终验证

1. **自动化测试**
   - Backend OpenAPI 契约测试覆盖本计划涉及的所有 endpoint/field。
   - Console：`generated-zod.type.test.ts`、`generated-zod.contract.test.ts`、Feature Schema 测试、`api-generation-isolation.test.ts`、Architecture Guard 测试全部通过。
2. **文档同步**
   - 更新 Console `docs/standards/api-contract-conventions.md` `§15` 已验证差异与契约待办：移除已修复的 Register 缺口，补充 D-001 至 D-005 的最终结论、B 类例外清单和 D 类生成器限制；记录 D-003/D-004 临时对比实验的结论。
   - 更新 `docs/architecture/api-integration-architecture.md` 快照基线（日期、Backend 提交、统计、SHA-256）。
   - 更新 `docs/architecture/current-api-domain-map.md` 中与本次契约对齐相关的缺口状态（若存在对应条目）。
   - 更新 Backend README 或相关 Users/Media/Settings HTTP API 文档：同步 D-002 头像 2 MiB 上限、D-001 昵称字符规则归属、密码 24 字节限制与媒体上传限制等运行时权威规则。
   - 更新 `docs/README.md` 计划索引与修订记录；将本计划状态更新为已实施并记录验证结果。
3. **最终验证命令**
   - Backend：`pnpm format:check`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm check:architecture`、`pnpm check:dead`。
   - Console：`pnpm check`（format:check、lint、typecheck、test、api:check）与 `pnpm check:full`（含 build）。
   - 人工核对 `git diff`：确认无生成文件手改、无无关格式化、无未记录的契约例外。
4. 验收：两端自动化门禁通过；快照与 Backend 当前契约一致；文档与代码/测试一致；所有例外均有明确归属和测试。

## 7. 完成定义（DoD）

1. Backend 所有 OpenAPI 可表达的字段约束与其运行时 Zod 校验一致，有自动化 OpenAPI 契约测试保护。
2. `POST /user/auth/register` 的 `email`/`nickname` 在 OpenAPI 中有明确格式/长度约束，Console Register Schema 不再整字段替换生成结果。
3. 登录 `email` 的最小/最大长度、媒体查询参数非 nullable 偏差已修复；D-001 昵称字符规则由 Console 共享校验与 Backend 服务端校验一致执行；D-002 头像 2 MiB 上限由 Backend 服务端校验且 Console 保持同步；D-003/D-004 的 Orval 对比实验结论已记录并按结论应用；D-005 Settings 现状例外已记录。
4. Console 所有 Feature Schema 均遵循“从生成 base 组合，禁止替换已有 API 字段”的规则，并有基础约束保留测试。
5. `createUserNicknameSchema` 的 Register 专用完整 fallback 已删除或不再存在重复路径；共享校验只保留 OpenAPI 无法表达的规则。
6. OpenAPI/Orval 不可表达规则、生成器差异、动态 Settings 和媒体/头像文件限制均有书面例外清单、责任方、测试或后续计划。
7. Console `pnpm check`、`pnpm check:full` 与 Backend 对应脚本通过；生成文件无手工修改；快照哈希与 Backend 基线可追溯。
8. 现有页面、表单、API 调用、错误文案、认证与 CSRF 行为没有非计划变化。

## 8. 风险与处理

| 风险                                                                                  | 影响                            | 处理                                                                                                                                                     |
| ------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend 修改 OpenAPI 描述意外改动共享运行时 Schema                                    | 影响多个接口运行行为            | 只改请求 OpenAPI 描述对象或独立 OpenAPI schema；不改共享运行时 Zod 逻辑；新增 Backend OpenAPI 契约测试和全量测试                                         |
| Orval 对 `default` / `uniqueItems` / nullable / `additionalProperties` 的生成语义变化 | 生成类型或 Zod 行为与预期不一致 | Phase 0 先运行最小实验验证；按结果更新决策、类型测试和契约例外；不手改生成文件                                                                           |
| 昵称字符规则前后端不一致                                                              | 合法昵称被拒绝或非法昵称通过    | 按 D-001：OpenAPI 仅声明长度与 description，不写 Unicode pattern；Console 共享 Zod 与 Backend 服务端校验保持同一字符范围，并补双端边界测试               |
| 头像上限从默认 10 MiB 收紧到 2 MiB 影响既有上传                                       | 现有 2-10 MiB 头像上传被拒绝    | 按 D-002 明确实施：Backend 头像专用限制在服务端执行，普通媒体保持原限制；补 2 MiB 边界测试、OpenAPI description、Backend README 与 Console 常量/测试同步 |
| 修改错误文案或消息映射导致表单反馈回归                                                | 用户提示与测试变化              | 保留现有 i18n key 与语义；新增 key 只覆盖新暴露的生成约束，并补中英文文案与测试                                                                          |
| 快照/哈希文档过期                                                                     | 后续审查误判基线                | Phase 2 和 Phase 4 强制记录新 SHA-256、Backend 提交、统计与生成日期                                                                                      |
| 前序未提交改动与本次改动混杂                                                          | 审查和回滚困难                  | Phase 0 先冻结/提交前序改动或明确分离提交边界；本次按 Backend、Console 同步、Feature 收口、文档分步报告 diff                                             |
| 一次改动涉及接口较多                                                                  | 回归风险                        | 按 Phase 逐层实施；先 Backend 契约测试，再 Console 生成测试，最后 Feature 迁移与全量门禁                                                                 |

## 9. 回滚策略

- Backend OpenAPI 描述改动可按 Phase 1 单独回滚，不影响运行时业务逻辑（D-002 若涉及运行时变更则独立回滚代码与测试）。
- Console 快照与生成产物可整体恢复到上一基线快照并重新 `pnpm api:generate`。
- Feature Schema 改造按 Register、Shared Validation、其他 Feature 分开提交和回滚；回滚时不得删除生成的契约测试保护。
- 任何阶段若发现无法准确表达或修复的契约差异，停止扩大改动，记录例外与测试，再决定 Backend 修复还是维持文档例外。

## 10. 实施结果

本计划经用户确认 D-001 至 D-005 决策并批准后，已按 Phase 0 至 Phase 4 完成实施。

- **Phase 0**：固定 Backend `410bb4d`、Console `9d543ff` 基线与原快照哈希 `6f8b71...2098ba`；完成 D-003 / D-004 Orval 临时对比实验：`default` 会使生成 Zod 变为 `.default()`（未写入 OpenAPI），`uniqueItems: true` 不影响 Orval 生成结果（按 D-004 写入 OpenAPI）。
- **Phase 1**：Backend OpenAPI 补齐 Register email/nickname、登录 email 长度、管理员/资料请求描述、媒体查询参数非 nullable、媒体与头像上传 `additionalProperties: false` 及文件规则说明；批量 `ids` 补 `uniqueItems: true`；按 D-002 新增 `AVATAR_MAX_BYTES = 2 MiB` 并在头像上传的媒体校验/暂存阶段执行服务端限制，普通媒体 `MEDIA_MAX_*` 上限不变；按 D-001 不写入 Unicode 昵称 pattern；按 D-005 保留 Settings 宽泛契约并记录例外；补充 Backend OpenAPI、媒体校验、上传上限与头像服务测试。
- **Phase 2**：Console 从 Backend `/api/v1/openapi.json` 重新同步快照（`b806394ee9bb48feccfce415056ffcf5d0429ec130d9772e17153ebc341ee359`），重新生成 Axios/TypeScript 与 Zod 产物并更新类型/运行时契约测试。
- **Phase 3**：Register Schema 删除 email/nickname 整字段覆盖，改用生成 base（nickname 经 `createApiNicknameSchema` 追加 trim/pattern）；删除 `createUserNicknameSchema` 完整 fallback 与重复常量；其他 Feature Schema 保持 base-preserving 组合并补齐基础约束测试；Users/Sessions 默认值、搜索长度限制引用生成常量；新增头像 2 MiB 边界测试与 `avatar.register.emailTooLong` 中英文文案。
- **Phase 4**：更新 Console 契约规范、API 集成架构、当前 API 领域映射、计划索引与修订记录、Backend README。

验证结果：

- Backend：`pnpm format:check`、`pnpm lint`、`pnpm typecheck`、`pnpm check:architecture`、`pnpm check:dead`、`pnpm test` 通过（70 个测试文件通过，5 个依赖测试数据库的文件按环境跳过；874 个测试通过，78 个跳过）。
- Console：`pnpm check` 通过（86 个测试文件 / 606 个测试，含 format、lint、typecheck、test、双产物 api:check）；`pnpm check:full` 通过（含生产构建）。
- 原审批前门禁内容保留为历史流程要求；本次实施前已完成用户批准。
