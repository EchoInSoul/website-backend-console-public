# Stage 3 实施记录

> 对应计划：`docs/plans/stage-3-openapi-and-api-integration-plan.md`
>
> 开始时间：2026-12-11
>
> 状态：前置工作已完成，实现待依赖批准与后端 P0 确认

---

## Task 0：固定当前 OpenAPI 基线

### 执行结果

- 快照文件：`openapi/backend.openapi.json`
- 来源：`http://localhost:3001/api/v1/openapi.json`
- 获取日期：2026-12-11
- 后端提交：`f6e452e`
- 契约版本：OpenAPI `3.1.0` / `info.version` `1.0.0`
- 统计：24 paths / 31 operations / 5 tags
- `components.schemas`：0
- `components.securitySchemes`：0
- `servers`：未声明
- SHA256：`92b97933af661e272e42b1fff4b5d12c53c6a77a3da6cbda6c6d38fc9120e474`

### 验证结果

- 后端健康检查 `GET /api/v1/health` 返回 200，数据库状态为 `up`。
- 快照 JSON 可解析，`openapi` 字段为 `3.1.0`。
- 路径与 operation 统计与 `current-api-domain-map.md` 一致。
- 健康检查响应的 `timestamp` 实测为 Unix 秒（示例 `1797004401`）；其他接口时间单位仍待后端确认。

---

## 文档拆分与修订

### 新增文件

- `docs/architecture/api-integration-architecture.md`
- `docs/standards/api-contract-conventions.md`
- `docs/standards/current-api-domain-map.md`
- `docs/plans/stage-3-openapi-and-api-integration-plan.md`
- `docs/plans/stage-3-implementation-record.md`

### 删除文件

- `docs/plans/Stage-3-OpenAPI-and-API-Integration-Design.md`（未跟踪草稿，内容已完整拆分并修订）。

### 关键修订

- 契约快照从“建议路径”更新为已建立的 `openapi/backend.openapi.json`，并记录来源、后端提交、日期与 SHA256。
- 补充生成代码治理：纳入 Git、ESLint / Prettier 忽略、`orval.config.ts` 纳入类型检查、`api:check` 逐文件比较。
- 补充 `.env.example` 与 `VITE_API_BASE_URL` 校验要求。
- 明确 P0 门禁：Tasks 3–6 与 Health 切片可先行；Task 7 Auth/CSRF 必须等待后端 P0 答案。
- 将 Axios 参考链接修正为官方 `axios-http.com`。
- `.prettierignore` 新增 `openapi`，保护契约快照不被格式化。
- `docs/README.md` 已纳入 API 架构、契约规范、当前契约审查与 Stage 3 计划/记录。

### 契约确认状态

- API-001 至 API-022 全部标记为“待后端确认”。
- P0（API-001 至 API-006）是 Auth/Account 垂直切片与 CSRF 集成的阻塞项。
- P1 / P2 影响生成质量与字段准确性，但不阻塞 Health 切片和基础设施搭建。

---

## 验证

- 所有本地文档链接与锚点：已校验，全部有效。
- `pnpm format:check`：通过。
- 快照 SHA256 在格式化后保持不变。
- `git diff --check`：通过。
- 变更范围：`docs/`、`openapi/` 与 `.prettierignore`；未修改 `src/`、依赖或构建配置。

---

## 未开始事项

- Axios、Orval、TanStack Query 的版本确认与安装。
- API 测试 mock 方案（MSW 或 Axios adapter）选型与依赖批准。
- `src/integrations/api`、`src/integrations/query` 实现。
- Task 1 后端契约问题确认（API-001 至 API-022）。
- 首个 API 垂直切片。

## 下一步门禁

1. 批准依赖版本与测试 mock 方案。
2. 后端逐项回答 P0 契约问题。
3. 在批准后执行 Tasks 3–6 与 Health 垂直切片；Task 7 继续等待 P0。
