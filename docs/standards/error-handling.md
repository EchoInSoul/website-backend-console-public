# 错误处理规范

> 状态：Stage 5.1 规范；Stage 5.3 已完成代码整改
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：Stage 3 [API 集成架构](../architecture/api-integration-architecture.md)、[当前 API 领域映射](../architecture/current-api-domain-map.md)
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为历史基线；Stage 5.2 已复核当前工作区，Stage 5.3 已完成代码整改；后续以实际工作区为准。

## 1. 错误分类

| 类型         | 示例                         | 主要处理层             |
| ------------ | ---------------------------- | ---------------------- |
| 传输错误     | 网络失败、超时、取消         | Axios + Query          |
| HTTP 错误    | 400、401、403、404、409、5xx | Feature + 统一错误适配 |
| 业务错误     | 状态转换非法、邮箱已占用     | Feature                |
| 表单校验错误 | 字段必填、格式错误           | 表单 / Feature         |
| 程序异常     | 未捕获异常、渲染错误         | Router / 全局边界      |

- MUST：区分上述类型，不把所有错误统一转成“页面不存在”或通用 Toast。
- MUST：错误处理不得吞掉异常；catch 后必须处理、转换或重新抛出。

## 2. 分层职责

### Axios / 传输层

- MUST：统一提取 HTTP 状态、稳定错误码、消息和详情。
- MUST：保留可诊断信息，但不向 UI 暴露服务端堆栈或敏感细节。
- MUST NOT：在 Axios 拦截器中无条件弹出 Toast 或执行页面跳转。
- MUST NOT：在传输层做业务权限判断。

当前实现：

- `src/integrations/api/api-error.ts` 统一归一化为 `ApiError`。
- 后端错误体为 `{ error: { code, message, details: [] } }`。
- 后端当前没有 `requestId`；`ApiError.requestId` 为可选预留。
- Stage 5.3 已补充 `api-error.test.ts`，覆盖标准 envelope、非标准错误体、普通 Error、无 response 网络错误和未知值。

### TanStack Query

- MUST：保留查询/变更的 loading、error、success 状态。
- MUST：重试策略集中配置，不在每个 Query 重复实现。
- MUST NOT：在 Query 层直接决定 Toast 文案或页面跳转。

### Feature

- MUST：把错误码映射为业务可理解的反馈。
- MUST：区分预期业务错误和意外错误。
- MUST：表单字段错误映射到对应字段；非字段错误展示为局部或页面级提示。
- MUST NOT：重复实现同一套网络错误解析。

### UI / 路由

- MUST：局部错误优先局部展示；影响整页时使用页面错误状态；无法局部消化时才进入全局提示。
- MUST：同一个错误不得由多个层重复弹出 Toast / Sonner。
- MUST：错误页面不得把网络错误、权限错误统一伪装成 404。

## 3. 后端稳定错误码

已确认的关键错误码：

| HTTP | code                                                                     | 含义                           |
| ---- | ------------------------------------------------------------------------ | ------------------------------ |
| 401  | `INVALID_CREDENTIALS`                                                    | 登录凭据错误                   |
| 401  | `AUTH_REQUIRED`                                                          | Session 缺失、无效、过期或撤销 |
| 403  | `CSRF_TOKEN_INVALID`                                                     | CSRF Token 缺失或不匹配        |
| 403  | `ROLE_FORBIDDEN`                                                         | 角色权限不足                   |
| 403  | `ACCOUNT_BANNED` / `ACCOUNT_DISABLED` / `ACCOUNT_DELETED`                | 账号状态限制                   |
| 403  | `REGISTRATION_DISABLED`                                                  | 注册关闭                       |
| 409  | `EMAIL_TAKEN`                                                            | 邮箱已注册                     |
| 409  | `SESSION_NOT_ACTIVE`                                                     | Session 已过期或撤销           |
| 409  | `INVALID_STATUS_TRANSITION`                                              | 状态转换非法                   |
| 404  | `NOT_FOUND` / `USER_NOT_FOUND` / `SESSION_NOT_FOUND` / `MEDIA_NOT_FOUND` | 资源不存在                     |
| 429  | `RATE_LIMITED`                                                           | 限流，带 `Retry-After`         |
| 400  | `VALIDATION_ERROR` / `INVALID_JSON`                                      | 请求校验失败                   |
| 415  | `UNSUPPORTED_MEDIA_TYPE`                                                 | Content-Type 不支持            |
| 413  | `PAYLOAD_TOO_LARGE`                                                      | 请求体过大                     |
| 416  | `MEDIA_RANGE_NOT_SATISFIABLE`                                            | Range 不满足                   |

- MUST：根据稳定 `code` 区分业务分支，不依赖 `message` 文本。
- MUST：401 与 403 不得简单合并处理。
- MUST：`CSRF_TOKEN_INVALID` 与 `ROLE_FORBIDDEN` 必须区分；不能所有 403 都刷新 CSRF。
- MUST：登录失败（`INVALID_CREDENTIALS`）不得触发全局 Session 过期流程。

## 4. 取消与并发

- MUST：Query 的 `AbortSignal` 传递到生成 API 函数和 Axios。
- Stage 5.3 已验证链路：`queryFn` → `AbortSignal` → Orval 生成函数 → 自定义 mutator → Axios 请求配置；`orval-mutator.test.ts` 覆盖了 signal 透传。若链路不支持，记录具体问题，不在规范整改中顺手改变 API 行为。
- MUST：取消请求不应作为用户可见错误提示。
- MUST：并发 401 不得导致多次重复跳转；认证状态变化应集中协调。

## 5. 用户反馈层级

- 字段错误：表单字段下方。
- 局部操作错误：按钮/卡片/局部区域。
- 页面加载错误：页面错误状态，提供重试。
- 全局不可恢复错误：应用级错误边界。
- 网络错误 / 5xx：可恢复提示，不展示服务端内部细节。

## 6. 日志与安全

- MUST NOT：记录 Session Cookie、CSRF Token、密码或完整敏感响应体。
- SHOULD：记录稳定错误码、请求方法和路径（当前后端已经这样做）。
- MUST：错误上报只包含诊断所需的最小信息。

## 7. 认证 / CSRF 边界

- MUST：Session Cookie 由浏览器管理，前端不读取 HttpOnly Cookie。
- MUST：CSRF Token 保存在受控的认证适配层，不写入 URL 或日志。
- MUST：认证、CSRF 和错误协议在本阶段不被改变；发现问题先记录并单独提出。

## 8. 测试

- SHOULD：`normalizeApiError` 覆盖：
  - Axios 错误带标准错误 envelope；
  - 非标准错误体；
  - 非 Error 值；
  - 无响应（网络错误）。
- SHOULD：401/403 的 UI 分支在 Feature 测试中覆盖。
- MUST：测试不调用真实后端；使用单元测试或 MSW。

## 9. 自动化与人工检查

| 规则         | 工具            | 当前状态                        |
| ------------ | --------------- | ------------------------------- |
| 错误归一化   | 单元测试        | 已覆盖（Stage 5.3）             |
| 401/403 分支 | 代码审查 + 测试 | 人工                            |
| 重复 Toast   | 代码审查        | 人工                            |
| 敏感信息泄露 | 代码审查        | 人工                            |
| 取消链路     | 单元测试        | 已覆盖 signal 透传（Stage 5.3） |

## 10. 检查清单

- [ ] 错误类型分类正确，没有全部转成通用错误。
- [ ] 使用稳定错误码区分 401 / 403 / CSRF / 权限。
- [ ] 同一错误没有重复 Toast。
- [ ] 没有吞掉异常。
- [ ] 取消请求不产生用户可见错误。
- [ ] 没有记录或展示敏感信息。
- [ ] 没有改变现有认证 / CSRF 协议。
