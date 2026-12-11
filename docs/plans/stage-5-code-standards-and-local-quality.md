# Stage 5：代码规范与本地工程质量体系实施计划

> **阶段名称：** Code Standards & Local Quality Engineering
>
> **目标：** 为当前 TanStack + React + TypeScript 前端项目建立统一、可执行、可自动检查、可持续维护的代码规范与本地质量保障体系。
>
> **执行模式：** Native，按任务顺序执行；默认不派发子智能体。
>
> **范围约束：** 只面向本地开发环境，不建设 GitHub Actions、远程 CI/CD、Pull Request 自动检查或分支保护规则。
>
> **当前前提：** API 数据层已由项目方完成。本阶段审查并保护现有 API 数据层，不以重做 API 数据层为目标。
>
> **审查基线：** Stage 5.0 结论基于 Stage 5.0 审查快照；当前工作区已包含登录/注册 UI、i18n/主题/Provider 迁移等并行改动。Stage 5.2 开始前必须重新只读审查当前工作区，不能假设没有 Feature、组件或 Hooks。
>
> **阶段状态：** Stage 5.1 已完成并提交；Stage 5.2 工具链配置已完成；Stage 5.3 现有代码整改已完成并提交；Stage 5.4 本地质量验收已完成；Stage 5.5.3 Architecture Guard 已实施，等待用户最终确认（2026-12-12）。

---

## 0. 执行说明

### 0.1 本阶段工作流程

严格按以下流程推进：

1. **Stage 5.0：只读审查**——了解当前代码、配置和真实问题，不修改项目文件。
2. **Stage 5.1：规范定稿**——根据审查结果形成具体、可执行的规范文档。
3. **Stage 5.2：本地工具链配置**——落实 TypeScript、ESLint、Prettier、测试工具和本地命令。
4. **Stage 5.3：现有代码整改**——分批修复现有代码，使其符合已批准的规范。
5. **Stage 5.4：本地验收**——执行完整检查并记录结果。

每个 Stage 完成后先汇报结果、差异和遗留问题，再进入下一 Stage。不能把“文档已写”视为“配置已生效”，也不能把“命令执行成功”视为“规范体系已完整”。

### 0.2 执行约束

- Stage 5.0 是只读阶段，不得修改、格式化、删除或新增项目文件。
- Stage 5.0 完成后，先提交审查结果和实施建议；不得擅自跳过审查直接安装依赖或修改配置。
- 后续修改应遵循本项目已经确认的技术架构、Stage 2 文件路由与项目结构规范，以及已经完成的 API 数据层实现。
- 不得为了满足某条规则而大规模重写业务代码；应优先采用渐进式整改。
- 不得仅为了“规则数量多”而引入 ESLint 插件、测试框架或其他依赖。每项新增依赖都必须说明用途、收益、维护成本和是否存在现有工具替代。
- 不得同时启用多个承担相同职责、彼此冲突的规则或工具。例如，导入排序只选择一个主规则体系。
- 不得直接修改 Orval 生成文件；生成代码的处理应通过生成配置、模板或忽略规则完成。
- 不得擅自改变后端 API 契约、Axios 请求行为、Cookie Session / CSRF 机制、Query 缓存策略或 API 生成流程。发现问题时先记录并单独提出。
- 不得把业务代码迁入 `shared/`、`lib/`、全局组件目录或其他不恰当位置以绕过架构边界。
- 不得为尚未实现的业务提前创建空 Feature 或空目录。
- 不得把 Git Hooks 设为强制前置条件；本阶段首先保证开发者能在本地手动执行完整检查。
- 所有命令必须兼容项目当前使用的 Windows / PowerShell 开发环境和 pnpm 工作流；避免使用仅适用于 Bash 的脚本写法。

### 0.3 明确不在范围内的内容

以下事项全部排除：

- GitHub Actions 工作流。
- 任何远程 CI/CD 流水线。
- Pull Request 自动检查。
- GitHub 分支保护、状态检查或合并策略。
- 远程构建、远程测试与远程部署。
- 为了提交前自动检查而强制引入 Husky、lint-staged 等 Git Hooks 工具。
- 重新设计或重做已经完成的 API 数据层。
- 开发 Auth、Account、Admin、Settings、Media 等业务功能页面。本阶段只建立这些功能后续开发需要遵守的规范。

### 0.4 用户确认的调整意见（2026-12-12）

以下意见已纳入本计划，优先级高于后文与之冲突的旧表述：

1. **本地检查分两级**：
   - `pnpm check`：快速检查，覆盖格式、Lint、类型、测试、API 生成检查。
   - `pnpm check:full`：完整检查，执行 `check` 后再执行生产构建。
   - 不强制把 `build` 放进普通 `check`。
2. **React Hooks 使用官方推荐规则集**：安装 `eslint-plugin-react-hooks` 后，使用其稳定的 `recommended` Flat Config；不启用实验性的 `recommended-latest`。
3. **类型感知规则先评估**：`no-floating-promises`、`no-misused-promises` 需要 TypeScript 类型信息。先确认 `projectService` 是否适配当前配置，测量 Lint 耗时和现有告警，再决定启用范围和严重级别。
4. **导入排序与循环依赖先确认实际插件**：当前安装 `eslint-plugin-import-x`，但配置中注册的命名空间可能是 `import`；规则前缀以实际配置为准。启用前用 `eslint --print-config` 验证，并检查 `#/` 别名解析和 Lint 耗时。
5. **架构检查与首个 Feature**：Stage 5.2 已重新审查 `src/features/auth` 的公开接口、内部目录边界、深层导入和循环依赖，并评估现有 `import-x` 插件能否承担自动检查；复核后保留 `import/no-cycle` 与人工检查，不安装专用工具、不创建空的 `check:architecture`。

文档位置调整：

- 计划文档移至 `docs/plans/stage-5-code-standards-and-local-quality.md`。
- 规范文档留在 `docs/standards/`。
- 审查/验收报告放在 `docs/reports/`。

---

## 1. 阶段目标与完成定义

### 1.1 最终目标

完成后，项目应具备：

1. 有明确边界和适用范围的代码规范文档。
2. 能实际生效的 TypeScript 类型检查配置。
3. 负责代码质量与编程约定的 ESLint 配置。
4. 只负责格式化的 Prettier 配置。
5. 统一、可预测的本地开发和质量检查命令。
6. 可运行且适合当前项目的测试工具链和测试约定。
7. 与 Feature-Based Architecture 一致的模块依赖边界检查方案。
8. 对现有代码完成合理、分批、可审查的整改。
9. 一条开发者可以在本地重复执行的质量检查流程。
10. 一份真实的本地验收报告，明确通过项、未通过项和已知限制。

### 1.2 Definition of Done

只有满足以下条件，Stage 5 才能标记为完成：

- [x] 规范文档与当前项目实际架构一致，不与已确认的 Stage 2 / Stage 3 决策冲突。
- [x] TypeScript 检查脚本存在并能够检查应用源代码。
- [x] ESLint 检查脚本存在，规则没有明显冲突或无意义重复。
- [x] Prettier 格式检查脚本存在，且不承担 ESLint 的职责。
- [x] 测试命令可以在本地以非 watch 模式执行并返回正确退出码。
- [x] 架构边界有明确、可执行的检查办法；未自动覆盖的边已记录为人工审查。
- [x] 统一的本地检查入口可以执行所有已确定的必需检查。
- [x] 现有代码中本阶段范围内的阻断问题已经处理，或作为明确批准的遗留项记录。
- [x] Orval 生成代码未被手工修改，API 数据层关键行为未被本阶段破坏。
- [x] 生产构建通过。
- [x] 最终验收报告记录实际执行命令、结果和未解决问题。
- [x] 没有新增任何远程 CI/CD 配置。

---

# Stage 5.0：现状审查（只读）

## 2. 目标

弄清楚当前项目已经具备什么、缺少什么、哪些规则已有配置、哪些配置可能相互冲突，以及现有 API 数据层和路由结构应如何受到保护。

**本阶段只读取和分析，不修改任何文件。**

## 3. 审查范围

### 3.1 工程配置

检查实际存在的文件，不假设文件名或目录一定与下列示例一致：

- `package.json`
- `pnpm-lock.yaml`
- `tsconfig.json` 及其引用的其他 TypeScript 配置
- `eslint.config.*` 或旧版 ESLint 配置
- `.prettierrc*`、`prettier.config.*`
- `.prettierignore`
- `.eslintignore`（如果项目仍使用）
- `.gitignore`
- `vite.config.*`
- `vitest.config.*`（如果存在）
- `components.json`（如果使用 Shadcn UI）
- 其他与测试、模块边界、路径别名、代码生成有关的配置

### 3.2 npm scripts 与依赖

审查：

- 当前 `scripts` 的完整内容及实际行为。
- `lint`、`format`、`check`、`test`、`build` 等脚本是否职责混杂。
- 是否缺少独立 `typecheck` 命令。
- 测试命令是否默认进入 watch 模式，是否适合在自动化检查中运行。
- ESLint、Prettier、TypeScript、Vitest 和测试辅助工具是否重复、缺失或未使用。
- 依赖是否放在合理的 `dependencies` / `devDependencies` 中。
- 是否有配置声明了规则，但依赖或插件并未安装。
- 是否有安装了但实际没有配置使用的工具。

不得在本阶段安装、卸载、升级或移动依赖。

### 3.3 项目源代码抽样

至少检查以下真实代码样本：

- 一个 TanStack Router 路由文件，以及对应父路由或布局。
- 一个 Feature 目录及其公开入口（若已存在）。
- 一个页面级组件。
- 一个业务组件。
- 一个基础 UI 组件。
- 一个自定义 Hook。
- 一个纯工具函数或业务逻辑模块。
- 一组 Query Key / Query Options / Mutation（若已存在）。
- Axios 客户端与 Orval mutator / 生成请求函数。
- 至少一个 API 错误处理或认证状态处理路径。
- 至少一个测试文件（若已存在）。

抽样应覆盖真实业务代码和基础设施代码，不能只查看配置文件就得出结论。

### 3.4 架构边界

对照已经确认的 Feature-Based Architecture 和 Stage 2 项目结构规范，审查：

- Feature 是否通过明确的公开接口供外部模块使用。
- 是否存在跨 Feature 深层路径导入。
- 是否存在循环依赖。
- `shared/`、`lib/`、`components/` 是否混入了业务专属逻辑。
- `app/`、路由层、Feature 层、集成层之间的依赖是否符合既定方向。
- 生成 API 层是否与手写封装层分离。

**依赖方向以项目已经批准的架构文档为准。** 本计划不另行发明一张与现有规范冲突的依赖图。

### 3.5 当前质量基线

只运行不会改变文件的检查命令，并记录退出码和主要结果。命令需根据当前 `package.json` 调整，不存在的命令不要假设它可以运行。

建议检查顺序：

```powershell
pnpm lint
pnpm exec prettier --check .
pnpm exec tsc --noEmit
pnpm test -- --run
pnpm build
```

注意：

- 如果当前测试工具不是 Vitest，使用项目现有测试命令。
- 如果 `pnpm test -- --run` 不适用于现有脚本，应先确认脚本实际参数传递方式，不得盲目套用。
- 不要运行 `--fix`、`prettier --write` 或会自动生成/覆盖文件的命令。
- 如果构建会生成文件，记录输出目录与副作用；确认不会覆盖用户工作后再执行。
- 对于当前不存在的架构检查命令，只记录为缺项，不要在本阶段临时创建。

### 3.6 忽略规则与生成文件

检查以下内容是否被正确处理：

- `node_modules/`
- 构建输出目录
- 测试覆盖率输出
- 临时文件与本地环境文件
- Orval 生成文件
- TanStack Router 自动生成的路由树
- 其他自动生成代码

自动生成文件必须明确由生成器维护，不能把它们当作普通手写源文件进行规则整改。具体忽略范围应根据项目真实生成目录确定，避免使用过宽忽略规则掩盖手写代码问题。

## 4. Stage 5.0 交付物

生成审查报告：

`docs/reports/stage-5-current-state-audit.md`

报告至少包含：

1. 实际审查的文件和目录。
2. 当前安装的相关工具及版本。
3. 现有 scripts 和每个命令的真实用途。
4. TypeScript、ESLint、Prettier 配置现状。
5. 测试工具链现状。
6. 抽样代码审查结果。
7. 架构边界检查结果。
8. 每条基线命令的执行结果、退出码和关键错误。
9. 已经合格、需要调整、缺失、暂不适用四类清单。
10. 新增依赖建议及其必要性。
11. 对 API 数据层需要特别保护的文件、行为和测试。
12. 推荐的 Stage 5.1～5.4 实施顺序。

### Task 5.0

- [x] 5.0.1 读取工程配置与 package scripts。
- [x] 5.0.2 清点相关依赖及版本，不修改依赖。
- [x] 5.0.3 审查 TypeScript、ESLint、Prettier 配置。
- [x] 5.0.4 审查测试工具链与现有测试。
- [x] 5.0.5 抽样审查路由、Feature、组件、Hook、工具函数。
- [x] 5.0.6 审查 Axios、Orval 生成代码和 TanStack Query 集成。
- [x] 5.0.7 对照既定架构规范检查依赖边界。
- [x] 5.0.8 运行可安全执行的只读基线检查。
- [x] 5.0.9 生成审查报告和实施建议。
- [x] 5.0.10 汇报结论，等待确认后进入 Stage 5.1。

### Stage 5.0 验收门槛

- [x] 没有修改任何项目文件。
- [x] 所有结论都有实际配置或代码依据。
- [x] 没有将“未检查”写成“已合格”。
- [x] 对不能执行的基线命令说明原因。
- [x] 审查报告足以支持后续规范和工具配置决策。

---

# Stage 5.1：代码规范定稿

## 5. 目标

把审查结果转化为项目适用的规范文档。规范应说明“规则是什么、为什么需要、适用范围是什么、例外如何处理”，不应只是罗列工具选项。

规范文档应与工具配置相互对应：能自动检查的规则尽量由工具落实；无法自动检查的规则明确人工审查方式。

## 6. 规范文档结构

建议组织为：

```text
docs/
└── standards/
    ├── README.md
    ├── code-style.md
    ├── typescript.md
    ├── naming-and-imports.md
    ├── react-components.md
    ├── hooks.md
    ├── state-management.md
    ├── error-handling.md
    └── testing.md
```

现有文件路由、项目结构、API 架构规范继续保留原有位置；本阶段通过引用它们建立关联，不重复复制整份内容。

### 6.1 `README.md`：规范总览

必须包含：

- 规范适用范围和优先级。
- 项目技术架构摘要。
- 各规范文档的职责和阅读顺序。
- 自动化规则与人工约定的边界。
- 例外申请、临时禁用规则和后续清理要求。
- 自动生成文件的特殊处理原则。
- 与 Stage 2 路由/目录规范、Stage 3 API 规范的关系。

### 6.2 `code-style.md`：格式与通用代码风格

必须规定：

- Prettier 是唯一格式化标准。
- ESLint 不承担代码排版职责。
- 分号、引号、尾逗号、缩进、行宽、换行符等具体值，以 Stage 5.0 现状和团队确认结果为依据。
- 注释、TODO、FIXME 的使用约定。
- `eslint-disable` 的使用条件：尽可能局部化，并说明原因；禁止无理由的文件级或全局禁用。
- 格式化与 Lint 修复命令的职责区分。

### 6.3 `typescript.md`：类型安全

必须规定：

- 保持并合理使用 `strict` 模式。
- `any` 的限制和允许例外。
- `unknown` 在不可信输入和异常捕获中的使用。
- 类型断言和非空断言的限制。
- `@ts-expect-error` 必须附带说明，并避免使用 `@ts-ignore` 隐藏错误。
- `type` 与 `interface` 的选择规则。除非项目存在明确需求，不为二者制造无意义的绝对化规定。
- DTO、API 生成类型、领域类型、组件 Props 和表单类型之间的边界。
- 联合类型、字面量类型、常量对象和枚举的选择原则。
- 泛型的使用边界，避免为了抽象而引入难以理解的复杂泛型。
- 可选属性、`null`、`undefined` 和缺失字段的语义。
- 不可信外部数据的校验边界。

以下严格选项不得未经评估直接开启：

- `noUncheckedIndexedAccess`
- `exactOptionalPropertyTypes`
- 其他可能大幅影响现有代码的严格选项

如建议开启，必须提供影响评估、整改范围和验证结果。

### 6.4 `naming-and-imports.md`：命名与导入

必须规定：

- 组件、函数、变量、类型、常量、Hook、文件和目录的命名方式。
- TanStack Router 特殊文件名必须服从路由约定，不套用普通模块文件命名规则。
- 测试文件命名方式与被测模块对应。
- 导入分组、排序和组间空行规则。
- 类型导入约定（例如 `import type`）。
- 路径别名与相对路径的适用边界。
- Feature 公开入口与禁止跨 Feature 深层导入的约定。
- 避免重复导入、未使用导入和仅为排序而引入多个工具。

### 6.5 `react-components.md`：React 组件

必须规定：

- 页面组件、业务组件、基础 UI 组件的职责边界。
- 组件拆分的判断标准，不使用机械的行数阈值。
- Props 的定义、命名、默认值和回调命名约定。
- 组合优先于过度复杂的配置型组件。
- 受控与非受控组件的适用情形。
- 表单、Dialog、列表和异步状态组件的基本约定。
- 避免不必要的状态、重复派生状态和过度使用 `useEffect`。
- React 19 特性只能在实际使用场景和当前依赖版本支持的前提下采用。
- `components/ui/` 只承载基础 UI 能力，不得成为业务组件的存放处。

### 6.6 `hooks.md`：Hooks

必须规定：

- 遵守 Rules of Hooks。
- 自定义 Hook 的命名和职责。
- 何时抽取 Hook，何时保留在组件内。
- Hook 参数、返回值和副作用设计。
- Effect 的依赖和清理逻辑。
- 不重复维护 TanStack Query 已负责的服务端状态。
- 不把多个无关业务的逻辑塞进通用 Hook。
- Hook 的归属遵循 Feature 边界。

### 6.7 `state-management.md`：状态管理与数据流

必须明确以下状态分类和职责：

| 状态类型                   | 首选归属                                         |
| -------------------------- | ------------------------------------------------ |
| 服务端数据、缓存、请求状态 | TanStack Query                                   |
| 页面局部交互状态           | React 本地状态                                   |
| 路由参数和搜索参数         | TanStack Router                                  |
| 表单状态                   | 项目现有表单方案；如尚未统一，先基于实际需求评估 |
| 跨页面客户端共享状态       | 只有在确有共享需求时才引入/使用全局状态方案      |

还必须规定：

- Query Key 的归属和唯一性。
- Query Options / Mutation 的 Feature 归属。
- 查询缓存失效和乐观更新的基本原则。
- Router Loader 与 Query Cache 的协调边界，避免双重持有业务数据。
- 不把服务端数据随意复制到 Context、Zustand 或组件本地状态。
- 页面不能绕过 Feature/API 抽象层直接拼接请求。
- API 生成代码与手写业务编排代码必须分离。

### 6.8 `error-handling.md`：错误处理

必须规定：

- API 传输错误、业务错误、表单校验错误和程序异常的区分。
- Axios 层、TanStack Query 层、Feature 层和 UI 层的职责。
- 401、403、4xx、5xx、网络错误及取消请求的处理边界。
- 403 中 CSRF 错误与权限不足的区分必须遵循后端稳定错误码；不能仅凭 HTTP 状态码猜测。
- 同一个错误不得由多个层重复弹出 Toast / Sonner。
- 何时使用页面错误状态、局部错误提示或全局通知。
- 不吞掉异常；catch 后必须处理、转换或重新抛出。
- 不向用户展示敏感内部信息，不将服务端调试详情直接暴露在 UI。

不得在本阶段擅自改变当前认证、CSRF 和 API 错误协议。若当前协议不足以支撑规范，应将问题记录为独立事项。

### 6.9 `testing.md`：测试

必须规定：

- 单元测试、组件/集成测试和 E2E 测试的适用范围。
- 当前阶段必须具备的本地测试能力，以及暂不引入 E2E 的理由（如适用）。
- 测试文件命名、目录和命名风格。
- 测试应验证用户可观察行为和业务结果，不绑定不必要的内部实现细节。
- Mock 的边界：优先隔离外部依赖，不要过度 Mock 被测逻辑。
- API Mock、测试数据构造、时间和随机性的处理约定。
- 异步操作、错误状态、加载状态和表单交互测试方式。
- 生成 API 代码通常不逐函数重复测试；重点验证自定义 mutator、请求配置和 Feature 行为。
- 测试命令必须能够在非 watch 模式运行并返回正确退出码。
- 覆盖率门槛是否设置必须基于当前基线和业务风险决定，不为追求数字随意设定。

## 7. Stage 5.1 任务

- [x] 5.1.1 对照 Stage 5.0 审查报告确定规范适用范围。
- [x] 5.1.2 确认哪些规则由 Prettier / ESLint / TypeScript / 测试工具自动执行。
- [x] 5.1.3 确认命名、导入、组件、Hook 和类型约定。
- [x] 5.1.4 确认 API、Query、错误处理与状态管理边界。
- [x] 5.1.5 确认测试分层与 Mock 规范。
- [x] 5.1.6 创建并完善 `docs/standards/` 下的规范文档。
- [x] 5.1.7 检查文档之间是否重复、矛盾或与旧规范冲突。
- [x] 5.1.8 输出规则到工具配置的映射表。
- [x] 5.1.9 汇报规范定稿稿件并等待确认。

### 规则映射表示例

| 规则               | 规范文档                         | 执行方式                |
| ------------------ | -------------------------------- | ----------------------- |
| 格式统一           | `code-style.md`                  | Prettier                |
| 禁止无意的隐式 any | `typescript.md`                  | TypeScript / ESLint     |
| Hook 调用规则      | `hooks.md`                       | ESLint React Hooks 规则 |
| 导入排序           | `naming-and-imports.md`          | 单一 ESLint 导入规则    |
| Feature 依赖边界   | `state-management.md` / 架构规范 | ESLint 或专用边界检查   |
| API 错误分层       | `error-handling.md`              | 代码审查 + 相关测试     |
| 业务行为回归       | `testing.md`                     | Vitest / 现有测试框架   |

### Stage 5.1 验收门槛

- [ ] 每条重要规范有明确目的、范围和执行方式。
- [ ] 不复制或覆盖已有路由、目录、API 架构规范。
- [ ] 不引入与当前代码无关的泛化规则。
- [ ] 对无法自动检查的规则说明人工检查方式。
- [ ] 规则映射表完整。

---

# Stage 5.2：本地质量工具链配置

## 8. 目标

根据已定稿规范配置本地工具。配置应尽可能小、职责清楚、适配当前依赖版本，不追求堆叠插件。

## 9. TypeScript 配置

### 9.1 工作内容

- 审查 `tsconfig` 的引用结构和各配置文件适用范围。
- 确保应用源代码受到严格类型检查。
- 检查 `strict` 及其子选项是否合理启用。
- 核对 `moduleResolution`、`jsx`、`lib`、`types`、路径别名等配置与 Vite / TanStack 当前版本兼容。
- 避免让生成文件、构建输出或依赖声明污染应用源码检查范围。
- 根据实际项目需求决定是否拆分 app、node、test 等 TypeScript 配置。
- 对新增严格选项先评估再启用。

### 9.2 验收

- [x] `pnpm typecheck` 能独立执行。
- [x] 检查范围覆盖真实应用源代码。
- [x] `skipLibCheck` 保留用于声明文件检查；应用源码仍由 `pnpm typecheck` 覆盖。
- [x] 配置没有误排除关键源代码。
- [x] 命令行与 ESLint 使用同一 `tsconfig.json`。

## 10. ESLint 配置

### 10.1 规则分组

根据现有版本和兼容性评估后，组织以下规则：

1. JavaScript / TypeScript 正确性和危险模式。
2. React 组件和 React Hooks 规则。
3. Promise / 异步处理规则。
4. 导入顺序、重复导入与未使用导入规则。
5. 可访问性规则（仅在依赖和 JSX 环境适配后纳入）。
6. 架构依赖限制。
7. 测试文件专属规则（确有需要时）。

### 10.2 配置原则

- 先识别当前 ESLint 主版本和 Flat Config / Legacy Config 形式，不直接复制不兼容配置。
- 尽量复用项目现有 TanStack / TypeScript / React 规则集。
- 禁止重复承担同一职责的排序规则。
- 不启用大量低收益、噪声高或与项目无关的规则。
- 生成文件、路由树等自动生成代码按精确路径单独处理。
- 测试代码可以有有限的规则差异，但不能整体关闭类型和质量检查。
- 规则启用顺序采用渐进方式：先基础正确性，再风格约定，最后架构限制。
- React Hooks 规则优先使用 `eslint-plugin-react-hooks` 的官方 `recommended` Flat Config，不启用实验性的 `recommended-latest`。
- `no-floating-promises` / `no-misused-promises` 等类型感知规则必须先评估 `projectService` 兼容性、Lint 耗时和现有告警，再决定是否启用及严重级别。

### 10.3 导入排序策略

必须只选择一个主排序工具/规则负责导入分组和排序。选择前检查：

- 实际注册的插件命名空间：当前依赖是 `eslint-plugin-import-x`，但配置可能把它注册为 `import`；规则前缀必须以 `eslint --print-config` 为准。
- 是否支持当前 ESLint 版本。
- 是否与现有插件配置冲突。
- 是否支持 `import type`。
- 是否能表达项目的别名和 Feature 公开入口规则。
- 自动修复是否稳定。

不得无差别同时配置 `import/order`、`sort-imports` 和其他排序插件来重复排序。

### 10.4 验收

- [ ] `pnpm lint` 能检查项目目标源代码。
- [ ] `pnpm lint:fix` 只执行 ESLint 修复，不运行 Prettier。
- [ ] 没有无法解释的规则重复或冲突。
- [ ] 自动生成文件按精确范围处理。
- [ ] `eslint-disable` 使用情况可审查。

## 11. Prettier 配置

### 11.1 工作内容

根据 Stage 5.0 基线与 Stage 5.1 规范，统一：

- 分号。
- 单引号 / 双引号。
- 尾逗号。
- 缩进宽度。
- 行宽。
- JSX 属性和括号格式。
- 换行符。
- Markdown、JSON、YAML 等非 TS 文件的格式化适用范围。

具体选项应写入单一配置来源。不要在 EditorConfig、Prettier、ESLint 中设置彼此冲突的格式规则。

### 11.2 验收

- [ ] `pnpm format` 只负责格式化。
- [ ] `pnpm format:check` 只负责检查格式。
- [ ] Prettier 不扫描依赖、构建输出和不应改动的生成目录。
- [ ] ESLint 不与 Prettier 争夺排版控制权。

## 12. 测试工具链

### 12.1 工作内容

以 Stage 5.0 发现的现有工具为起点：

- 如果已经有合适的 Vitest 配置，优先修正而不是重建。
- 如果没有测试框架，再评估 Vitest 与当前 Vite / React 版本的兼容性后决定是否引入。
- React Testing Library 等组件测试工具只在需要真实组件行为测试时添加。
- MSW 等 API Mock 工具只在能够明显提升测试隔离与可维护性时添加。
- 不为尚未开展的 E2E 测试提前引入一套完整工具链。
- 测试环境配置必须与应用运行环境区分清楚。

### 12.2 测试命令

建议目标命令：

```powershell
pnpm test
pnpm test:watch
```

其中 `pnpm test` 必须是一次性执行、适合质量验收的非 watch 命令；`pnpm test:watch` 才用于本地持续开发。若项目现有命名习惯不同，可以保留现有命名，但必须做到职责明确。

### 12.3 验收

- [ ] 测试能在本地启动并正确退出。
- [ ] 至少有一个真实测试用例验证测试环境有效。
- [ ] 测试环境不依赖生产密钥或真实线上服务。
- [ ] 测试命令在 PowerShell / pnpm 环境可用。
- [ ] 未引入当前阶段不需要的大型 E2E 工具链。

## 13. 架构依赖边界检查

### 13.1 工作内容

根据当前真实目录和已批准架构规则，选择适合的自动化方式：

优先考虑：

1. 利用 ESLint 已有规则表达简单的导入限制。
2. 对复杂 Feature 边界再评估专用依赖检查工具。
3. 如果某些业务边界暂时无法可靠自动化，列明人工检查清单，不得声称已自动验证。

检查目标包括：

- Feature 之间是否绕过公开入口直接深层导入。
- 是否存在禁止方向的依赖。
- `shared/`、`integrations/`、应用路由层与 Feature 的依赖关系是否符合既定规范。
- 是否存在循环依赖。

### 13.2 原则

- 不为了自动化而牺牲规则准确性。
- 不创建第二套与 Stage 2 决策冲突的架构约定。
- 不因为暂时无法自动化就放弃架构边界；需要保留人工检查清单。
- 仅检查真实存在的目录和模块，不为不存在的 Feature 创建规则占位。
- Stage 5.2 已审查 `src/features/auth` 的公开接口、内部边界、深层导入和循环依赖，并决定不配置专用自动化；复核后保留人工检查清单，不建立空的 `check:architecture`。

### 13.3 验收

- [x] 依赖边界规则与 Stage 2 文档一致。
- [x] 自动检查能识别明确禁止的依赖。
- [x] 允许的依赖有正向 fixture，未误报。
- [x] 未自动覆盖的边已记录人工检查方案。

## 14. 本地脚本体系

### 14.1 目标脚本

根据项目实际工具调整，但最终应提供职责清晰的命令：

| 命令                | 职责                                           |
| ------------------- | ---------------------------------------------- |
| `pnpm dev`          | 本地开发服务器                                 |
| `pnpm format`       | Prettier 自动格式化                            |
| `pnpm format:check` | Prettier 格式检查                              |
| `pnpm lint`         | ESLint 检查                                    |
| `pnpm lint:fix`     | ESLint 自动修复                                |
| `pnpm typecheck`    | TypeScript 类型检查                            |
| `pnpm test`         | 一次性运行测试，不进入 watch                   |
| `pnpm test:watch`   | 本地测试 watch 模式                            |
| `pnpm build`        | 生产构建                                       |
| `pnpm check`        | 快速检查：格式、Lint、类型、测试、API 生成检查 |
| `pnpm check:full`   | 完整检查：执行 `check` 后再执行生产构建        |

### 14.2 `check` 命令

本地检查分为两级：

#### `pnpm check`：快速检查

覆盖：

1. Prettier 格式检查。
2. ESLint。
3. TypeScript。
4. 测试（非 watch）。
5. API 生成检查（`api:check`）。

不包含生产构建，便于日常快速执行。

#### `pnpm check:full`：完整检查

执行 `pnpm check` 后再执行 `pnpm build`，用于准备验收或需要完整构建验证时。

#### 架构检查

Stage 5.2 已审查当前架构边界，并决定不增加 `check:architecture`；未建立空脚本。

脚本实现必须兼容 Windows / PowerShell。优先使用 package scripts 的跨平台串联能力；只有实际需求明确时才增加脚本执行器依赖。必须明确区分快速检查与完整检查，不得让 `check` 的含义含糊不清。

### 14.3 验收

- [ ] 每个脚本职责单一。
- [ ] `format` 和 `lint:fix` 不互相调用。
- [ ] `test` 不会意外进入 watch 模式。
- [ ] `check` 失败时能够返回非零退出码。
- [ ] 命令适配当前 Windows / PowerShell 环境。
- [ ] 不需要 GitHub Actions 或远程服务即可运行。

## 15. Stage 5.2 任务

- [x] 5.2.0 以实际 HEAD 和当前工作区重新审查：登录/注册 UI、i18n、主题、Hook、Provider、表单和 `src/features/auth`；形成新的基线。
- [x] 5.2.1 按审查结论更新 TypeScript 配置（保持现有严格配置，无需修改）。
- [x] 5.2.2 整理 ESLint 配置和规则分组。
- [x] 5.2.3 选择并配置唯一的导入排序规则（`import/order` warn）。
- [x] 5.2.4 配置 Prettier 和忽略范围（保持现有配置）。
- [x] 5.2.5 配置或补齐本地测试工具链（Vitest 保持；MSW 只评估，不接入）。
- [x] 5.2.6 审查 `src/features/auth` 的公开入口、内部边界、深层导入和循环依赖；启用 `import/no-cycle`，其余边界记录人工方案。
- [x] 5.2.7 整理 package scripts（新增 `check:full`）。
- [x] 5.2.8 检查生成文件、路由树和构建输出的忽略范围。
- [x] 5.2.9 更新开发者本地命令说明。
- [x] 5.2.10 执行工具链自测并汇报结果。

执行记录：[Stage 5.2 工具链配置记录](../reports/stage-5.2-toolchain-configuration.md)。

### Stage 5.2 验收门槛

- [x] 新配置与安装的实际工具版本兼容。
- [x] 无冗余插件或冲突配置。
- [x] 本地核心命令可以运行。
- [x] 不包含任何远程 CI/CD 配置。
- [x] 没有误改 API 数据层行为。

---

# Stage 5.3：现有代码整改

## 16. 目标

让当前项目逐步符合已批准的规范。整改必须以 Stage 5.2 重新审查形成的当前工作区基线，以及已经批准的 Stage 5.1 代码规范为依据。Stage 5.0 历史基线仅供追溯，不得作为当前代码整改的唯一依据。

## 17. 整改策略

### 17.1 先处理阻断问题

优先修复：

- TypeScript 类型检查错误。
- ESLint 中真实的正确性问题。
- React Hooks 规则违规。
- 未处理的 Promise / 明确的异步错误。
- 明确的模块循环依赖或禁止的跨 Feature 深层导入。
- 会导致测试无法执行的配置问题。

### 17.2 再处理一致性问题

按模块分批处理：

- 命名不一致。
- 导入顺序和类型导入不一致。
- 组件 Props 和 Hook 约定不一致。
- 错误处理方式重复或职责不清。
- Query Key / Mutation 归属不符合既定结构。
- 测试缺失或测试质量不足。

### 17.3 格式化的处理

- 先确认 Prettier 配置最终版本。
- 在确认变更范围后再格式化。
- 如果全仓格式化会造成大量无意义 diff，应按目录或功能分批执行。
- 自动生成代码和路由树依照生成器机制处理，不手工修改生成产物。

### 17.4 `any` 与例外处理

- 不要求无差别将所有 `any` 机械替换成复杂类型。
- 对真正不可信的数据使用 `unknown` 并在边界处校验。
- 对第三方类型缺陷或生成代码的必要断言，记录原因并将例外限制在最小范围。
- 不允许为了清理 ESLint 错误而大量添加 `eslint-disable`、`@ts-ignore` 或宽泛类型断言。

## 18. 建议整改批次

实际批次根据审查报告调整，建议顺序如下：

### Batch A：工程与基础设施

- TypeScript / ESLint / Prettier 配置。
- 脚本和忽略文件。
- 路由树生成文件处理。
- 测试配置。

### Batch B：共享基础代码

- `shared/`、基础工具、基础 UI 组件。
- 只整改真正属于共享层的能力。
- 不把业务逻辑为了方便迁入共享层。

### Batch C：API 集成与 Feature 数据逻辑

- 手写 Axios 封装、Orval mutator 和 API 错误映射。
- Feature Query Key、Query Options、Mutation。
- 认证状态和 CSRF 相关代码。
- 仅在规范问题确实存在时整改，不重做 API 数据层。

### Batch D：路由与页面组件

- TanStack Router 文件和布局。
- 页面组件和 Feature 业务组件。
- 表单、Dialog、加载/错误/空状态。

### Batch E：测试与收尾

- 为关键纯逻辑和用户可观察行为补充测试。
- 整理临时例外和 lint-disable。
- 复核架构依赖。

## 19. 每批整改的固定流程

每一个 Batch 都必须执行：

1. 说明本批涉及的文件和规范依据。
2. 记录修改前基线。
3. 只修改本批范围内的问题。
4. 运行与本批相关的 Lint / TypeScript / 测试。
5. 检查 diff，排除无关格式或逻辑变更。
6. 对 API / Auth / Query 相关批次，额外核对请求行为、缓存语义和错误处理没有改变。
7. 汇报完成项、未完成项和风险，再进入下一批。

### Task 5.3

- [x] 5.3.1 建立待整改问题清单并按严重程度排序。
- [x] 5.3.2 完成 Batch A：工程与基础设施。
- [x] 5.3.3 完成 Batch B：共享基础代码。
- [x] 5.3.4 完成 Batch C：API 集成与 Feature 数据逻辑。
- [x] 5.3.5 完成 Batch D：路由与页面组件。
- [x] 5.3.6 完成 Batch E：测试与收尾。
- [x] 5.3.7 复核所有临时规则豁免和类型例外。
- [x] 5.3.8 检查每批变更的 Git diff，确认无不相关修改。

执行记录：[Stage 5.3 代码整改记录](../reports/stage-5.3-code-remediation.md)。

### Stage 5.3 验收门槛

- [x] 所有已批准的阻断级问题已解决。
- [x] 遗留问题均有原因、影响、责任范围和后续处理建议。
- [x] API 数据层关键行为没有被意外改变。
- [x] 自动生成文件没有被手工修改。
- [x] 项目结构没有因整改而违反 Feature 边界。

---

# Stage 5.4：本地质量验收

## 20. 目标

在本地环境完整执行质量检查，确认配置有效、规则可以执行、现有代码达到已批准的质量标准，并留下可复核的验收报告。

## 21. 本地验收流程

根据最终脚本名称执行，目标流程如下：

```powershell
pnpm check
pnpm build
```

若已实现 `pnpm check:full`，可直接执行：

```powershell
pnpm check:full
```

当前没有 `check:architecture`，不要运行不存在的命令。架构边界按审查报告中确定的人工检查项执行；当前工作区已有 `src/features/auth`，Stage 5.2 完成架构复核后再评估自动化。

## 22. 验收检查表

### 22.1 代码格式与静态检查

- [x] Prettier 检查通过。
- [x] ESLint 检查通过。
- [x] TypeScript 检查通过。
- [x] 没有因忽略规则扩大而隐藏本应检查的手写源码。

### 22.2 测试

- [x] 测试以非 watch 模式执行。
- [x] 所有现有测试通过。
- [x] 新增测试覆盖本阶段确认的关键行为。
- [x] 测试失败时命令返回非零退出码。

### 22.3 架构

- [x] Feature 依赖方向符合既定规范。
- [x] 没有新增循环依赖。
- [x] 没有未经允许的跨 Feature 深层导入。
- [x] 共享层没有成为业务代码的临时容器。

### 22.4 API 数据层回归保护

至少复核：

- [x] Axios 实例和请求基础配置没有被规范整改意外改变。
- [x] Orval 生成代码仍由生成器维护。
- [x] 自定义 mutator 的请求和响应行为符合现有实现。
- [x] Cookie Session / CSRF 相关处理未被意外修改。
- [x] 401 / 403 等错误处理语义没有被简单合并或误判。
- [x] TanStack Query 的 Query Key、缓存失效和 Mutation 语义没有无关变化。
- [x] 文件/媒体请求若存在 Range 或二进制处理，其行为没有被破坏。

### 22.5 构建与工作区

- [x] 生产构建通过。
- [x] 构建产物和临时文件未被误纳入源码。
- [x] `git status` 中没有意外生成或修改的文件。
- [x] 没有新增 GitHub Actions / 远程 CI 配置。
- [x] 所有最终命令都可由开发者在本地重复执行。

## 23. 验收报告

生成：

`docs/reports/stage-5-local-quality-acceptance.md`

内容至少包括：

1. 最终规范文档清单。
2. 最终工具和版本清单。
3. 最终 scripts 列表及用途。
4. 每条验收命令、执行时间（可选）、退出码和结果。
5. 测试通过数量与失败数量（适用时）。
6. 架构检查结果。
7. API 数据层回归检查结果。
8. 本阶段修改的文件范围摘要。
9. 遗留问题与风险。
10. 明确声明本阶段仅完成本地质量体系，不包含 CI/CD。

### Task 5.4

- [x] 5.4.1 执行 Prettier 检查。
- [x] 5.4.2 执行 ESLint 检查。
- [x] 5.4.3 执行 TypeScript 检查。
- [x] 5.4.4 执行所有本地测试。
- [x] 5.4.5 执行架构边界检查。
- [x] 5.4.6 执行生产构建。
- [x] 5.4.7 执行统一 `pnpm check` 并验证失败退出码。
- [x] 5.4.8 复核 API 数据层回归保护项。
- [x] 5.4.9 复核 Git diff 与工作区状态。
- [x] 5.4.10 生成本地质量验收报告。
- [x] 5.4.11 汇报最终结果和未解决问题。

执行记录：[Stage 5 本地质量验收报告](../reports/stage-5-local-quality-acceptance.md)。

---

# 24. 最终交付物清单

## 24.1 文档

- [x] `docs/standards/README.md`
- [x] `docs/standards/code-style.md`
- [x] `docs/standards/typescript.md`
- [x] `docs/standards/naming-and-imports.md`
- [x] `docs/standards/react-components.md`
- [x] `docs/standards/hooks.md`
- [x] `docs/standards/state-management.md`
- [x] `docs/standards/error-handling.md`
- [x] `docs/standards/testing.md`
- [x] `docs/reports/stage-5-current-state-audit.md`
- [x] `docs/reports/stage-5.2-toolchain-configuration.md`
- [x] `docs/reports/stage-5.3-code-remediation.md`
- [x] `docs/reports/stage-5-local-quality-acceptance.md`
- [x] `docs/reports/stage-5.5-maintenance-audit.md`
- [x] `docs/reports/stage-5.5-architecture-guard-design.md`
- [x] `docs/reports/stage-5.5.3-architecture-guard-implementation.md`
- [x] `docs/plans/stage-5-code-standards-and-local-quality.md`

实际文档可根据 Stage 5.0 结果合并或精简，但不能丢失必要规范主题。

## 24.2 配置和工具

按需更新，不要求为了清单而强制创建：

- [x] TypeScript 配置。
- [x] ESLint 配置。
- [x] Prettier 配置和忽略规则。
- [x] 测试框架配置。
- [x] 架构依赖检查（`import/no-restricted-paths` + `import/no-cycle` + fixture 测试 + 人工审查）。
- [x] `package.json` 本地 scripts。
- [x] 生成文件及构建输出忽略范围。

## 24.3 明确不交付

- GitHub Actions。
- 远程 CI/CD。
- Pull Request 检查流程。
- 分支保护规则。
- 强制 Git Hooks。

---

# 25. 执行代理的最终指令

当前有效状态：

1. Stage 5.0 已完成并通过验收，不得重复执行历史审查任务。
2. Stage 5.1 已完成并提交，代码规范以已批准的版本为准。
3. Stage 5.2 工具链配置已完成并提交，遗留的 Lint warning 与边界问题已由 Stage 5.3 处理。
4. Stage 5.3 现有代码整改已完成并提交。
5. Stage 5.4 本地质量验收已完成。
6. Stage 5.5.3 Architecture Guard 已实施并通过 `pnpm check` / `check:full`，等待用户最终确认。
7. Stage 5.5.3 之后不得自动进入下一个工程阶段；需要用户明确指令。

仍适用的通用约束：

- 不得在未批准时修改工程配置、依赖或业务代码。
- 不得修改 Orval 生成产物；不得未经批准改变 API、认证、CSRF、缓存和路由行为。
- 不得将不属于共享层的业务代码迁入共享目录。
- 不得引入远程 CI/CD，也不要把 Git Hooks 作为本阶段必需条件。
- 所有终端命令需适配 Windows / PowerShell 和项目当前 pnpm 版本。
- 对无法完成的任务如实说明原因，不得把未执行写成已通过。

---

## 26. 阶段完成记录

| 阶段                        | 完成状态 | 完成日期   | 说明                                                   |
| --------------------------- | -------- | ---------- | ------------------------------------------------------ |
| Stage 5.0：现状审查         | [x]      | 2026-12-12 | 用户验收通过                                           |
| Stage 5.1：规范定稿         | [x]      | 2026-12-12 | 已完成并提交                                           |
| Stage 5.2：工具链配置       | [x]      | 2026-12-12 | 完成并提交；16 条 warning 已由 5.3 清零                |
| Stage 5.3：现有代码整改     | [x]      | 2026-12-12 | 完成并提交；`check` / `check:full` 通过                |
| Stage 5.4：本地质量验收     | [x]      | 2026-12-12 | 完成；验收报告已生成，等待用户最终确认                 |
| Stage 5.5：维护审查与 Guard | [x]      | 2026-12-12 | 审查、设计与 Architecture Guard 实施完成；等待最终确认 |
