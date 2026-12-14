# 前端代码规范索引（Stage 5）

> 状态：Stage 5.5.3 Architecture Guard 已实施，等待最终确认
>
> 适用范围：`src/` 下手写前端代码
>
> 不适用范围：Orval 生成代码、TanStack Router 生成文件、构建输出

## 1. 目的与优先级

本目录定义前端代码质量规范，并收录与工程开发直接相关的版本管理规范：格式、类型、命名与导入、React 组件、Hooks、状态管理、错误处理、测试，以及 Git 分支和提交信息约定。

发生规则冲突时，按以下顺序处理：

1. 用户明确确认的架构决策（含 Stage 2 的 D-001、D-002）。
2. Stage 2 的路由、项目结构和模块边界规范。
3. Stage 3 的 API 契约与数据层规范。
4. 本文档集的强制规则（MUST / MUST NOT）。
5. 框架锁定版本的实际能力与官方约束。
6. 推荐实践（SHOULD / SHOULD NOT）。
7. 局部代码习惯。

本规范不替代 Stage 2 / Stage 3 文档，也不重复复制其中的完整内容。若本文档与已批准架构规范冲突，应暂停并先解决冲突，不得自行覆盖既有决策。

### 1.1 审查基线说明

本文档中涉及项目当前目录、代码样本和工具配置的审查结论，以 Stage 5.0 的审查快照为历史基线。Stage 5.2 已对当前工作区重新执行只读基线检查，Stage 5.3 已按复核结果完成现有代码整改；下表保留当时的复核范围，历史快照仅用于追溯。

| 目录                      | Stage 5.2 复核范围                     |
| ------------------------- | -------------------------------------- |
| `src/app/`                | 应用级 Provider 组合是否符合 Stage 2   |
| `src/features/auth/`      | 公开入口、内部边界、深层导入、循环依赖 |
| `src/integrations/i18n/`  | 是否符合 Stage 2 集成层职责            |
| `src/integrations/theme/` | 是否符合 Stage 2 集成层职责            |
| `src/components/`         | 是否区分基础 UI 与业务组件             |

Stage 5.2 已完成的复核动作：复核 `src/features/auth` 的公开入口、内部边界、深层导入和循环依赖，评估现有 `import-x` 插件能否承担自动检查，再决定规则；复核前未安装专用工具，也未创建空的 `check:architecture`。

Stage 5.2 / 5.3 均以执行时的实际工作区为准；本规范不保证捕获所有后续并行改动。

## 2. 文档地图

### 2.1 Stage 5 代码规范

| 文档                                                    | 内容                                                                                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [格式与通用代码风格](code-style.md)                     | Prettier、注释、禁用规则、格式化与 Lint 的职责边界                                                                                        |
| [TypeScript 类型安全](typescript.md)                    | 严格模式、`any`/`unknown`、断言、DTO 与领域类型、可选与可空                                                                               |
| [命名与导入](naming-and-imports.md)                     | 文件与符号命名、`#/` 别名、类型导入、导入排序、Feature 公开入口                                                                           |
| [React 组件](react-components.md)                       | 页面/业务/基础组件边界、Props、组合、受控组件、表单、列表、异步状态                                                                       |
| [表单基础 UI 组件](form-ui-components.md)               | Field、Input、Textarea、Select、Checkbox 的职责、原生属性、ARIA 关联与 Form 适配边界                                                      |
| [未保存更改与悬浮保存栏](unsaved-changes.md)            | `useUnsavedChanges` Hook、`UnsavedChangesBar`、保存/放弃契约、RHF 基准更新与测试要求                                                      |
| [表格与 DataTable UI 组件](data-table-ui-components.md) | Table、TableToolbar、DataTable 功能组件、受控状态边界、分页 / 批量操作与国际化约定                                                        |
| [Settings UI 组件 API](settings-ui-components.md)       | SettingsPageHeader 及其 Left / Right / RightItem 二层内容组件，以及 SettingsGroup、SettingsCard、SettingsRow 的布局、折叠、主题与测试要求 |
| [Hooks](hooks.md)                                       | Rules of Hooks、抽取标准、Effect、Query 归属、Feature 边界                                                                                |
| [状态管理](state-management.md)                         | Query、路由状态、表单状态、本地状态、缓存失效与 Loader 边界                                                                               |
| [错误处理](error-handling.md)                           | 传输错误、HTTP 错误、业务错误、401/403、反馈层级                                                                                          |
| [测试](testing.md)                                      | 单元/组件/集成测试、Mock、异步测试、命令与覆盖率策略                                                                                      |

### 2.2 既有架构与 API 规范

| 文档                                                                | 内容                                                 |
| ------------------------------------------------------------------- | ---------------------------------------------------- |
| [前端总体架构](../architecture/frontend-architecture.md)            | 分层职责、Router / Query / Axios 关系、状态归属      |
| [API 集成总体架构](../architecture/api-integration-architecture.md) | OpenAPI、Orval、Axios、Query 数据流与 Session / CSRF |
| [文件路由规范](routing-conventions.md)                              | 目录式文件路由、Pathless Layout、Search Params       |
| [项目结构规范](project-structure.md)                                | `src/` 目标结构、Feature 内部结构、全局层准入        |
| [模块边界与依赖规范](module-boundaries.md)                          | 公开接口、依赖方向、循环依赖与自动化评估             |
| [命名规范](naming-conventions.md)                                   | Stage 2 命名基线                                     |
| [代码组织与测试规范](code-organization.md)                          | Stage 2 组件、Hook、类型、API、测试基线              |
| [API 契约规范](api-contract-conventions.md)                         | operationId、Schema、安全、错误、分页、Storage       |
| [当前 API 领域映射](../architecture/current-api-domain-map.md)      | 当前接口清单、P0 契约确认与 P1/P2 缺口               |

### 2.3 Git 版本管理规范

| 文档                                      | 内容                                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| [Git 分支与提交信息规范](git-workflow.md) | `main` / `development` 双分支管理、开发与合并流程，以及英文前缀配合具体中文描述的提交格式。 |

### 2.4 计划与报告

| 文档                                                                                           | 说明                                   |
| ---------------------------------------------------------------------------------------------- | -------------------------------------- |
| [Stage 5 实施计划](../plans/stage-5-code-standards-and-local-quality.md)                       | 本阶段任务、调整意见、验收标准         |
| [Stage 5.0 审查报告](../reports/stage-5-current-state-audit.md)                                | 现状、基线命令、缺口与审查后工作区变化 |
| [Stage 5.2 工具链配置记录](../reports/stage-5.2-toolchain-configuration.md)                    | ESLint / TypeScript / 测试配置与结果   |
| [Stage 5.3 代码整改记录](../reports/stage-5.3-code-remediation.md)                             | 边界修复、Lint 清零与 API 测试         |
| [Stage 5.5.2 Guard 设计](../reports/stage-5.5-architecture-guard-design.md)                    | Architecture Guard 规则、矩阵与决策    |
| [Stage 5.5.3 Guard 实施记录](../reports/stage-5.5.3-architecture-guard-implementation.md)      | Zone 实现、fixture 测试与门禁结果      |
| [Stage 5 本地质量验收报告](../reports/stage-5-local-quality-acceptance.md)                     | 最终命令、架构/API 回归结果与遗留风险  |
| [Stage 1 计划](../plans/Stage-1-Engineering-Foundation-Standardization-Implementation-Plan.md) | 工程基础                               |
| [Stage 2 计划](../plans/stage-2-routing-and-project-standards.md)                              | 路由与 Feature 架构标准                |
| [Stage 3 计划](../plans/stage-3-openapi-and-api-integration-plan.md)                           | OpenAPI 与 API 集成                    |

## 3. 阅读顺序

日常写代码前至少阅读：

1. [格式与通用代码风格](code-style.md)
2. [TypeScript 类型安全](typescript.md)
3. [命名与导入](naming-and-imports.md)

开始 Feature 或 UI 开发前阅读：

4. [状态管理](state-management.md)
5. [错误处理](error-handling.md)
6. [React 组件](react-components.md)
7. [Hooks](hooks.md)

提交前阅读：

8. [测试](testing.md)

涉及路由、目录、模块边界和 API 时，以 Stage 2 / Stage 3 文档为准。

## 4. 自动化与人工检查边界

| 规则               | 执行方式                                                    | 当前状态                                        |
| ------------------ | ----------------------------------------------------------- | ----------------------------------------------- |
| 代码格式           | Prettier                                                    | 已配置                                          |
| 类型安全           | `tsc --noEmit` + `strict`                                   | 已配置                                          |
| 类型导入           | `@typescript-eslint/consistent-type-imports`                | 已配置                                          |
| 未使用变量/参数    | TypeScript `noUnusedLocals` / `noUnusedParameters`          | 已配置                                          |
| React Hooks        | `eslint-plugin-react-hooks` 官方 `recommended` Flat Config  | 已配置（Stage 5.2）                             |
| 导入排序           | `import/order`                                              | 已配置（warn；Stage 5.3 已清零）                |
| 循环依赖           | `import/no-cycle`                                           | 已配置（error；TS resolver）                    |
| Feature 边界       | `import/no-restricted-paths` + `import/no-cycle` + 人工审查 | 已配置（Stage 5.5.3；未明确的依赖边仍人工审查） |
| 可访问性           | 人工审查；后续评估 `jsx-a11y`                               | 暂不启用                                        |
| API 错误与缓存语义 | 测试 + 代码审查                                             | API 错误归一化已测试；缓存语义仍以代码审查为主  |
| 生成代码一致性     | `pnpm api:check`                                            | 已配置                                          |

注意：本表描述目标与当前状态；Stage 5.2 已完成工具链配置，Stage 5.3 已完成代码整改，Stage 5.5.3 已接入 Architecture Guard。细节见 [Stage 5.2 记录](../reports/stage-5.2-toolchain-configuration.md)、[Stage 5.3 记录](../reports/stage-5.3-code-remediation.md) 与 [Stage 5.5.3 实施记录](../reports/stage-5.5.3-architecture-guard-implementation.md)。

### 4.1 Stage 5.2 工具规则结果

| 规则                                      | 目标               | 结果                                                                   |
| ----------------------------------------- | ------------------ | ---------------------------------------------------------------------- |
| `@typescript-eslint/no-explicit-any`      | 禁止无说明的 `any` | 已启用 `error`                                                         |
| `@typescript-eslint/ban-ts-comment`       | 禁止 `@ts-ignore`  | 已配置禁止 `@ts-ignore` / `@ts-nocheck`；`@ts-expect-error` 允许带说明 |
| `@typescript-eslint/no-floating-promises` | 禁止未处理 Promise | 已启用 `warn`；类型感知开启，Lint 约 4.36s                             |
| `@typescript-eslint/no-misused-promises`  | 禁止 Promise 误用  | 已启用 `warn`；Stage 5.3 已修复，当前 0 warning                        |
| `eslint-disable`                          | 局部化并说明原因   | 保持局部化 + 原因说明；暂不加自定义规则                                |

类型感知规则不得与 `project` 配置随意混用；启用前必须验证 `projectService` 对当前文件覆盖是否完整，并测量性能影响。

## 5. 例外与禁用规则

- 例外必须局部化，并说明原因、范围和清理条件。
- 禁止无理由的文件级或全局 `eslint-disable`。
- 禁止使用 `@ts-ignore` 隐藏错误。
- `@ts-expect-error` 必须附带原因，并确认错误确实来自第三方或生成代码。
- 不得为了“零警告”批量添加宽泛类型、非空断言或禁用注释。

示例：

```ts
// 允许：第三方类型缺陷，范围最小且有说明
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- third-party types are incomplete
const value = externalLibrary.get()

// 禁止：无说明的文件级关闭
/* eslint-disable */
```

## 6. 生成文件处理

以下文件由生成器维护，禁止手工修改：

- `src/routeTree.gen.ts`：TanStack Router 生成，纳入 Git，ESLint / Prettier 忽略。
- `src/integrations/api/generated/**`：Orval 生成，纳入 Git，ESLint / Prettier 忽略，由 `pnpm api:check` 校验。
- `openapi/backend.openapi.json`：后端契约快照，不参与 Prettier 格式化。

生成文件不适用本文档的手写代码规则。需要调整时，修改生成配置或后端契约，然后重新生成。

## 7. 本地命令（当前与目标）

当前已存在：

| 命令                                   | 职责                                           |
| -------------------------------------- | ---------------------------------------------- |
| `pnpm dev`                             | 开发服务器                                     |
| `pnpm build`                           | 生产构建                                       |
| `pnpm start`                           | 以生产构建启动本地预览（端口 3002）            |
| `pnpm preview`                         | 预览生产构建（端口 3002）                      |
| `pnpm format` / `pnpm format:check`    | Prettier 写入 / 检查                           |
| `pnpm lint` / `pnpm lint:fix`          | ESLint 检查（warning 失败）/ 修复              |
| `pnpm typecheck`                       | TypeScript 类型检查                            |
| `pnpm test` / `pnpm test:watch`        | 非 watch / watch 测试                          |
| `pnpm api:generate` / `pnpm api:check` | 生成 / 校验 API 客户端                         |
| `pnpm check`                           | 快速检查：格式、Lint、类型、测试、API 生成检查 |

Stage 5.2 已实现：

- `pnpm check` 保持快速检查。
- 已新增 `pnpm check:full`：执行 `check` 后再执行 `build`。
- Architecture Guard 已通过 `import/no-restricted-paths` 接入主 ESLint 配置；`pnpm lint` / `pnpm check` 会执行，不新增重复的 `check:architecture`。
- Feature -> i18n 仅允许 `use-locale`；Feature -> theme 默认禁止；其他未明确的 integration 子路径仍需人工审查。
- 详细结果见 [Stage 5.2 工具链配置记录](../reports/stage-5.2-toolchain-configuration.md) 与 [Stage 5.5.3 实施记录](../reports/stage-5.5.3-architecture-guard-implementation.md)。

## 8. 与 Stage 2 / Stage 3 的关系

- 路由、目录、Feature 边界、公开接口：以 Stage 2 文档为准。
- OpenAPI、Orval、Axios、Query、Session / CSRF：以 Stage 3 文档为准。
- 本文档集只补充代码层面的规范，不重新定义架构。
- 当前工作区已完成 i18n / 主题 / Provider 迁移（`integrations/i18n`、`integrations/theme`、`app/providers`），并包含登录/注册 UI 与 `src/features/auth`。这些改动已在 Stage 5.2 按实际工作区复核、在 Stage 5.3 完成整改；Stage 5.0 报告第 13 节仅记录历史差异，见 [Stage 5.0 报告](../reports/stage-5-current-state-audit.md#13-审查后工作区变化未纳入本次审查)。

## 9. 规则映射表

| 规则          | 规范文档                       | 执行方式                     |
| ------------- | ------------------------------ | ---------------------------- |
| 格式统一      | `code-style.md`                | Prettier                     |
| 类型严格检查  | `typescript.md`                | TypeScript                   |
| 类型导入      | `naming-and-imports.md`        | ESLint                       |
| 导入排序      | `naming-and-imports.md`        | `import/order`（warn）       |
| Hook 调用规则 | `hooks.md`                     | 官方 `recommended`（已配置） |
| 状态归属      | `state-management.md`          | 代码审查 + 测试              |
| API 错误分层  | `error-handling.md`            | 代码审查 + 测试              |
| 测试行为      | `testing.md`                   | Vitest                       |
| Feature 边界  | Stage 2 `module-boundaries.md` | `import/no-cycle` + 人工审查 |
