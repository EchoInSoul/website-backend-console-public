# 当前 OpenAPI 领域映射与契约审查

> 契约状态：后端已实现部分功能，不代表最终 API 完整范围
>
> 契约快照：`openapi/backend.openapi.json`
>
> 来源：`http://localhost:3001/api/v1/openapi.json`
>
> 快照日期：2026-12-17；后端基线：`410bb4d` 之后的 API 契约与运行时校验对齐改动（工作区同步）
>
> 统计：26 paths / 36 HTTP operations / 5 tags；`components.schemas` 21；`securitySchemes` 1；未声明 `servers`
>
> 确认状态：2026-12-13 已完成 OpenAPI 安全契约补全；P0 已按后端实现确认，Cookie Session 和可选 CSRF Header 已写入契约；P1/P2 结果见 §7.4、§7.5；2026-12-16 同步管理员权限边界与 Session 管理接口精简；2026-12-17 完成 API 契约与运行时校验对齐（注册/登录/昵称/媒体查询参数）后更新快照

## 1. 当前接口覆盖

| 当前领域       | 路径 / 操作                                                                                                                                                                                                     | 操作数 | 说明                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -----: | ---------------------------------------------------------------- |
| Health         | `GET /api/v1/health`                                                                                                                                                                                            |      1 | 服务与数据库健康状态。                                           |
| Auth           | `POST /api/v1/user/auth/register`、`POST /api/v1/user/auth/login`、`POST /api/v1/user/auth/logout`、`GET /api/v1/user/auth/csrf`、`POST /api/v1/admin/auth/login`                                               |      5 | 注册、登录（含管理员登录）、退出、CSRF Token。                   |
| Account        | `GET/PATCH /api/v1/user/me`、`POST/DELETE /api/v1/user/me/avatar`、`POST /api/v1/user/me/password`、`GET /api/v1/user/me/sessions`、`DELETE /api/v1/user/me/sessions/{sessionId}`                               |      7 | 当前用户、个人资料、个人头像、密码、个人会话。                   |
| Admin Users    | `POST/GET /api/v1/admin/users`、`GET/PATCH/DELETE /api/v1/admin/users/{id}`、`PATCH .../status`、`POST .../password`、`POST/DELETE .../avatar`、`PATCH /api/v1/admin/users/bulk/status`、`POST .../bulk/delete` |     11 | 管理员用户管理；所有用户写操作目标仅限普通用户，无角色修改接口。 |
| Admin Sessions | `GET /api/v1/admin/users/{id}/sessions`                                                                                                                                                                         |      1 | 指定用户未过期会话只读查看；不限制目标角色，无写接口与全站列表。 |
| Settings       | `GET /api/v1/settings/public`、`GET /api/v1/settings/public/{group}`、`GET /api/v1/admin/settings`、`GET/PATCH /api/v1/admin/settings/{target}`                                                                 |      5 | 公共和管理端设置。                                               |
| Media          | `POST/GET /api/v1/media`、`GET/DELETE /api/v1/media/{id}`、`GET/HEAD /storage/{storage_key}`                                                                                                                    |      6 | 上传、媒体列表、详情、删除、文件读取/元数据。                    |
| **总计**       | **26 paths**                                                                                                                                                                                                    | **36** | 当前已实现部分接口。                                             |

说明：后端 Tag 目前为 `health`、`user`、`admin`、`settings`、`media`。Tag 是契约分组，不要求前端 Feature 目录与 Tag 一一相同。

## 2. 候选前端 Feature 映射

| 候选 Feature            | 对应接口                          | 当前是否有接口依据 | 建议                                                                     |
| ----------------------- | --------------------------------- | ------------------ | ------------------------------------------------------------------------ |
| `auth`                  | 注册、登录、退出、CSRF            | 有                 | 当前可设计；认证存储实现仍有待确认契约。                                 |
| `account`               | `/user/me*`、个人 sessions        | 有                 | 当前可设计；个人资料与个人会话归属账户领域。                             |
| `admin/users`           | `/admin/users*` 及用户子资源      | 有                 | 建议作为 admin 区域下独立能力。                                          |
| `admin/users` 会话只读  | `GET /admin/users/{id}/sessions`  | 有（仅只读）       | 管理员 Session 写接口与全站列表已移除，可作为 users 能力或独立只读模块。 |
| `settings`              | `/settings/*`、`/admin/settings*` | 有                 | 当前可设计，但动态设置 Schema 需后端完善。                               |
| `media`                 | `/media/*`、`/storage/*`          | 有                 | 当前可设计；二进制与 Range 访问需单独规范。                              |
| `system-health`         | `/health`                         | 有                 | 若有管理界面则作为 Feature；若只是探活则留在诊断/基础设施层。            |
| `projects`              | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                               |
| `tasks`                 | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                               |
| `members`               | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                               |
| `comments / activities` | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                               |

推荐候选目录（不要求现在创建）：

```text
features/
├── auth/
├── account/
├── admin/
│   └── users/
├── settings/
└── media/
```

## 3. 认证契约观察

当前 OpenAPI 可确认：

- 登录成功描述为设置 Session Cookie。
- 登录成功 JSON 返回 `user` 和 `csrfToken`。
- `GET /user/auth/csrf` 返回当前 Session 绑定的 CSRF Token，401 表示需要认证。
- 登出接口返回 204，描述为撤销当前 Session 并清理 Cookie。
- 部分写操作声明 403 CSRF Token invalid。
- 注册成功只创建用户，不创建 Session。

当前 OpenAPI 尚不能完整表达，但后端实现已确认（2026-12-12）：

- Session Cookie：`__Host-website_session`，`Path=/`、`HttpOnly`、`Secure`、`SameSite=Lax`、无 `Domain`，有效期 7 天。
- CSRF Header：`X-CSRF-Token`；认证后的不安全方法需要携带，安全方法跳过。
- 受保护写操作：`PATCH /user/me`、`POST /user/me/password`、`DELETE /user/me/sessions/{id}`、`POST /user/auth/logout`、管理员写接口、媒体上传/删除/私有内容等。
- 登录/注册：**不要求认证，也不要求 CSRF**；登录成功响应返回 `csrfToken`，供后续认证写请求使用。
- `GET /user/auth/csrf`：需要认证，返回当前 Session 绑定的 CSRF Token。
- 跨源：精确 Origin 白名单、允许 Credentials；预检允许 `Content-Type` 与 `X-CSRF-Token`。
- 401：`INVALID_CREDENTIALS` 与 `AUTH_REQUIRED`；403：`CSRF_TOKEN_INVALID`、`ROLE_FORBIDDEN`、账号状态、注册关闭等。
- 错误体：`{ error: { code, message, details } }`，没有 `requestId`。

Login CSRF 的当前策略：

- 后端登录路由没有预认证 CSRF Token，也没有显式 Origin/Referer 校验。
- 风险缓解依赖：JSON Content-Type、浏览器 CORS 预检、精确 Origin 白名单、`SameSite=Lax` Session Cookie。
- 这是后端当前的安全取舍；前端不能自行补出 Login CSRF Token。若需要更强的 Login CSRF 防护，应由后端新增 Origin/Referer 校验或预认证 CSRF 流程。

这些结论来自后端实现 `f6e452e` 的只读审查，不替代后端安全评审。

## 4. OpenAPI 契约问题清单

### P0：认证与安全集成前必须确认

| 编号    | 问题                                  | 影响                                | 需要后端提供                                                                              |
| ------- | ------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| API-001 | Session Cookie 未声明 security scheme | OpenAPI 无法表达需登录操作          | Cookie 名称及 `apiKey` in `cookie` 安全方案；按操作声明 `security`。                      |
| API-002 | CSRF Header 名称与适用操作未定义      | Axios 无法可靠附加 Token            | 精确 Header 名称、所有受保护写操作清单、Token 失败错误码。                                |
| API-003 | 登录前 CSRF 机制未说明                | 前端不能假设登录需要 CSRF Token     | 已确认：登录/注册不要求 CSRF；登录响应返回后续写请求所需 Token。                          |
| API-004 | 跨源 Cookie / CORS 行为未说明         | 可能出现浏览器不保存或不发送 Cookie | 前端 Origin、Credentials、Cookie SameSite/Secure/HttpOnly/Domain/Path 策略。              |
| API-005 | 403 未区分 CSRF 与权限失败            | 前端可能错误刷新 Token 或误导用户   | 稳定机器错误码，例如 CSRF_INVALID 与 INSUFFICIENT_ROLE（名称由后端确定）。                |
| API-006 | 401 语义不够结构化                    | 登录失败与 Session 过期不能可靠区分 | 错误 Schema / 错误码区分 INVALID_CREDENTIALS、AUTH_REQUIRED、SESSION_EXPIRED 等实际场景。 |

### P1：生成代码质量和契约可维护性

| 编号    | 问题                         | 影响                                      | 建议                                                                     |
| ------- | ---------------------------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| API-007 | 缺少 operationId             | Orval 函数名依赖推导，可能不稳定          | 每个 operation 增加唯一、稳定的 operationId。                            |
| API-008 | `components.schemas` 为空    | 多处用户、会话、媒体模型重复              | 抽取 User、Avatar、Session、Media、Pagination、Error 等 Schema。         |
| API-009 | 多数错误响应只有 description | 错误类型无法生成                          | 按实际响应增加统一 Error Schema；真实无 body 的错误除外。                |
| API-010 | 缺少 servers                 | 无法从契约明确 API Origin                 | 添加环境无关的 API Origin 或说明由前端配置；不要重复 `/api/v1` 前缀。    |
| API-011 | Tags 粒度粗                  | 生成代码分组较粗且 auth/account 混在 user | 评估拆分 `auth`、`account`、`admin-users`、`admin-sessions` 等稳定 Tag。 |

### P2：字段与特殊接口准确性

| 编号    | 问题                                               | 影响                                   | 建议                                                                 |
| ------- | -------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| API-012 | 状态/角色相关字段枚举已收敛                        | 生成类型与契约一致                     | 已移除的角色接口不再适用，状态写操作声明 enum。                      |
| API-013 | 密码与邮箱规则不统一                               | 前端校验与后端行为可能分歧             | 注册、管理员创建、重置密码共用一致的校验 Schema。                    |
| API-014 | User Session `pageSize` 是 `number` 且 enum `[20]` | 与其他分页响应 integer 不一致          | 确认固定 20 还是支持配置；若固定，使用 integer/const 或清晰描述。    |
| API-015 | 时间戳单位未说明                                   | 日期格式化可能差 1000 倍               | 明确 Unix seconds / milliseconds 与时区语义。                        |
| API-016 | `createdFrom` / `createdTo` 参数允许 null          | query string 中 null 的语义不清楚      | 确认应是可选整数还是有真实 null 表示。                               |
| API-017 | Settings 使用宽泛 `additionalProperties`           | 生成类型接近 `Record<string, unknown>` | 明确设置分组和每个值的 Schema，或定义可判别配置模型。                |
| API-018 | Settings PATCH 描述允许两种 body                   | 请求类型无法精确区分                   | 使用 `oneOf` + discriminator，或拆成单项更新和分组更新操作。         |
| API-019 | Storage 响应未声明二进制 content 与 Header         | 下载/Range 代码生成不准确              | 声明 Content-Type、binary schema、Range 与 Content-Range 等 Header。 |
| API-020 | `storage_key` 与其他 path param 风格不同           | 生成函数参数命名不一致                 | 如不破坏既有约定，考虑统一为 `storageKey`；URL 本身不必因此改变。    |
| API-021 | 健康检查 503 状态 enum 与健康语义需核对            | 客户端不能判断 503 具体状态            | 确认 503 下 `status` 应是 degraded 还是增加 unavailable/unhealthy。  |
| API-022 | PATCH `/user/me` 未声明 minProperties              | 空对象更新语义未明确                   | 明确是否允许空 body；如不允许，添加约束。                            |

## 5. 当前 operationId 清单

以下为当前 OpenAPI 快照中的 operationId。每个 operationId 全局唯一，并在 API 路径变化时保持稳定（除非操作语义改变）。

| Method | Path                                   | 当前 operationId            |
| ------ | -------------------------------------- | --------------------------- |
| GET    | `/api/v1/health`                       | `getHealth`                 |
| POST   | `/api/v1/user/auth/register`           | `registerUser`              |
| POST   | `/api/v1/user/auth/login`              | `loginUser`                 |
| POST   | `/api/v1/admin/auth/login`             | `loginAdmin`                |
| POST   | `/api/v1/user/auth/logout`             | `logoutUser`                |
| GET    | `/api/v1/user/auth/csrf`               | `getCsrfToken`              |
| GET    | `/api/v1/user/me`                      | `getCurrentUser`            |
| PATCH  | `/api/v1/user/me`                      | `updateCurrentUser`         |
| POST   | `/api/v1/user/me/avatar`               | `uploadCurrentUserAvatar`   |
| DELETE | `/api/v1/user/me/avatar`               | `deleteCurrentUserAvatar`   |
| POST   | `/api/v1/user/me/password`             | `changeCurrentUserPassword` |
| GET    | `/api/v1/user/me/sessions`             | `listCurrentUserSessions`   |
| DELETE | `/api/v1/user/me/sessions/{sessionId}` | `deleteCurrentUserSession`  |
| PATCH  | `/api/v1/admin/users/bulk/status`      | `bulkUpdateAdminUserStatus` |
| POST   | `/api/v1/admin/users/bulk/delete`      | `bulkDeleteAdminUsers`      |
| POST   | `/api/v1/admin/users`                  | `createAdminUser`           |
| GET    | `/api/v1/admin/users`                  | `listAdminUsers`            |
| GET    | `/api/v1/admin/users/{id}`             | `getAdminUser`              |
| PATCH  | `/api/v1/admin/users/{id}`             | `updateAdminUserProfile`    |
| DELETE | `/api/v1/admin/users/{id}`             | `deleteAdminUser`           |
| PATCH  | `/api/v1/admin/users/{id}/status`      | `updateAdminUserStatus`     |
| POST   | `/api/v1/admin/users/{id}/password`    | `resetAdminUserPassword`    |
| POST   | `/api/v1/admin/users/{id}/avatar`      | `uploadAdminUserAvatar`     |
| DELETE | `/api/v1/admin/users/{id}/avatar`      | `deleteAdminUserAvatar`     |
| GET    | `/api/v1/admin/users/{id}/sessions`    | `listAdminUserSessions`     |
| GET    | `/api/v1/settings/public`              | `getPublicSettings`         |
| GET    | `/api/v1/settings/public/{group}`      | `getPublicSettingsGroup`    |
| GET    | `/api/v1/admin/settings`               | `getAdminSettings`          |
| GET    | `/api/v1/admin/settings/{target}`      | `getAdminSettingsTarget`    |
| PATCH  | `/api/v1/admin/settings/{target}`      | `updateAdminSettingsTarget` |
| POST   | `/api/v1/media`                        | `uploadMedia`               |
| GET    | `/api/v1/media`                        | `listMedia`                 |
| GET    | `/api/v1/media/{id}`                   | `getMedia`                  |
| DELETE | `/api/v1/media/{id}`                   | `deleteMedia`               |
| GET    | `/storage/{storage_key}`               | `getStorageObject`          |
| HEAD   | `/storage/{storage_key}`               | `headStorageObject`         |

## 6. 重要说明

- 上述清单覆盖当前提供的 36 个 operation。
- 项目、任务、成员、评论、活动等尚未提供接口，不等于最终系统不需要这些功能。
- 当前 Feature 映射是 provisional（暂定），不得据此创建未来空目录。
- 后端契约修订必须以真实后端实现为依据；前端不得替后端虚构字段、错误码或安全配置。

## 7. 契约确认状态

### 7.1 快照校验

- 文件：`openapi/backend.openapi.json`
- JSON 可解析；`openapi` 为 `3.1.0`；`info.version` 为 `1.0.0`。
- 26 paths / 36 operations，与本文档统计一致。
- `components.schemas` 21 个；`components.securitySchemes` 1 个（`sessionCookie`）；未声明 `servers`。
- SHA256：`b806394ee9bb48feccfce415056ffcf5d0429ec130d9772e17153ebc341ee359`。
- 历史快照：2026-12-13 基线为 24 paths / 32 operations；2026-12-16 同步管理员批量操作、用户删除、头像专用接口与 settings schema 命名；2026-12-16 再同步管理员权限边界与 Session 管理接口精简；2026-12-17 同步 API 契约与运行时校验对齐后更新为当前哈希与统计。

### 7.2 确认进度

| 范围 | 项目                                                             | 状态                           |
| ---- | ---------------------------------------------------------------- | ------------------------------ |
| P0   | API-001 至 API-006（认证、Session Cookie、CSRF、CORS、错误码）   | 已确认，安全方案已写入契约     |
| P1   | API-007 至 API-011（operationId、Schema、错误体、servers、Tags） | 已解决主要项（Tags 仍为 5 个） |
| P2   | API-012 至 API-022（字段约束、分页、时间戳、Settings、Storage）  | 已解决主要项                   |

### 7.3 P0 确认结果（基于后端实现）

#### API-001：Session Cookie

- 名称：`__Host-website_session`
- Max-Age：604800 秒（7 天）
- 属性：`Path=/`、`HttpOnly`、`Secure`、`SameSite=Lax`、无 `Domain`
- OpenAPI 已声明 `sessionCookie`（`apiKey` / `cookie`），并为受保护 Operation 添加 `security`；公开 Operation 不继承全局安全要求。
- `__Host-` 前缀 + `Secure` 要求 HTTPS；本地纯 HTTP 环境下的 Cookie 行为需在联调时验证。

#### API-002：CSRF

- Header：`X-CSRF-Token`
- 安全方法 `GET` / `HEAD` / `OPTIONS` 自动跳过 CSRF 校验。
- 需要 CSRF 的不安全操作：
  - `POST /api/v1/user/auth/logout`
  - `PATCH /api/v1/user/me`
  - `POST /api/v1/user/me/avatar`
  - `DELETE /api/v1/user/me/avatar`
  - `POST /api/v1/user/me/password`
  - `DELETE /api/v1/user/me/sessions/{sessionId}`
  - `POST /api/v1/admin/users`
  - `PATCH /api/v1/admin/users/{id}`
  - `DELETE /api/v1/admin/users/{id}`
  - `PATCH /api/v1/admin/users/{id}/status`
  - `POST /api/v1/admin/users/{id}/password`
  - `POST /api/v1/admin/users/{id}/avatar`
  - `DELETE /api/v1/admin/users/{id}/avatar`
  - `PATCH /api/v1/admin/users/bulk/status`
  - `POST /api/v1/admin/users/bulk/delete`
  - `PATCH /api/v1/admin/settings/{target}`
  - `POST /api/v1/media`
  - `DELETE /api/v1/media/{id}`
  - 私有 `/storage` 内容在 Handler 内额外校验 CSRF
- 失败错误码：`CSRF_TOKEN_INVALID`，HTTP 403。
- OpenAPI 已在受保护写操作上声明可选 `X-CSRF-Token` Header；运行时仍严格校验，Axios 统一注入。

#### API-003：登录 CSRF

- 后端已确认：注册与登录不挂认证，也不要求 CSRF；登录成功响应返回 `csrfToken`。
- 后续认证写请求使用该 Token，通过 `X-CSRF-Token` 发送；`GET /user/auth/csrf` 可在已有 Session 时重新获取。
- 未发现登录路由的显式 Origin / Referer 校验；CORS 只控制响应头，不直接拒绝请求。
- 当前风险缓解：JSON Content-Type、浏览器 CORS 预检、精确 Origin 白名单、`SameSite=Lax` Session Cookie。
- 前端实现不得为登录/注册自行发明 Login CSRF Token；如需更强防护，应由后端新增 Origin/Referer 校验或预认证 CSRF。

#### API-004：CORS

- `CORS_ORIGINS` 为精确 Origin 白名单，逗号分隔；默认空数组表示不启用 CORS。
- 可信 Origin 返回 `Access-Control-Allow-Origin` + `Access-Control-Allow-Credentials: true` + `Vary: Origin`。
- 预检允许方法：`GET`、`HEAD`、`POST`、`PUT`、`PATCH`、`DELETE`、`OPTIONS`。
- 预检允许请求头：`Content-Type`、`X-CSRF-Token`；不开放 `Authorization`。
- 后端 `.env` 已配置 `CORS_ORIGINS`（具体值不写入文档）；部署时必须包含前端实际 Origin。

#### API-005 / API-006：401 与 403 语义

- 401：
  - 登录失败：`INVALID_CREDENTIALS`
  - Session 缺失、无效、过期或撤销：`AUTH_REQUIRED`
  - Session 过期与完全缺失未进一步区分，前端统一按“未认证”处理。
- 403：
  - CSRF 失败：`CSRF_TOKEN_INVALID`
  - 角色不足：`ROLE_FORBIDDEN`
  - 账号状态：`ACCOUNT_BANNED`、`ACCOUNT_DISABLED`、`ACCOUNT_DELETED`
  - 注册关闭：`REGISTRATION_DISABLED`
- 其他稳定错误码：
  - `RATE_LIMITED`（429，带 `Retry-After`）
  - `NOT_FOUND`、`USER_NOT_FOUND`、`SESSION_NOT_FOUND`、`MEDIA_NOT_FOUND`
  - `EMAIL_TAKEN`、`SESSION_NOT_ACTIVE`、`INVALID_STATUS_TRANSITION`
  - `VALIDATION_ERROR`、`INVALID_JSON`、`UNSUPPORTED_MEDIA_TYPE`、`PAYLOAD_TOO_LARGE`、`MEDIA_RANGE_NOT_SATISFIABLE`

错误响应结构：

```json
{
  "error": {
    "code": "STABLE_MACHINE_CODE",
    "message": "Human-readable message",
    "details": [
      {
        "field": "optional.field",
        "code": "INVALID_FORMAT",
        "message": "detail"
      }
    ]
  }
}
```

- 没有 `requestId` 字段。
- `details` 是数组，元素包含稳定 `code` 和 `message`，字段级错误可带 `field`。

### 7.4 P1 / P2 确认结果

| 编号    | 结论                                                                                                                                                                                                             |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API-007 | 已解决：当前 36 个操作均有唯一 `operationId`，包括 `headStorageObject`。                                                                                                                                         |
| API-008 | 已解决：`components.schemas` 已抽取 21 个模型，覆盖 User、Session、Media、Settings、错误响应等。                                                                                                                 |
| API-009 | 已解决：错误响应统一引用 `ErrorResponse`；Health 503 保留 `HealthResponse`。                                                                                                                                     |
| API-010 | 已解决：不声明 `servers`，前端使用 `VITE_API_BASE_URL` 表示后端 Origin。                                                                                                                                         |
| API-011 | 部分解决：仍为 5 个 Tag，auth/account 都在 `user` 下；可按后续生成需要再拆。                                                                                                                                     |
| API-012 | 部分解决：状态写操作 status 已使用 enum；角色修改 API 与创建用户 role 字段已移除。                                                                                                                               |
| API-013 | 已解决（2026-12-17）：OpenAPI 补齐注册 email/nickname 与登录 email 长度约束；昵称 Unicode pattern、密码 24 字节、trim/域名归一化等不可表达规则由 Shared Validation 与 Backend 运行时保持一致，详见契约规范 §15。 |
| API-014 | 已解决：个人 Session 列表 `pageSize` 固定 20（`z.literal`）；admin/media 分页为正整数。                                                                                                                          |
| API-015 | 已解决：users、media、health 的时间戳均为 Unix 秒（`z.number().int().nonnegative()`）。                                                                                                                          |
| API-016 | 已解决（2026-12-17）：`createdFrom` / `createdTo` / `minSize` / `maxSize` OpenAPI 已改为 optional integer，不再 nullable；生成 Model 与运行时查询一致。                                                          |
| API-017 | 已确认：Settings 响应为 `Record<string, unknown>`，OpenAPI 使用宽泛 `additionalProperties`。                                                                                                                     |
| API-018 | 已确认：PATCH Settings 请求体 `additionalProperties: true`，无 `oneOf`；运行时按 `target` 是否已知区分单项更新与分组更新。                                                                                       |
| API-019 | 已解决：Storage GET/HEAD 声明 binary、Range、206/416 和响应 Header；HEAD 无响应主体。                                                                                                                            |
| API-020 | 已确认：`storage_key` 是既定参数名；运行时用通配符接收路径，OpenAPI 登记为单参数。                                                                                                                               |
| API-021 | 已解决：503 响应的 `status` 为 `degraded`、`database.status` 为 `down`；枚举为 `ok` 或 `degraded`。                                                                                                              |
| API-022 | 已解决：`PATCH /user/me` 允许空对象；OpenAPI 未声明 `minProperties`，与运行时一致。                                                                                                                              |

说明：

- P0 已确认并已写入 OpenAPI 契约；Auth / CSRF 已进入实现。
- API-003 已确认登录/注册不要求 CSRF；登录响应返回后续写请求所需 Token。后端未提供显式 Login CSRF Token，剩余风险见 §7.3。
- 2026-12-17 契约对齐：API-013、API-016 已解决；头像 2 MiB 服务端限制、批量 `ids` `uniqueItems: true` 与媒体/头像上传描述已同步；Settings API-017/API-018 仍作为明确例外（D-005），后续单独设计。
- 仍未解决或保留的字段级问题必须继续保持“未知”，不得通过前端猜测补齐字段、错误码或安全配置。

### 7.5 2026-12-13 契约补全结果（历史记录）

以下为 2026-12-13 补全时的统计与结论，当前统计见 §7.1。

- 32 operations / 20 components / 1 securityScheme。
- 5 个公开操作、2 个 Storage 匿名或 Session、25 个必须 Session。
- 16 个操作声明可选 `X-CSRF-Token`；运行时仍严格校验。
- 429 覆盖全部 32 个操作；405 覆盖 31 个非 Health 操作；415/413 覆盖 11 个带请求体操作。
- Settings 与 Media/Storage 的缺失 403/404/503 等状态已补齐。
- Storage GET/HEAD 已声明 binary、Range、206/416 和响应 Header。
- 仍保留的契约瑕疵：API-011 Tags 粒度、API-017/018 Settings 动态契约、API-020 storage_key 命名（既定接口语义）等；API-003 Login CSRF 剩余风险由后端安全评审决定。
- 最终后端 HEAD `9cd3790`，Console HEAD `747c56d`。
