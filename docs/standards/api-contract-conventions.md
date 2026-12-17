# OpenAPI API 契约规范

> 状态：规范基线 Draft 1.0
>
> 适用范围：后端 OpenAPI 契约、前端生成输入与生成代码

## 1. 基本要求

- 后端正式发布的 OpenAPI 是前端生成 API 类型和函数的唯一契约来源。
- 使用 OpenAPI 3.1.x；实际工具链必须验证对具体 schema 关键字的支持。
- 每个 operation 必须有唯一稳定的 `operationId`、明确 `tags`、`summary` 和必要描述。
- 路径、参数、请求体、响应、成功状态码、错误状态码和安全要求必须与真实服务行为一致。
- 不允许为了迎合前端生成器而写入后端实际不支持的字段或枚举。
- schema 变化应遵循兼容性原则；破坏性 API 变化应评估版本管理或迁移窗口。

## 2. Tags 与 operationId

### 2.1 Tags

Tag 用于契约浏览和生成文件分组，不强制等同前端 Feature。推荐按稳定 API 能力分组：

- `health`
- `auth`
- `account`
- `admin-users`
- `admin-sessions`
- `settings`
- `media`

是否拆分必须和后端 API 维护方式协调。不要为了前端目录而让后端 Tag 频繁改变。

### 2.2 operationId

- 每个 operation 必须有 `operationId`。
- 名称使用稳定的英文动词 + 资源语义，例如 `listAdminUsers`。
- 同一个 operationId 不得重复。
- 不使用 `getData`、`updateItem` 等含糊名称。
- 路径调整不必然意味着 operationId 必须改变；只要操作语义不变，应保持稳定。

## 3. Servers 与路径前缀

- OpenAPI 应清楚描述 API Server Origin 或适当的 server URL 模板。
- 当前路径已包含 `/api/v1`，server URL 不应重复包含同一个版本前缀。
- 前端 `VITE_API_BASE_URL` 只保存公开的后端 Origin/基础地址，不保存密钥。
- 本地、测试、生产环境的不同地址应通过部署环境配置，不应在生成代码中硬编码。

## 4. Schema 复用

常用模型应优先抽取到 `components.schemas` 并使用 `$ref`：

- `User`
- `UserAvatar`
- `UserRole`
- `UserStatus`
- `Session`
- `Media`
- `PaginationMeta`
- 错误模型
- 请求输入 DTO

不能为了减少行数而让 Schema 丧失语义。只在字段和语义确实相同时复用，不同业务场景即使字段暂时相似，也应评估是否代表相同领域类型。

## 5. 请求约束

- 必填字段写入 `required`。
- 可选字段不得误标为 required。
- Patch 请求应明确是否允许空对象；不允许时使用可被目标工具链正确处理的约束。
- Email、UUID、日期等格式在确实满足格式语义时声明 `format`。
- 字符串长度、数值范围、数组数量和枚举应与后端校验一致。
- `additionalProperties: false` 适用于确实禁止额外字段的请求对象。
- 不允许同一概念在不同端点使用互相矛盾的约束。

## 6. 响应约束

- 成功状态码必须准确；204 等无正文响应不得伪造 JSON body。
- JSON body 必须有明确 schema。
- 明确所有业务字段的 nullability；可选字段与可空字段不是同一概念。
- 统一时间戳单位和时区含义。
- 分页字段统一为明确的整数类型、默认值和最大值。
- 对响应 envelope 的差异应明确记录；不要默认所有 endpoint 都是 `{ data: ... }`，除非后端真的统一。

## 7. 错误模型

建议统一错误模型（字段需与后端实际实现对齐）：

```json
{
  "error": {
    "code": "STABLE_MACHINE_CODE",
    "message": "Human-readable message",
    "details": {},
    "requestId": "optional-id"
  }
}
```

要求：

- `code` 必须稳定，供前端区分业务场景，不依赖 message 文本判断逻辑。
- `message` 用于展示或日志，不作为程序分支条件。
- `details` 结构需要明确，尤其是字段级校验错误。
- `requestId` 若后端有追踪机制应返回。
- 真实无正文错误响应继续声明无正文，不得为满足统一格式而改变接口语义。
- 401 / 403 至少区分认证失败、Session 失效、CSRF 失败和权限不足等可区分场景。

## 8. 安全描述

### 8.1 Cookie Session

若后端使用 Session Cookie，OpenAPI 可定义 `type: apiKey`、`in: cookie` 的 Security Scheme，并使用后端真实 Cookie 名称。每个需认证的 operation 必须声明安全要求；公开 endpoint 不应继承不适用的全局 Security 要求。

Cookie 名称未知时不得填入猜测值。OpenAPI 的 Security Scheme 不能完整表达 HttpOnly、SameSite、Secure、Domain、Path 等 Cookie 属性；这些必须在后端部署/认证文档中另行记录。

### 8.2 CSRF

- 明确 CSRF Header 的精确名称和类型。
- 建立可复用 Header Parameter。
- 明确哪些 operation 需要 CSRF Header。
- 登录前 CSRF 保护方式必须单独说明。
- CSRF 失败必须使用稳定错误码，不得与权限不足共用无法区分的错误表示。

当前后端契约已确认：登录/注册不要求 CSRF；登录响应返回后续写请求所需 Token；认证后的不安全方法使用 `X-CSRF-Token`。详见 [当前 API 领域映射](../architecture/current-api-domain-map.md)。

### 8.3 CORS

CORS 不是仅靠 OpenAPI Security Scheme 就能完整表达的行为。后端必须在部署配置或 API 接入文档中明确允许的 Origin、Credentials、允许 Header、预检行为及 Cookie 策略。

## 9. 分页、筛选和排序

- 统一 `page` 从 1 开始还是从 0 开始。
- 统一 `pageSize` 类型、默认值、最大值。
- 如果某端点 pageSize 固定，需明确是固定值而不是误用 number enum。
- 筛选字段的枚举必须与实际后端查询支持一致。
- 排序字段使用 enum，排序方向统一为 `asc` / `desc`。
- 分页响应统一 items / total / page / pageSize / totalPages 等语义；如确实不同，必须说明。

## 10. Settings 动态结构

避免将设置 API 的所有 body 和 response 都定义成宽泛的 `object` / `additionalProperties: {}`，否则生成类型无法约束实际配置。

优先方案：

1. 按稳定设置组定义显式 Schema。
2. 单个设置更新与批量分组更新使用不同请求模型，或使用清晰的 `oneOf` / discriminator。
3. 动态值确实不可预知时，将动态性限制在明确字段，不要让整个响应都变成未知对象。
4. 为每个公开设置组提供准确的类型和文档说明。

## 11. 媒体与二进制传输

- 上传使用 `multipart/form-data`，明确文件字段、可选 metadata 和限制。
- 不要求浏览器手写 multipart boundary。
- 下载端点必须声明正确的 media type 和二进制 schema。
- Range 支持应声明 `Range` 请求 Header、206 响应及 `Content-Range` 等响应 Header。
- 416 响应应描述 unsatisfied range 的实际 Header 语义。
- 私有资源访问应明确认证方式，公开资源是否需要 Cookie 也需说明。
- 文件读取不能按 JSON `data` envelope 处理。

## 12. 契约变更流程

后端修改 API 时：

1. 更新后端 OpenAPI。
2. 执行 OpenAPI 结构校验。
3. 检查 breaking changes（删除字段、收窄枚举、变更必填项、路径/方法变化、响应结构变化等）。
4. 更新前端契约快照。
5. 运行 `pnpm api:generate`，生成 Axios 请求、TypeScript DTO、TanStack Query Hooks / Keys / Options，以及独立的 Zod 契约产物。
6. 审查生成代码 diff。
7. 修正受影响 Feature 和测试。
8. 执行 `pnpm check`（含格式、Lint、类型、Vitest 与 `api:check`）及必要的 Build。
9. 将契约变更与对应前端迁移放在可追踪的提交中。

禁止手动改生成结果来“修复”契约变化。若后端契约有问题，应先修后端契约；若只需前端映射，应放在生成目录之外。

## 13. Orval 双产物与公共契约入口

Console 使用 Orval 8.53.0 从同一份 `openapi/backend.openapi.json` 生成两套受控产物，均纳入 Git，禁止手动修改：

```text
src/integrations/api/
├── generated/        # Axios 请求、DTO、TanStack Query Hooks / Keys / Options（orval.config.ts）
├── generated-zod/    # API Zod Schemas（orval.zod.config.ts）
├── index.ts          # 公共契约入口
└── schema-helpers.ts # API Schema 组合 helper
```

生成配置职责：

- `orval.config.ts`：`client: 'react-query'`、`httpClient: 'axios'`、`tags-split`、Query v5、AbortSignal 与自定义 Axios Mutator；继续保持 `clean: true` 的生成目录清理边界。Storage GET / HEAD 保留请求函数，但排除普通 Query / Mutation Hook。
- `src/integrations/api/orval-mutator.ts` 导出 `ErrorType<T> = AxiosError<T>`，确保生成的 Hooks 使用真实 Axios 错误类型，而不是把后端错误响应体误认为运行时异常对象。
- `orval.zod.config.ts`：`client: 'zod'`、`mode: 'single'`、Zod 4、`generateReusableSchemas`、`strict` 全位置启用。`strict` 让带 `additionalProperties: false` 的请求体与组件生成 `zod.strictObject`。
- 两个配置使用独立目录，分别支持 `ORVAL_OUTPUT_DIR` / `ORVAL_ZOD_OUTPUT_DIR` 重定向；`pnpm api:check` 在系统临时目录分别重生成并逐文件比较，检查新增、缺失、变化与意外文件，不能互相清理工作区产物。
- `src/integrations/api/index.ts` 是 Feature 与 Route 的公共契约入口，导出：
  - 全部生成模型类型与运行时常量枚举（如 `User`、`Session`、`UserRole`、`UserStatus`、`ListAdminUsersStatus` 等）；
  - `ZodSchemas` 命名空间中的生成 API Zod Schema；
  - `requireApiField` / `requireAtLeastOneApiField` 组合 helper。

导入边界（由 Architecture Guard 强制）：

- Feature 的 `api/` 适配层可以使用 `generated/` 中的请求函数、Query / Mutation Hooks、Keys 与 Options，并导入所需 DTO 类型；需要生成的 Zod Schema 时必须从 `#/integrations/api` 获取，不得深层导入 `generated-zod`。
- 除 Feature 的 `api/` 适配层和测试文件外，Feature 其余生产代码（`components`、`pages`、`schemas`、`lib`、`hooks`、`utils` 等）以及 `src/routes` 禁止深层导入 `integrations/api/generated` 或 `generated-zod`；统一从 `#/integrations/api` 导入类型、枚举和 Schema。
- 测试中的 `vi.mock` 应 mock Feature API 适配层，不得用测试豁免掩盖生产代码越界。
- `generated` 与 `generated-zod` 由 ESLint / Prettier 忽略，禁止格式化或手改；`api:check` 检查生成一致性。

## 14. Feature 表单 Schema 与共享校验约定

Feature 表单 Schema 必须以生成的 API Schema 为基础进行 `pick` / `omit` / `extend` / 组合 / `refine`：

- 不重新声明生成 Schema 已覆盖的必填、可选、可空、枚举、`format`、长度、范围和正则约束。
- API 可选字段用于必填表单字段时，使用 `requireApiField` 只移除外层 optional 包装，保留 nullable 与其他约束；表单默认值由 RHF `defaultValues` 提供，不修改生成的 API Schema。
- `minProperties` 等 Orval Zod 未生成语义用 `requireAtLeastOneApiField` 或明确的 Patch helper 补足。
- Form Values 与 API Request DTO 分离：提交前通过显式 mapper 构造只包含 API 允许字段的对象，`confirmPassword`、UI 临时字段不得透传。
- Shared Validation（`src/lib/validation`）只维护跨 Feature 共用且 OpenAPI 无法直接表达的业务规则：
  - Password：常量与 24 UTF-8 字节上限。`createExistingPasswordSchema` 用于登录（非空 + 字节上限，不套用新密码强度）；`createWritablePasswordSchema` 用于注册、改密、管理员创建与重置（在生成 Schema 上追加字节上限）。不得重写生成 Schema 已覆盖的 `minLength` / `pattern` / whitespace 规则。
  - Nickname：OpenAPI 声明 `minLength` / `maxLength` 与描述，不声明 Unicode pattern（D-001）；`createApiNicknameSchema` 在生成 base 上组合 trim 与字符 pattern；Backend 保留服务端字符校验并保持 2-20 字符长度一致。
  - `avatar-file.ts` 的头像 2 MiB 预检与 Backend 头像专用 `AVATAR_MAX_BYTES = 2 MiB` 服务端限制保持一致（D-002）；不代表普通媒体上传上限，普通媒体继续使用后端 `MEDIA_MAX_*` 配置。
- i18n 错误呈现：使用 `src/lib/validation/form-schema.ts` 的 `validateZodForm` / `createZodFormResolver` 与每 Feature 的 `createFieldMessageMapper`。Zod 4.6.7 `safeParse()` 返回的普通 issue 不含 `input`，resolver 包装层必须在闭包中捕获本次原始 `values` 并按 `path` 取值映射 `issue.code` / `format`；已有自定义消息的跨字段 refine 保持原样。不得通过重写字段 Schema 来保留文案。
- UTF-8 字节上限不能用 `string.length` 或 OpenAPI `maxLength` 替代。

## 15. 已验证的生成器差异与契约待办

当前已验证（Orval 8.53.0 / Zod 4.6.7）并纳入契约测试的差异：

| 领域                                                    | 现状                                                                                                                                            | 处理                                                                                                                                                |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UpdateAdminUserProfileBody` 的 `minProperties: 1`      | Orval Zod 未保留，生成对象接受 `{}`                                                                                                             | `requireAtLeastOneApiField` 恢复至少一个字段的运行时语义，contract test 断言                                                                        |
| `strict.*: true`                                        | body / query / param / header / response 与 component schema 使用 `zod.strictObject`                                                            | 当前 Console 接受该行为以保留 `additionalProperties: false`，配置固定在 `orval.zod.config.ts`                                                       |
| Query Parameter 默认值                                  | Zod output 类型包含 default 字段，输入类型可选                                                                                                  | TS 类型一致性测试使用 `z.input` 与 Orval Params 类型比较                                                                                            |
| `binary` / multipart                                    | 生成 Zod 为 `z.instanceof(Blob)`，TypeScript Model 为 `Blob \| File`                                                                            | 浏览器文件预检保留在 Feature / Shared Validation，类型测试记录该例外                                                                                |
| Register / 资料 / 管理员昵称与邮箱                      | OpenAPI 已声明 email `format` / `maxLength`、nickname `minLength` / `maxLength` 与 description；登录 email 仅声明长度、不要求格式（D-001）      | Register 删除完整字段覆盖，生成 base 负责格式和长度；`createApiNicknameSchema` 仅追加 trim 与 Unicode pattern；Backend 服务端校验继续作为权威       |
| `CreateAdminUserBody.status` / `UploadMediaBody.access` | D-003 实验：Orval 会把 OpenAPI `default` 生成为 Zod `.default()`，改变生成 Schema 输入/输出行为；后端运行时默认值仍在实际请求中生效             | 暂不写入 OpenAPI `default`，改由 description 说明后端默认值；Console 表单继续显式提供默认值；生成类型保持 optional                                  |
| 批量 `ids` 唯一性                                       | OpenAPI 已补 `uniqueItems: true`（D-004）；Orval 8.53.0 生成的 Zod 不包含 uniqueItems 运行时检查                                                | Backend 继续运行时校验精确重复与忽略大小写的重复；contract test 记录生成器限制，前端不依赖 uniqueItems 做运行时去重                                 |
| Media 查询参数 nullable                                 | 已修复 `createdFrom` / `createdTo` / `minSize` / `maxSize` 曾生成为 `integer \| null` 的偏差；现为 optional integer；trim/coerce 仍为后端归一化 | 生成 Model 与 Zod 不再允许 null；Route/提交层继续显式 trim；query 归一化不作为 OpenAPI 约束                                                         |
| 头像上传                                                | Backend 头像专用 2 MiB 服务端上限（D-002），OpenAPI description 明确 2 MiB；普通媒体限制不变；额外字段由 `additionalProperties: false` 表达     | Console `avatar-file.ts` 保持 2 MiB，与服务端一致；Backend 上传流程按 `AVATAR_MAX_BYTES` 在服务端校验                                               |
| 媒体上传                                                | OpenAPI 补 `additionalProperties: false` 与文件扩展名/内容/可配置大小 description；`access` 默认 public 由运行时保证                            | 使用生成 `UploadMediaBody` 等 Schema；MIME、扩展名、文件内容与分类大小校验保留在 Backend 运行时，浏览器预检保留在 Media Feature / Shared Validation |
| Change Email                                            | `PATCH /api/v1/user/me` 仅接收 nickname，Change Email 对话框为 UI Demo                                                                          | 不虚构 DTO；未来 Backend 新增接口后再同步契约并迁移                                                                                                 |
| Settings                                                | `additionalProperties` 仍宽泛 (`unknown` / record)；PATCH 动态结构不在本轮强类型化（D-005）                                                     | 保留现有契约并记录例外与测试；后续单独制定 Settings 动态契约方案，不在前端伪造强类型                                                                |

类型一致性测试位于 `src/integrations/api/generated-zod.type.test.ts`，运行时契约测试位于 `src/integrations/api/generated-zod.contract.test.ts`。生成器无法表达的模型必须列入例外清单并附测试，不得以 `unknown`、`any` 或宽泛 `string` 冒充精确类型。

## 16. Media / Settings 未来接入模板

- **Media**：下次接入时从 `#/integrations/api` 引用生成的 `MediaListItem`、`MediaDetail`、`MediaListResponse`、`MediaDetailResponse`、`UploadMediaBody` 及对应 `ZodSchemas`；multipart 表单使用生成 Schema 作为字段结构基础，浏览器 MIME / 大小 / File 预检放在 Media Feature 或 Shared Validation；不得另写一套媒体 DTO。
- **Settings**：等待 Backend 按稳定设置组提供显式请求 / 响应 schema（必要时 `oneOf` / discriminator）并重新同步 OpenAPI 快照后，由 Orval 生成；在契约补齐前只使用宽泛 `Settings` 类型并记录待办，不手写业务强类型 schema。
- 新 Feature 的 Query Key、Mutation 与缓存失效仍由 Feature 自行维护；生成器只提供类型、请求函数与 Zod Schema。
