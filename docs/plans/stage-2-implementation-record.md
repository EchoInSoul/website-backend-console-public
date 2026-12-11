# Stage 2 实施记录

> 对应计划：`docs/plans/stage-2-routing-and-project-standards.md`
>
> 开始时间：2026-12-11
>
> 状态：已完成

---

## Task 1：检查当前工程基线

### 仓库与工具链

- 分支：`master`，起点提交 `ae624c0`（Stage 1 完成）。
- 工作区基线：仅 `docs/plans/Stage-2-Complete-Documentation-v1.1.md` 未跟踪。
- Node.js：`v26.13.0`；pnpm：`12.16.1`。
- TanStack Router：`1.171.0`；TanStack Start：`1.170.1`。
- Vite：`8.4.2`；React / React DOM：`19.3.1`；TypeScript：`6.0.3`。
- ESLint：`9.39.5`；`@tanstack/eslint-config`：`0.5.0`；`eslint-plugin-import-x`：`4.19.0`。
- Vitest：`5.1.2`；jsdom：`29.1.1`。
- `@tanstack/react-query`、`axios`、`orval`：未安装。
- 认证路由、QueryClient 初始化、Server Functions、Server Routes：均不存在。

### 当前实现

- SPA 模式已启用（`vite.config.ts` 的 `tanstackStart({ spa: { enabled: true } })`），构建生成 `dist/client/_shell.html`，不依赖 Nitro。
- `src/routes/` 仅有 `__root.tsx` 与 `index.tsx`；`routeTree.gen.ts` 由工具生成并纳入 Git。
- `src/router.tsx` 使用 Router 工厂，包含 `defaultPreloadStaleTime: 0` 与统一的 `defaultPendingComponent`。
- 源码别名统一为 `#/`：`tsconfig.json` paths、`package.json#imports`、`components.json`、Vite / Vitest 的 `resolve.tsconfigPaths` 一致。
- `src/routes/__root.tsx` 使用 `shellComponent: RootDocument`；开发 Devtools 存在，生产构建已剔除。
- `docs/` 仅有 Stage 1 计划与记录，以及 Stage 2 单文件草稿；不存在 `docs/README.md`、`docs/architecture/`、`docs/standards/`。

### 差异与风险

- v1.1 草稿中的“应按官方方式启用 SPA mode”已落后于仓库现状，已在拆分文档时改为 Stage 1 已启用并验证。
- 草稿中的“现有 Nitro”已过期；当前仓库已在 Stage 1 移除 Nitro，文档已改为明确不使用 Nitro。
- 草稿中关于 `ensureQueryData` / `prefetchQuery` 弃用及 `queryClient.query` 的断言无法在当前仓库验证；已改为“以未来锁定版本为准”，不再预判具体 API 状态。
- 目录式文件路由（`route.tsx` + `index.tsx`）尚未在本仓库实际生成；待首个此类路由创建时，用生成后的 `routeTree.gen.ts` 验证路径字符串与父子关系。
- `features/`、`components/`、`integrations/` 等目标目录尚未创建；规范明确不提前创建空目录。
- Stage 2 的自动化边界检查仅做评估，不修改 `eslint.config.js`，不安装新依赖。

### 验证结果

- 基线结论来自当前 `package.json`、锁文件与仓库文件检查。
- 未修改任何 `src/` 业务代码。

---

## Task 2 至 Task 6：文档拆分与修订

### 修改文件

- `docs/README.md`：建立跨文件文档索引。
- `docs/architecture/frontend-architecture.md`：总体架构、分层职责、数据流与状态归属。
- `docs/standards/routing-conventions.md`：文件路由、Pathless Layout、Search Params、Loader 与 Query 预取规则。
- `docs/standards/project-structure.md`：目标目录结构、Feature 内部结构与全局层准入。
- `docs/standards/module-boundaries.md`：公开接口、依赖方向、循环依赖与自动化检查策略。
- `docs/standards/naming-conventions.md`：文件、符号、路由、Query 与测试命名。
- `docs/standards/code-organization.md`：组件、Hook、类型、API、状态、样式、测试与质量门禁。
- `docs/plans/stage-2-routing-and-project-standards.md`：Stage 2 实施计划、修订说明与完成状态。
- 删除 `docs/plans/Stage-2-Complete-Documentation-v1.1.md`（未跟踪草稿，内容已完整拆分并修订）。

### 关键修订

- SPA 与 Nitro 现状按 Stage 1 完成状态更新。
- QueryClient 预取 API 不再固定具体方法名，统一标注为接入时以锁定版本验证。
- Task 7 明确为“只评估、不修改 ESLint 配置、不安装插件”。
- 索引中的文内锚点改为跨文件链接。

### 验证结果

- 文档结构与 Stage 2 计划 Task 8 的目标目录一致。
- 未修改 `src/`、`package.json`、锁文件或 ESLint 配置。

---

## Task 7：模块边界自动化检查评估

- 评估结论写入 `docs/standards/module-boundaries.md` 的 §12.5。
- 已确认可复用：`import/no-cycle`、核心 `no-restricted-imports`、`import/no-restricted-paths`（由已安装的 `eslint-plugin-import-x` 提供）。
- 跨 Feature 深层导入的自动识别需要逐模块区域配置，维护成本与误报风险需后续单独评审。
- Stage 2 未修改 ESLint 配置、未新增依赖、未启用任何规则。

---

## Task 8：文档索引与阶段计划

- `docs/README.md` 已作为文档入口，覆盖架构、规范、Stage 1 与 Stage 2 计划/记录。
- Stage 2 计划已补齐修订说明、Task 1 执行结果链接、Task 7 范围约束与 DoD 表述。
- 交付物清单已全部标记完成。

---

## 最终验证

- `git diff --check`：通过。
- 文档内部链接：已用脚本校验全部本地链接与锚点，均有效。
- 改动范围：仅 `docs/`；无 `src/`、依赖或配置变更。
- 未解决事项：目录式路由需在首个业务路由创建时用实际生成的 `routeTree.gen.ts` 验证；自动化边界规则的实际启用需后续独立任务。
