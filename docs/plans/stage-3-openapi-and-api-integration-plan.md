# Stage 3：OpenAPI 契约审查与 API 集成实施计划

> 阶段：Stage 3 — OpenAPI Contract & API Integration
>
> 状态：API 基础设施与 P0 契约确认已完成（2026-12-12）；OpenAPI 安全契约补全已完成（2026-12-13）；本计划为历史阶段记录，后续运行时与 UI 已实施
>
> 当前生成策略说明：本计划中的 Axios-only / 不生成 React Query Hooks 是 Stage 3 当时的历史决策，已由 [Orval + TanStack Query 全项目迁移计划](./orval-react-query-generation-adoption-plan.md)取代。
>
> 前置：Stage 1 工程基础规范；Stage 2 文件路由与 Feature 模块规范
>
> 当前契约快照（2026-12-16 管理员权限边界与 Session 管理接口精简后更新）：`openapi/backend.openapi.json`（OpenAPI 3.1.0，26 paths / 36 operations，后端 `b4b1666` 之后的管理员权限边界与 Session 管理接口精简工作区变更）；当前统计见 `docs/architecture/current-api-domain-map.md` §7.1，2026-12-13 补全记录见 §7.5
>
> 当前后端状态：部分功能已实现，现有契约仅为当前 API 基线

## 0. 文档结构

- 架构规范：[docs/architecture/api-integration-architecture.md](../architecture/api-integration-architecture.md)
- 契约规范：[docs/standards/api-contract-conventions.md](../standards/api-contract-conventions.md)
- 当前契约审查：[docs/architecture/current-api-domain-map.md](../architecture/current-api-domain-map.md)
- 本实施计划：`docs/plans/stage-3-openapi-and-api-integration-plan.md`
- 实施记录：[docs/plans/stage-3-implementation-record.md](stage-3-implementation-record.md)

## 1. 目标

建立可重复生成、统一传输、缓存职责清晰的 API 集成体系，并为后续未实现业务 API 留出稳定扩展机制。

完成后应具备：

- 可追踪的 OpenAPI 契约输入。
- Orval 类型与 Axios 请求函数自动生成。
- 单一 Axios 实例及自定义 mutator。
- TanStack Query Client / Provider。
- Feature 归属的 Query Key、Query Options 和 Mutation。
- Cookie Session + CSRF 的前端接入边界（以前后端约定完整为前提）。
- API 错误归一化及 204、上传、二进制响应处理。
- API 契约更新、重新生成和验收流程。

## 2. 已确认与暂定决策

### 已确认

- TanStack Start + SPA；不使用 SSR / BFF。
- Axios + Orval + TanStack Query。
- OpenAPI 为 API 类型与调用契约事实来源。
- Feature-Based Architecture；业务 Query 与 Mutation 归属对应 Feature。
- 生成代码禁止手工修改。
- 当前 OpenAPI 只覆盖后端已实现的部分功能。

### 本计划建议的实现决策（待最终审查）

1. Orval 第一版仅生成 API 类型和 Axios 请求函数，不生成 React Query Hooks。
2. 使用一个统一 Axios 实例和 Orval custom mutator。
3. Query Key / Query Options / Mutation 由 Feature 手写，以保留业务缓存策略控制权。
4. 将后端 OpenAPI 作为版本化快照输入 Orval，CI 不依赖实时 Swagger 服务。
5. 当前实现的 auth/account/admin/settings/media 作为首批 API 适配范围；projects/tasks 等未来接口按后端完成进度接入。

### 2.1 实施前置审批

本阶段会修改依赖与源码。截至 2026-12-12：

1. Axios、Orval、TanStack Query 已获批准并安装；MSW 已作为测试 mock 工具安装。
2. 后端 P0 契约答案仍未提供，Task 7（Cookie Session + CSRF）保持阻塞。
3. 本阶段不进行任何后端接口的运行时调用，也不实现 UI。

## 3. 阶段范围

### 本阶段包含

- 当前 OpenAPI 审查和差异记录。
- 后端安全契约确认（Cookie / CSRF / CORS / error codes）。
- OpenAPI Schema、operationId、Tags、错误、分页、Settings 和 Storage 契约改善建议。
- Orval 输入、输出和自定义 mutator 配置。
- Axios 实例与 Query 基础设施。
- API 生成客户端与基础设施的静态验收（不发起运行时请求，不做 UI）。

### 本阶段不包含

- 实现尚无后端 API 的项目、任务、成员业务。
- 设计完整后台界面或所有页面。
- 在前端实现后端业务规则。
- 引入 BFF、Server Functions 或 Server Routes。
- 将所有后端 API 一次性重写。
- 未经确认自行决定 Session Cookie 名称、CSRF Header、错误码、时间单位或 Settings 动态类型。

## 4. 实施任务

### Task 0：固定当前 OpenAPI 基线

**工作内容**

- 保存当前后端发布的完整 OpenAPI 文件快照。
- 确认契约来源：下载文件、稳定 URL、后端构建产物或版本化 package。
- 记录契约版本、来源、获取日期和 24 paths / 31 operations 统计。
- 校验 JSON 可解析及 OpenAPI 3.1.0 结构。
- 明确该快照是后端契约副本，不允许前端私自维护一份不同语义的 API。

**验收**

- Orval 有确定、可重复的本地输入。
- CI 不依赖临时外网 Swagger 页面。
- 快照与后端正式契约可追溯。

**执行结果（2026-12-11）**

- 快照文件：`openapi/backend.openapi.json`
- 来源：`http://localhost:3001/api/v1/openapi.json`
- 后端提交：`f6e452e`
- 契约：OpenAPI 3.1.0 / `info.version` 1.0.0
- 统计：24 paths / 31 operations；`components.schemas` 0；`securitySchemes` 0
- SHA256：`92b97933af661e272e42b1fff4b5d12c53c6a77a3da6cbda6c6d38fc9120e474`
- JSON 解析与结构校验通过。

### Task 1：完成后端 API 契约问题确认

**工作内容**

按 `docs/architecture/current-api-domain-map.md` 的 API-001 至 API-022 逐项与后端实现确认。

当前状态：P0 已按后端实现（`f6e452e`）确认；API-003 已确认登录/注册不要求 CSRF；P1/P2 结果见 `current-api-domain-map.md` §7.4。

优先确认 P0：

1. Session Cookie 名称和属性。
2. 需要 Session 的 endpoints。
3. CSRF Header 名称和所有受保护的写操作。
4. 登录前 Login CSRF 防护方式。
5. CORS Origin / Credentials / allowed headers。
6. 401、403、CSRF、权限失败的稳定错误码。

再处理 P1 / P2：

- operationId。
- components.schemas。
- 错误响应 body。
- server origin。
- Tags 粒度。
- 角色、状态、密码、邮箱约束。
- 分页、时间戳单位。
- Settings Schema。
- Storage 二进制与 Range Header。

**验收**

- P0 项目全部有明确答案。
- 未确认项清楚记录，不在前端代码中猜测。
- 后端愿意修正的契约问题有对应后端任务或版本计划。

**执行结果（2026-12-12）**

- 只读审查后端 `main` 分支 `f6e452e`。
- API-001、API-002、API-004、API-005、API-006 已确认。
- API-003（Login CSRF）已确认：注册/登录不要求 CSRF；登录响应返回后续写请求所需 Token；登录路由无显式 Origin/Referer 校验，残余风险已记录。
- P1 / P2 结果已写入 `docs/architecture/current-api-domain-map.md` §7.4。

### Task 2：建立 API 契约规范和生成输入

**工作内容**

- 将契约规范纳入 `docs/standards/api-contract-conventions.md`（已建立）。
- 确定 OpenAPI 快照的仓库路径（已建立：`openapi/backend.openapi.json`）。
- 确定后端契约更新方式。
- 确定哪些 breaking changes 要求显式评审。
- 确定生成代码管理规则：纳入 Git、ESLint / Prettier 忽略、`tsconfig.json` 纳入 `orval.config.ts`。
- 准备 Orval 输入和生成脚本。

**验收**

- 契约输入唯一、可追踪。
- 开发者知道从哪里获取最新契约。
- 不直接生成尚未审查的临时 OpenAPI。

### Task 3：接入 Orval

**推荐方案**

- `client` 使用 Axios function 生成模式（例如 `axios-functions`，以安装版本支持为准）。
- 使用自定义 Axios mutator。
- 生成 schemas 与 endpoint functions。
- 第一版不生成 React Query Hooks。
- 生成代码放在 `src/integrations/api/generated/`。
- 使用稳定 `operationId` 和经确认的 Tags。

**工作内容**

- 安装并锁定 Orval。
- 编写 `orval.config.ts`。
- 配置输入契约、输出路径、生成模式、Schema 目录、mutator。
- 添加 `api:generate` 脚本。
- 生成当前全部已实现 endpoints。
- 检查 GET / POST / PATCH / DELETE、204、multipart 请求生成结果。
- 将生成目录纳入 Git，并在 ESLint / Prettier 中忽略 `src/integrations/api/generated/**`。
- 将 `orval.config.ts` 纳入 `tsconfig.json` 的 `include`。

**验收**

- 连续两次生成结果无非预期 diff。
- 不手动修改任何 generated 文件。
- 参数、请求体、响应类型与 OpenAPI 对齐。
- 204 操作不会被错误假定存在 JSON 响应体。

### Task 4：建立 Axios 传输层

**工作内容**

建立统一 Axios 实例与 Orval mutator，覆盖：

- Base URL 环境配置。
- 建立 `.env.example`，提供 `VITE_API_BASE_URL` 示例；缺失或非法时给出明确启动/构建错误。
- Cookie credentials。
- timeout。
- AbortSignal 透传。
- CSRF Token 请求头注入（依赖 Task 1 确认的 Header 名称和操作范围）。
- AxiosError 与后端错误响应解析。
- multipart 上传。
- Blob / binary / Range 响应的特殊请求选项。

**验收**

- 全项目只使用统一实例。
- generated API functions 通过 mutator 发请求。
- 取消信号能从 Query 传递到 Axios。
- CSRF 注入逻辑不依赖 Session Cookie 可被 JS 读取。
- 403 CSRF 与 403 permission 可以区分。
- 上传请求没有手动破坏 multipart boundary。

### Task 5：建立 TanStack Query 基础设施

**工作内容**

- 创建 QueryClient 和 Provider。
- 通过应用级 Provider 接入，不把 Query Client 在每个页面重复创建。
- 明确默认 retry、staleTime、gcTime、focus/reconnect 等策略；具体数值要基于业务数据特性决定。
- 建立错误类型和 Query 全局策略。
- 确保登录用户变化或登出时隔离/清理私有缓存。

**验收**

- QueryClient 生命周期正确。
- 不在每个 Feature 建立独立 QueryClient。
- 不把 Server State 复制到第二套全局 Store。
- 未登录用户不能读到上一个账户缓存的私有数据。

### Task 6：建立 Feature Query / Mutation 约定

**工作内容**

- Query Key 与 Query Options 按 Feature 组织。
- Query Key 包含所有影响数据的参数。
- Search Params 与 Query Key 之间建立稳定映射。
- Mutation 成功后精确更新或失效相关 Query。
- Router Loader 如需预取，复用 Feature Query Options / QueryClient，不重复创建业务数据来源。

**验收**

- Query Key 可读、稳定且不冲突。
- 相同查询在 Route Loader 与页面中复用同一 Query 体系。
- Mutation 不无差别清空所有缓存。

### Task 7：接入 Cookie Session + CSRF

**前置条件**：P0 认证契约已确认；API-003 已确认登录/注册不要求 CSRF。

**门禁**：登录/注册不发送 CSRF Header；登录成功后使用响应中的 `csrfToken` 供后续认证写请求使用。

**工作内容**

- 登录成功时维护用户状态和 CSRF Token。
- 刷新页面时恢复 Session 与 CSRF Token。
- 注销时清理 Token 和用户私有 Query Cache。
- 401 Session 失效时统一恢复到未认证状态。
- 防止并发 401 导致重复重定向。
- 对 CSRF 失败和权限失败采用不同处理。

**验收**

- Session Cookie 始终由浏览器管理。
- 不使用 LocalStorage 存储 Session Cookie。
- 登录失败不会误触发 Session 过期流程。
- CSRF Token 不能被当成认证 Token。
- 登录、刷新、登出和过期流程均通过真实后端或受控集成测试验证。

### Task 8：API 集成基础设施静态验收

本阶段不发起运行时 API 请求，也不实现任何 UI。验收范围：

- Orval 生成代码可重复生成，且通过 TypeScript 类型检查。
- 统一 Axios 实例与 mutator 的类型和调用签名正确。
- QueryClient / Provider 能正常编译并被应用结构消费。
- 生成代码、手写适配代码和现有应用代码之间的导入边界正确。
- Lint、Test、Build 通过。

Health 等后端接口仅作为契约条目记录，不在本阶段被调用或展示。

**验收**

- 生成产物与 `openapi/backend.openapi.json` 对应。
- 无手工修改 generated 文件。
- 不产生任何 API 调用脚本、测试或 UI。
- TypeScript、Lint、Test、Build 通过。

### Task 9：生成流程、文档和 CI 验收

**工作内容**

- `api:generate`：根据当前契约生成客户端。
- `api:check`：在 CI 中重新生成到临时目录，并与 `src/integrations/api/generated/` 逐文件比较；发现差异时失败。
- 禁止人工编辑 generated 目录。
- 记录 API 契约版本和生成工具版本。
- 更新开发 README 的 API 更新流程。
- 更新 `docs/README.md` 索引，纳入本阶段架构、规范与计划。
- 将生成变更与 Feature 迁移放在同一可追踪变更中。

**验收**

- 安装依赖后可稳定生成。
- CI 能发现过期生成代码。
- generated 文件与契约一致。
- TypeScript、Lint、Test、Build 通过。

## 5. 推荐脚本（最终按工具版本验证）

```json
{
  "scripts": {
    "api:generate": "orval --config ./orval.config.ts",
    "api:check": "<执行生成并检查 generated diff 的确定性脚本>"
  }
}
```

`api:check` 不是可直接复制的最终命令；实施时必须编写真正可执行的脚本：生成到临时目录，再与 committed generated 目录逐文件比较，不能只把占位字符串留在 `package.json`，也不能污染工作区。

## 6. 最终交付物

- [x] 当前 OpenAPI 契约快照及来源说明。
- [x] API 契约问题确认记录。
- [x] Orval 配置与生成客户端。
- [x] 统一 Axios 实例与 custom mutator。
- [x] API 错误归一化。
- [x] TanStack Query Client 与 Provider。
- [ ] Feature Query Key / Options / Mutation 规范。
- [ ] Cookie Session + CSRF 集成（需 P0 契约确认）。
- [x] API 集成基础设施静态验收（无运行时调用、无 UI）。
- [x] API 生成与 CI 检查脚本。
- [x] 更新后的 API 架构和开发文档。

## 7. Definition of Done

- 当前 API 契约可重复生成。
- 生成代码无手工修改。
- 统一 Axios 实例覆盖普通 API 请求。
- TanStack Query 是远端数据唯一缓存体系。
- Router Loader 只协调导航预取，不维护重复业务数据。
- Cookie Session / CSRF 按后端真实契约工作。
- 上传、204 和二进制接口的生成类型与契约一致（静态验证）。
- 当前已实现 API 的生成类型与契约一致，并通过 TypeScript、Lint、Build 验收；本阶段不进行运行时 API 调用。
- 未来项目/任务等未实现接口未被虚构进生成客户端。
- TypeScript、Lint、Test、Build 和生成检查通过。

## 8. 风险和待确认项

任何尚未由后端确认的 Cookie 名称、CSRF Header、错误码、时间戳单位、Settings 数据结构、Storage Header 和未来项目管理 API，都必须作为待确认项记录。禁止通过前端猜测补齐契约。

## 9. 执行状态（2026-12-12）

已完成：

- OpenAPI 快照与后端来源记录。
- Orval 8.53.0 配置与生成客户端（146 个文件：health / user / admin / settings / media 分组与 model）。
- 统一 Axios 实例、Orval mutator 与 API 错误归一化。
- QueryClient、QueryClientProvider 与 Router Context 接入。
- 生成代码纳入 Git，ESLint / Prettier 已忽略。
- `pnpm api:generate`、`pnpm api:check`、`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm build` 通过。
- Node 22.18.0（官方 portable，SHA256 校验）下安装、生成、类型检查、测试、构建全部通过。
- P0 契约已按后端实现（`f6e452e`）确认；API-003 已确认登录/注册不要求 CSRF。
- Task 7 Cookie Session + CSRF 可以开始。
- Feature Query Key / Options / Mutation 规范（等待首批业务模块）。
- P1/P2 中的 OpenAPI 质量缺口（operationId、components.schemas、错误 Schema）。
- 运行时 API 调用验证与 UI（明确不在本阶段）。
- Login CSRF 没有显式 Origin/Referer 校验或预认证 Token；当前依赖 JSON/CORS/SameSite 缓解，若需更强防护由后端单独决策。
