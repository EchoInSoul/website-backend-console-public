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
5. 运行 Orval 生成。
6. 审查生成代码 diff。
7. 修正受影响 Feature 和测试。
8. 执行 TypeScript、Lint、Test、Build。
9. 将契约变更与对应前端迁移放在可追踪的提交中。

禁止手动改生成结果来“修复”契约变化。若后端契约有问题，应先修后端契约；若只需前端映射，应放在生成目录之外。
