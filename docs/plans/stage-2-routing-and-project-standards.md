# Stage 2：文件路由与项目架构规范化实施计划

> 阶段名称：Stage 2 — File-Based Routing & Project Architecture Standards
>
> 阶段性质：规范制定与文档纳入，不是业务代码迁移
>
> 状态：已完成（2026-12-11）
>
> 前置决策：D-001、D-002 已确认

## 0. 修订说明

v1.1 已合并审查中的 R-01 至 R-09：

- R-01：补齐目录路由示例中 Dashboard、Tasks 的父 `route.tsx`。
- R-02：修正 Router Loader 与 Query Cache 的边界，避免重复维护业务数据，并不再把未经验证的 QueryClient 方法写成固定规范。
- R-03：明确根路径 `/` 的应用入口分流职责。
- R-04：补充 `_` 后缀非嵌套路由语义及默认禁用原则。
- R-05：明确 Root Shell、Root Component、Outlet、`app/layouts` 和 Feature Layout 的职责。
- R-06：明确 `features/auth` 与 `integrations/auth` 的边界。
- R-07：修正模块依赖图为有向关系图。
- R-08：增加模块边界自动化检查方案任务。
- R-09：在路由规范中补充根路由 Shell / Component / Outlet 规则。

## 1. 阶段目标

建立一套可执行、可审查、能指导后续功能开发的前端工程规范，明确：

- TanStack Router 文件路由组织方式。
- 公开区域、认证区域和路由守卫边界。
- Router、TanStack Query、Axios、Orval 的职责划分。
- Feature-Based Architecture 的目标目录与文件归属规则。
- Feature 公开接口、跨模块依赖与循环依赖约束。
- 文件、组件、Hook、类型、路由和测试的命名约定。
- 组件、状态、API、Schema、错误处理及测试的代码组织标准。

阶段结束时，项目成员应能够根据规范判断一个新文件应放在哪里、一个新页面应如何接入路由，以及一个 Feature 如何向其他模块提供能力。

## 2. 已确认决策

### D-001：路由组织

- 以 TanStack Router 目录式文件路由为主。
- 使用 Pathless Layout 区分公开区域和认证区域。
- 通过嵌套路由组织业务页面。
- 统一动态参数、Search Params 与路由文件命名。
- 路由树自动生成，禁止手工修改 `routeTree.gen.ts`。

### D-002：项目代码组织

- 使用 Feature-Based Architecture。
- 按业务功能划分模块。
- 业务组件、Hook、类型和逻辑归属对应 Feature。
- 公共 UI 与业务组件严格分离。
- 通过显式公开接口控制跨模块访问。
- 明确模块依赖方向，禁止循环依赖。

## 3. 阶段边界

### 本阶段允许

- 阅读并审查当前项目配置、目录、路由和现有依赖。
- 新增或修订 `docs/` 下的架构、规范和计划文档。
- 对文档中与实际 TanStack 版本不一致的 API 示例进行修正。
- 记录尚未决策的细节及其后续归属阶段。

### 本阶段禁止

- 未经单独批准迁移或重命名 `src/` 中的业务文件。
- 批量重写现有路由或更改用户可见 URL。
- 提前创建没有真实内容的 Feature / shared / integrations 空目录。
- 修改业务功能、认证流程或后端 API 调用行为。
- 新增依赖或工具，仅为使文档中的示例看起来完整。
- 手动修改 `routeTree.gen.ts` 或其他生成文件。
- 在前端项目内引入 Server Functions、Server Routes 或 BFF。

本项目按仓库 README 的工作约束执行；若 README 禁止默认派发子智能体，则使用 Native / 单执行者方式，不擅自创建子智能体。

## 4. 实施任务

### Task 1：检查当前工程基线

**工作内容**

- 阅读 `package.json`、锁文件和实际 TanStack Router / Start / Query 版本。
- 检查 Vite 插件、TanStack Router 文件路由生成配置及 `src/routes/` 实际结构。
- 检查 `router.tsx`、`__root.tsx`、`routeTree.gen.ts` 的职责。
- 检查 TypeScript alias、Vite alias、Shadcn `components.json` 和测试工具解析配置。
- 检查当前认证路由和 QueryClient 初始化方式（只记录现状，不修改业务逻辑）。

**产出**

- 当前工程基线记录。
- 文档与项目实际状态之间的差异清单。
- 所有需要在后续实施阶段处理的配置风险。

**验收**

- 结论来自当前仓库，而不是沿用历史代码快照。
- 记录实际依赖版本和路由生成方式。
- 未修改 `src/` 业务代码。

**执行结果**

- 基线记录与差异清单见 [Stage 2 实施记录](stage-2-implementation-record.md) 的 Task 1 部分。

### Task 2：建立文件路由规范

**工作内容**

- 明确目录式文件路由为主。
- 明确 `__root.tsx`、Root Shell、Root Component、Outlet、`route.tsx`、`index.tsx`、动态参数及 Pathless Layout 的职责。
- 修正所有带布局和索引页的目录，补齐父 `route.tsx`，包括 Dashboard 和项目任务目录。
- 明确根路径 `/` 的应用入口分流职责。
- 明确 `_public` 与 `_authenticated` 的边界及 `features/auth` / `integrations/auth` 的职责分离。
- 明确 `_` 后缀非嵌套路由默认不使用。
- 明确 Search Params 校验、Router Loader 与 Query 预取协调及生成文件禁改规则。
- 明确 URL 命名规则和路由变更检查清单。

**产出**

- `docs/standards/routing-conventions.md`

**验收**

- 文件命名与锁定 TanStack Router 版本兼容。
- 目录示意能正确解释预期 URL，不把 Pathless Layout 名称加入 URL。
- 明确前端认证守卫不等于后端授权。

### Task 3：建立总体架构与职责边界

**工作内容**

- 说明 TanStack Start 的 SPA 定位。
- 明确不建设 BFF，不使用 Server Functions / Server Routes 承载业务。
- 定义 Router、Query、Axios、Orval 的职责。
- 明确 Router 自身 Loader Cache 与 Query Cache 的区别，业务远端数据以 Query 为唯一缓存来源。
- 定义 Router Loader 通过 QueryClient 协调预取的规则，禁止 Loader Data 与 Query Data 维护同一份业务数据。
- 明确 `defaultPreloadStaleTime` 与外部缓存的关系，具体 API 以未来锁定的 Query 版本为准。
- 定义服务端状态、路由状态和组件临时状态的归属。

**产出**

- `docs/architecture/frontend-architecture.md`

**验收**

- 没有把 Router Loader 描述为完全禁止取数。
- 没有让 Loader 与 Query 重复缓存同一份远端数据。
- 没有把前端权限显隐误写成授权安全边界。

### Task 4：建立项目结构规范

**工作内容**

- 定义 `routes/`、`features/`、`components/ui/`、`components/shared/`、`hooks/`、`integrations/`、`app/` 和 `lib/` 的归属。
- 明确 `app/layouts` 与 Route Layout / Feature Layout 的职责。
- 明确 `features/auth` 与 `integrations/auth` 的边界。
- 定义 Feature 内部按需组织的结构。
- 定义 DTO、领域类型和 UI 类型的边界。
- 定义全局层准入条件及禁止的兜底目录。
- 定义统一源码 Alias 的目标和迁移检查点。

**产出**

- `docs/standards/project-structure.md`

**验收**

- `components/ui/` 明确作为基础 UI 库，不适用业务组件数量门槛。
- 业务组件找不到归属时不得进入全局层。
- 明确不要求提前创建所有目录。

### Task 5：建立模块边界与依赖规范

**工作内容**

- 定义 Feature 作为业务模块的含义。
- 定义模块公开接口及跨模块导入规则。
- 定义共享层准入条件。
- 定义模块依赖方向、Feature 协作方式与循环依赖处理规则。

**产出**

- `docs/standards/module-boundaries.md`

**验收**

- 跨 Feature 不允许深层路径导入。
- 不允许基础层反向依赖业务模块。
- 依赖图必须无环。
- 不通过万能全局 barrel 隐藏依赖关系。

### Task 6：建立命名、代码组织与测试规范

**工作内容**

- 定义文件、目录、变量、组件、Hook、类型、常量和路由命名。
- 定义组件、Hook、Schema、API、Query、Mutation 和状态归属。
- 定义错误处理、样式组织、测试位置与测试重点。
- 定义提交前工程质量门禁和 Code Review 清单。

**产出**

- `docs/standards/naming-conventions.md`
- `docs/standards/code-organization.md`

**验收**

- 命名规则内部一致。
- 不虚构仓库当前不存在的测试脚本或工具。
- 测试标准强调行为和边界，不强制机械测试每个文件。

### Task 7：建立模块边界自动化检查方案

**目标：** 让关键依赖边界尽可能由工具持续检查，而不是只依赖人工自觉。

**工作内容**

1. 盘点当前 ESLint 配置及已安装插件，确认是否可复用现有规则。
2. 评估启用 `import/no-cycle` 等现有循环依赖规则的可行性与误报情况。
3. 评估通过 ESLint `no-restricted-imports` / 文件级配置限制跨 Feature 深层导入的可行性。
4. 评估基础层（`components/ui`、`components/shared`、`hooks`、`lib`、`integrations`）禁止导入 Feature 的可执行方案。
5. 若现有 ESLint 规则不足，再比较专门的边界检查工具；新增依赖必须说明收益、配置成本和维护成本，并单独确认后才能安装。
6. 设计最小的正向与反向验证样例，证明规则既能拦截违规导入，也不会误伤合法 Feature 内部导入。

**原则**

- 本任务先评估，不默认新增 ESLint 插件或依赖。
- 不允许仅为使规则通过而大规模调整既有代码。
- 无法可靠自动化的架构约束应保留人工 Review 清单，并明确自动化覆盖范围。

**范围约束**

- 本任务只评估与记录，不修改 `eslint.config.js`，不启用规则，不安装插件。
- 自动化的实际启用作为后续独立任务，必须单独确认并附带正向、反向验证样例。

**产出**

- 自动化边界检查方案（写入 `module-boundaries.md` 或单独的短文档，按内容规模决定）。
- 已确认可启用的规则与暂缓规则清单。

**验收**

- 能明确哪些边界由工具检测、哪些由人工审查。
- 若新增规则，必须有允许和禁止的验证样例。
- 未经确认不增加新依赖。

### Task 8：整理文档索引与阶段计划

**工作内容**

- 建立 `docs/README.md` 文档索引。
- 将各文档之间的职责和引用关系整理完整。
- 汇总已确认决策、阶段边界、任务、交付物和验收标准。
- 检查文档内所有目录示例、父路由文件、URL、术语、命名和技术说明一致。
- 将 v1.1 审查修订项（R-01 至 R-09）纳入对应文档。

**产出**

```text
docs/
├── README.md
├── architecture/
│   └── frontend-architecture.md
├── standards/
│   ├── routing-conventions.md
│   ├── project-structure.md
│   ├── module-boundaries.md
│   ├── naming-conventions.md
│   └── code-organization.md
└── plans/
    └── stage-2-routing-and-project-standards.md
```

**验收**

- 所有文档均可从索引到达。
- D-001 / D-002 在所有相关文档中表述一致。
- 所有“待后续阶段决定”的事项都已明确标记，未被伪装成已确认事实。

## 5. 交付物清单

- [x] 工程基线和差异记录。
- [x] `docs/README.md`。
- [x] `docs/architecture/frontend-architecture.md`。
- [x] `docs/standards/routing-conventions.md`。
- [x] `docs/standards/project-structure.md`。
- [x] `docs/standards/module-boundaries.md`。
- [x] `docs/standards/naming-conventions.md`。
- [x] `docs/standards/code-organization.md`。
- [x] 自动化模块边界检查方案与规则覆盖说明。
- [x] `docs/plans/stage-2-routing-and-project-standards.md`。

## 6. 完成定义（Definition of Done）

Stage 2 只有同时满足以下条件才算完成：

1. 所有交付文档存在、内容完整并通过一致性审查。
2. 路由规范与项目实际锁定的 TanStack 版本相符。
3. D-001、D-002 被准确记录，没有引入未经确认的架构方向。
4. Router Loader Cache 与 Query Cache 的职责无冲突，示例不固定未经验证的 QueryClient API，具体方法以未来锁定版本为准。
5. Feature 与全局共享层边界清晰，公开接口规则可执行。
6. 路由树示例中的父路由、索引路由和 URL 一一对应；根路径职责明确。
7. Root Shell、Root Component 与 Outlet 的职责无歧义。
8. 认证 Feature 与底层凭据适配边界明确。
9. 自动化边界检查的能力和人工检查范围清楚。
10. 文档中没有将示例结构误写为必须提前创建的实际业务目录。
11. 没有越界修改业务代码或生成文件。
12. 文档已纳入 Git，并能通过仓库正常查看。

## 7. 验收方式

Stage 2 是文档规范阶段，主要通过内容审查和仓库差异检查验收：

- 检查 `git diff --stat`，确认改动范围符合 `docs/` 范围。
- 检查 `git diff --check`，确认无空白字符问题。
- 搜索并检查文档内所有路径和术语的一致性。
- 对照锁定版本官方文档复核路由命名、SPA 模式及 API 示例。
- 不要求为了文档变更运行完整业务测试；若仓库文档检查有专用命令，则按实际脚本运行。

## 8. 后续阶段边界

以下工作不属于 Stage 2：

- 按规范迁移现有路由与业务组件。
- 具体 Feature 的拆分、合并或批量移动。
- 认证与权限实现重构。
- Orval 的最终生成目录、标签分组和 Query 生成策略。
- Query 默认 staleTime、retry、缓存失效策略的业务级细化。
- 具体业务 URL 清单及后端 OpenAPI 对应关系。
- 自动化循环依赖检测工具的选型与 CI 集成。

这些工作应在对应阶段根据真实业务需求和仓库状态制定计划，不得在 Stage 2 中顺手扩大范围。

## 9. 执行原则

- 先检查当前仓库，再进行任何后续代码迁移。
- 不根据历史代码快照假设当前文件仍然存在或结构未变。
- 一次只完成计划中明确的任务，不顺手重构无关代码。
- 遇到需要新增架构决策的事项，记录为待确认问题，不自行决定。
- 保持文档、实现与测试三者一致；无法验证的内容必须标记。
