# 当前 OpenAPI 领域映射与契约审查

> 契约状态：后端已实现部分功能，不代表最终 API 完整范围
>
> 契约快照：`openapi/backend.openapi.json`
>
> 来源：`http://localhost:3001/api/v1/openapi.json`
>
> 获取日期：2026-12-11；后端提交：`f6e452e`
>
> 统计：24 paths / 31 HTTP operations / 5 tags；`components.schemas` 0；`securitySchemes` 0；未声明 `servers`
>
> 确认状态：API-001 至 API-022 均待后端逐项确认

## 1. 当前接口覆盖

| 当前领域       | 路径 / 操作                                                                                                                                     | 操作数 | 说明                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -----: | ------------------------------------------ |
| Health         | `GET /api/v1/health`                                                                                                                            |      1 | 服务与数据库健康状态。                     |
| Auth           | `POST /api/v1/user/auth/register`、`POST /api/v1/user/auth/login`、`POST /api/v1/user/auth/logout`、`GET /api/v1/user/auth/csrf`                |      4 | 注册、登录、退出、CSRF Token。             |
| Account        | `GET/PATCH /api/v1/user/me`、`POST /api/v1/user/me/password`、`GET /api/v1/user/me/sessions`、`DELETE /api/v1/user/me/sessions/{sessionId}`     |      5 | 当前用户、个人资料、密码、个人会话。       |
| Admin Users    | `POST/GET /api/v1/admin/users`、`GET/PATCH /api/v1/admin/users/{id}`、`PATCH .../status`、`PATCH .../role`、`POST .../password`                 |      7 | 管理员用户 CRUD / 状态 / 角色 / 密码管理。 |
| Admin Sessions | `GET/DELETE /api/v1/admin/users/{id}/sessions`、`DELETE .../sessions/{sessionId}`、`GET /api/v1/admin/sessions`                                 |      4 | 目标用户会话、全局会话与撤销。             |
| Settings       | `GET /api/v1/settings/public`、`GET /api/v1/settings/public/{group}`、`GET /api/v1/admin/settings`、`GET/PATCH /api/v1/admin/settings/{target}` |      5 | 公共和管理端设置。                         |
| Media          | `POST/GET /api/v1/media`、`GET/DELETE /api/v1/media/{id}`、`GET /storage/{storage_key}`                                                         |      5 | 上传、媒体列表、详情、删除、文件读取。     |
| **总计**       | **24 paths**                                                                                                                                    | **31** | 当前已实现部分接口。                       |

说明：后端 Tag 目前为 `health`、`user`、`admin`、`settings`、`media`。Tag 是契约分组，不要求前端 Feature 目录与 Tag 一一相同。

## 2. 候选前端 Feature 映射

| 候选 Feature            | 对应接口                          | 当前是否有接口依据 | 建议                                                          |
| ----------------------- | --------------------------------- | ------------------ | ------------------------------------------------------------- |
| `auth`                  | 注册、登录、退出、CSRF            | 有                 | 当前可设计；认证存储实现仍有待确认契约。                      |
| `account`               | `/user/me*`、个人 sessions        | 有                 | 当前可设计；个人资料与个人会话归属账户领域。                  |
| `admin/users`           | `/admin/users*` 及用户子资源      | 有                 | 建议作为 admin 区域下独立能力。                               |
| `admin/sessions`        | `/admin/sessions*`、用户会话撤销  | 有                 | 可独立管理或作为 admin 的子模块，最终按页面规模确定。         |
| `settings`              | `/settings/*`、`/admin/settings*` | 有                 | 当前可设计，但动态设置 Schema 需后端完善。                    |
| `media`                 | `/media/*`、`/storage/*`          | 有                 | 当前可设计；二进制与 Range 访问需单独规范。                   |
| `system-health`         | `/health`                         | 有                 | 若有管理界面则作为 Feature；若只是探活则留在诊断/基础设施层。 |
| `projects`              | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                    |
| `tasks`                 | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                    |
| `members`               | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                    |
| `comments / activities` | 尚无                              | 无                 | 不创建空 Feature，等待后端接口和业务需求。                    |

推荐候选目录（不要求现在创建）：

```text
features/
├── auth/
├── account/
├── admin/
│   ├── users/
│   └── sessions/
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

当前 OpenAPI 尚不能确认：

- Session Cookie 实际名称及 Cookie 属性。
- CSRF Header 名称。
- 哪些写操作必须携带 CSRF Token。
- 登录请求本身如何防御 Login CSRF。
- 跨源部署 CORS 允许的 Origin 与 Credentials 策略。
- Session 失效与 CSRF 失败的稳定机器错误码。

这些是认证集成的后端契约待确认项，不能由前端自行猜测。

## 4. OpenAPI 契约问题清单

### P0：认证与安全集成前必须确认

| 编号    | 问题                                  | 影响                                       | 需要后端提供                                                                              |
| ------- | ------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| API-001 | Session Cookie 未声明 security scheme | OpenAPI 无法表达需登录操作                 | Cookie 名称及 `apiKey` in `cookie` 安全方案；按操作声明 `security`。                      |
| API-002 | CSRF Header 名称与适用操作未定义      | Axios 无法可靠附加 Token                   | 精确 Header 名称、所有受保护写操作清单、Token 失败错误码。                                |
| API-003 | 登录前 CSRF 机制未说明                | 当前 CSRF 端点需要认证，无法解释登录前防护 | 明确 Login CSRF 的服务端防护策略。                                                        |
| API-004 | 跨源 Cookie / CORS 行为未说明         | 可能出现浏览器不保存或不发送 Cookie        | 前端 Origin、Credentials、Cookie SameSite/Secure/HttpOnly/Domain/Path 策略。              |
| API-005 | 403 未区分 CSRF 与权限失败            | 前端可能错误刷新 Token 或误导用户          | 稳定机器错误码，例如 CSRF_INVALID 与 INSUFFICIENT_ROLE（名称由后端确定）。                |
| API-006 | 401 语义不够结构化                    | 登录失败与 Session 过期不能可靠区分        | 错误 Schema / 错误码区分 INVALID_CREDENTIALS、AUTH_REQUIRED、SESSION_EXPIRED 等实际场景。 |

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
| API-012 | 用户角色/状态部分写操作仅 `string`                 | 生成类型过宽                           | 为 role、status 声明与实际业务一致的 enum。                          |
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

## 5. 建议 operationId 清单

以下是建议命名，最终应结合后端命名习惯统一。每个 operationId 必须全局唯一并在 API 路径变化时保持稳定（除非操作语义改变）。

| Method | Path                                            | 建议 operationId            |
| ------ | ----------------------------------------------- | --------------------------- |
| GET    | `/api/v1/health`                                | `getHealth`                 |
| POST   | `/api/v1/user/auth/register`                    | `registerUser`              |
| POST   | `/api/v1/user/auth/login`                       | `loginUser`                 |
| POST   | `/api/v1/user/auth/logout`                      | `logoutUser`                |
| GET    | `/api/v1/user/auth/csrf`                        | `getCsrfToken`              |
| GET    | `/api/v1/user/me`                               | `getCurrentUser`            |
| PATCH  | `/api/v1/user/me`                               | `updateCurrentUser`         |
| POST   | `/api/v1/user/me/password`                      | `changeCurrentUserPassword` |
| GET    | `/api/v1/user/me/sessions`                      | `listCurrentUserSessions`   |
| DELETE | `/api/v1/user/me/sessions/{sessionId}`          | `revokeCurrentUserSession`  |
| POST   | `/api/v1/admin/users`                           | `createAdminUser`           |
| GET    | `/api/v1/admin/users`                           | `listAdminUsers`            |
| GET    | `/api/v1/admin/users/{id}`                      | `getAdminUser`              |
| PATCH  | `/api/v1/admin/users/{id}`                      | `updateAdminUserProfile`    |
| PATCH  | `/api/v1/admin/users/{id}/status`               | `updateAdminUserStatus`     |
| PATCH  | `/api/v1/admin/users/{id}/role`                 | `updateAdminUserRole`       |
| POST   | `/api/v1/admin/users/{id}/password`             | `resetAdminUserPassword`    |
| GET    | `/api/v1/admin/users/{id}/sessions`             | `listAdminUserSessions`     |
| DELETE | `/api/v1/admin/users/{id}/sessions`             | `revokeAdminUserSessions`   |
| DELETE | `/api/v1/admin/users/{id}/sessions/{sessionId}` | `revokeAdminUserSession`    |
| GET    | `/api/v1/admin/sessions`                        | `listAdminSessions`         |
| GET    | `/api/v1/settings/public`                       | `getPublicSettings`         |
| GET    | `/api/v1/settings/public/{group}`               | `getPublicSettingsGroup`    |
| GET    | `/api/v1/admin/settings`                        | `getAdminSettings`          |
| GET    | `/api/v1/admin/settings/{target}`               | `getAdminSettingsTarget`    |
| PATCH  | `/api/v1/admin/settings/{target}`               | `updateAdminSettingsTarget` |
| POST   | `/api/v1/media`                                 | `uploadMedia`               |
| GET    | `/api/v1/media`                                 | `listMedia`                 |
| GET    | `/api/v1/media/{id}`                            | `getMedia`                  |
| DELETE | `/api/v1/media/{id}`                            | `deleteMedia`               |
| GET    | `/storage/{storage_key}`                        | `getStorageObject`          |

## 6. 重要说明

- 上述清单只覆盖当前提供的 31 个 operation。
- 项目、任务、成员、评论、活动等尚未提供接口，不等于最终系统不需要这些功能。
- 当前 Feature 映射是 provisional（暂定），不得据此创建未来空目录。
- 后端契约修订必须以真实后端实现为依据；前端不得替后端虚构字段、错误码或安全配置。

## 7. 契约确认状态

### 7.1 快照校验

- 文件：`openapi/backend.openapi.json`
- JSON 可解析；`openapi` 为 `3.1.0`；`info.version` 为 `1.0.0`。
- 24 paths / 31 operations，与本文档统计一致。
- `components.schemas` 为空，`components.securitySchemes` 为空，未声明 `servers`。
- SHA256：`92b97933af661e272e42b1fff4b5d12c53c6a77a3da6cbda6c6d38fc9120e474`。

### 7.2 确认进度

| 范围 | 项目                                                             | 状态       |
| ---- | ---------------------------------------------------------------- | ---------- |
| P0   | API-001 至 API-006（认证、Session Cookie、CSRF、CORS、错误码）   | 待后端确认 |
| P1   | API-007 至 API-011（operationId、Schema、错误体、servers、Tags） | 待后端确认 |
| P2   | API-012 至 API-022（字段约束、分页、时间戳、Settings、Storage）  | 待后端确认 |

说明：

- P0 未确认前，允许进行 Orval/Axios/Query 基础设施与 Health 垂直切片；Auth/Account 垂直切片与 CSRF 集成必须等待 P0 答案。
- 健康检查响应中的 `timestamp` 实测为 Unix 秒（示例 `1797004401`），但其他接口的时间单位仍需后端确认，不能据此推断全站一致。
- 所有未确认项必须在代码中保持“未知”，不得通过前端猜测补齐字段、错误码或安全配置。
