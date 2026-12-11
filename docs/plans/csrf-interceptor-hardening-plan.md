# CSRF Interceptor Hardening 实施计划

> 范围：在现有 CSRF interceptor 基础上做小范围安全加固
>
> 日期：2026-12-12
>
> 状态：已实施（2026-12-12）；实施记录见 `docs/plans/stage-3-implementation-record.md` 的 Task 7C
>
> 不包含：重写 Axios 客户端、改变后端接口、扩展业务 UI

## 1. 目标

修复当前 CSRF 拦截器的四个边界问题：

1. 401 清理 Token 的语义不准确。
2. Token 可能发送到第三方域名。
3. 请求体不可重放时仍自动重试。
4. 并发刷新与登录/登出生命周期存在竞争。

保持现有正确基础：

- 非安全方法自动附加 `X-CSRF-Token`。
- 登录/注册不发送 CSRF。
- `403 CSRF_TOKEN_INVALID` 刷新 Token 并最多重试一次。
- 后端保证 CSRF 校验在业务 Handler 之前执行。

## 2. 401 清理语义

不能仅根据 HTTP 401 清除 Token。按后端错误码判断：

| 错误码                | Token 处理                             |
| --------------------- | -------------------------------------- |
| `AUTH_REQUIRED`       | 清除 Token，视为 Session 失效          |
| `INVALID_CREDENTIALS` | 不清除已有 Token                       |
| 其他 401              | 默认不清除，除非调用方明确处理认证重置 |

登录失败不得误清除当前有效 Session 的 CSRF Token。

## 3. Token 目标限制

区分“配置的 API Base URL”和“调用方传入的请求 URL”：

| 请求形式                           | 发送 CSRF               |
| ---------------------------------- | ----------------------- |
| 相对 API 路径                      | 是，需满足 API 路径前缀 |
| 配置的绝对 API Base URL + 相对路径 | 是                      |
| 调用方传入的绝对 URL               | 否                      |
| 协议相对 URL `//example.com`       | 否                      |
| 跨 Origin URL                      | 否                      |
| API 路径前缀之外                   | 否                      |

路径前缀必须按路径边界匹配：

- 前缀 `/api`：允许 `/api/v1/users`。
- 前缀 `/api`：拒绝 `/api-evil/users`。
- 使用 URL 规范化处理 `..`、重复斜杠等路径。

不允许请求级 `baseURL` 覆盖实例配置的 API 目标。

## 4. 请求体重放安全

自动重试前检查请求体是否可重复发送：

| 请求体                                         | 自动重试     |
| ---------------------------------------------- | ------------ |
| 普通 JSON / 字符串 / 普通对象                  | 允许         |
| `FormData`                                     | 允许，需测试 |
| `Blob` / `File`                                | 允许，需测试 |
| `ArrayBuffer` / TypedArray / `URLSearchParams` | 允许         |
| 不可重复读取的 Stream / `ReadableStream`       | 禁止         |

不可重放时保留原始 `CSRF_TOKEN_INVALID` 错误，不重试。

后端契约：CSRF 校验必须在业务 Handler 之前执行；实现记录中固定这条保证，后续新增受保护写接口不得破坏。

## 5. Single-flight 与 Session Generation

- 同一 Session generation 内的 CSRF 刷新共享一个 Promise。
- 刷新开始时记录 `sessionGeneration`。
- 刷新成功后只有 generation 未变化才允许写入 Token 和重试原请求。
- 登录、登出、认证状态重置递增 generation。
- 旧 Promise 的 `finally` 只能清理自己，不得清除新创建的刷新 Promise。
- 刷新失败时：
  - 刷新错误传播给调用方。
  - `AUTH_REQUIRED` 清除 Token。
  - 不把最初的 403 冒充成刷新错误。
- 重试错误直接传播，不能被刷新错误的 catch 捕获。

## 6. 生命周期

- 登录成功：开始新 generation，写入登录响应中的 CSRF Token。
- Session 恢复：`/user/me` 成功后获取 `/user/auth/csrf`；发请求前记录 generation，写入前再次比对，期间发生登出/登录则丢弃结果并报错。
- 登出成功：清除 Token、auth Query，并递增 generation。
- `AUTH_REQUIRED`：清除 Token，视为未认证。
- `INVALID_CREDENTIALS`：保留 Token。
- 登出与刷新并发时，旧刷新结果不得写回或重试旧请求。

## 7. 测试清单

### 错误传播

- 刷新返回 401：调用方收到 401，而不是原始 403。
- 刷新返回 500：调用方收到 500。
- 重试返回 500：调用方收到重试错误。
- 重试仍返回 CSRF 错误：最多重试一次，错误可定位。
- 刷新失败后旧 Token 被清除。

### 401 语义

- `INVALID_CREDENTIALS` 不清除已有 Token。
- `AUTH_REQUIRED` 清除 Token。
- 登录失败后已有 Token 保持不变。

### Origin / 路径

- 相对 API 路径允许。
- 配置 Base URL + 相对路径允许。
- 绝对 URL 拒绝。
- 协议相对 URL 拒绝。
- 跨 Origin URL 拒绝。
- `/api` 前缀匹配 `/api/v1`，拒绝 `/api-evil`。
- `..` 规范化后越界路径拒绝。

### 请求体

- JSON 重试。
- FormData 重试。
- Blob / File 重试。
- 流对象不重试。
- 不重试时保留原始 CSRF 错误。

### 并发与生命周期

- 两个并发 403 只触发一次 `/csrf`。
- 两个请求各重试一次，使用同一新 Token。
- 刷新失败时所有等待请求收到同一个刷新错误。
- 登出/登录递增 generation，旧刷新结果不写入。
- 旧刷新 Promise 的 finally 不清理新 Promise。
- Session 恢复期间登出，`syncCsrfToken` 不写回旧 Token。
- 登录、Session 恢复、登出生命周期测试。

## 8. 验收

- `pnpm check` 通过。
- `pnpm check:full` 通过。
- 新增测试覆盖上述边界。
- 不改变后端、生成代码、路由和业务行为。
