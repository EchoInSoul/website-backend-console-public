# 模块边界与依赖规范

> 对应决策：D-002
>
> 核心要求：Feature 内聚、公开接口、单向依赖、无循环依赖
>
> 状态：规范基线 v1.1
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. Feature 定义

Feature 是围绕一个稳定业务能力形成的模块边界。模块内部可以包含页面、组件、Hook、类型、Schema、API 适配和业务工具。Feature 不等于一个页面，也不等于一个 API Controller。

判断 Feature 是否划分合理，应考虑：

- 是否围绕一个可描述的业务能力或领域概念。
- 模块内部的代码是否经常一起变化。
- 是否能清楚描述模块提供什么能力、由谁负责。
- 是否能避免大量跨模块读取内部状态或文件。

不得仅按“组件、Hook、API、类型”划分全局模块，再让业务代码分散到这些目录。

## 2. 模块公开接口

跨 Feature 导入必须通过被依赖 Feature 的显式公开接口。默认入口为该模块根目录的 `index.ts`，但仅在确有外部消费者时创建。

示例：

```ts
// 允许：跨模块通过 Feature 入口
import { ProjectSummary } from '#/features/projects'

// 禁止：跨模块穿透内部目录
import { ProjectSummary } from '#/features/projects/components/project-summary'
import { useProjectDetail } from '#/features/projects/hooks/use-project-detail'
```

公开接口规则：

- 只导出外部确实需要的组件、Hook、类型或用例能力。
- 不得把整个内部目录无差别全部 re-export。
- 不为每个子目录机械创建 `index.ts`。
- 不向外暴露纯内部实现、未稳定的状态结构或可随时替换的辅助函数。
- 公开入口应保持明确、稳定、可审查。

## 3. 依赖方向

依赖关系不是串行层级，应按以下有向关系理解：

```text
Application composition (Router entry / root route)
   ├── routes/ ───────────────> Feature public interfaces
   ├── app/layouts/ (optional)
   └── integrations/* providers

Feature modules
   ├──> components/ui
   ├──> components/shared
   ├──> hooks
   ├──> lib
   ├──> integrations/api
   ├──> integrations/query
   └──> integrations/auth (optional)

components/shared ──> components/ui / lib (when needed)
integrations/* ─────> lib / lower-level integration contracts (when needed)
```

该图表达可允许的依赖方向，不要求所有 Feature 都依赖所有基础层。禁止箭头反向穿透到调用方或业务 UI。

更精确的约束：

- Route 可以依赖 Feature 公开接口，负责组合页面与路由生命周期。
- Feature 可以依赖基础 UI、共享 UI、通用 Hook、lib、API 与 Query 基础设施。
- `components/ui`、`components/shared`、`hooks`、`lib`、`integrations` 不得依赖具体业务 Feature。
- 基础设施层不允许导入 React 页面或业务组件来完成初始化。
- `integrations/api` 不得依赖 Feature；Feature 调用 API，而不是 API 层反向调用 Feature。
- Feature 之间默认不建立直接依赖。

## 4. 认证 Feature 与底层认证适配边界

认证并不是所有层都可以随意依赖的全局模块：

- `features/auth` 归属登录/退出界面、认证相关用例协调和用户可见交互。
- `integrations/auth`（若需要）归属无 UI 的凭据访问或会话适配契约。
- `integrations/api` 可以依赖 `integrations/auth` 暴露的低层接口，但不得依赖 `features/auth`。
- `routes/_authenticated/route.tsx` 通过 Router Context 或认证基础设施调用统一认证状态，不自行读取 Storage，也不复制 Token 刷新逻辑。
- `features/auth` 不应反向成为所有基础设施的依赖入口。

具体凭据持久化方式、跨标签页同步和刷新机制留到认证专项阶段确认。

## 5. Feature 间协作

优先级如下：

1. **由上层组合**：两个 Feature 的页面或组件由 Route / App 组合，传递必要且稳定的值或回调。
2. **通过公开接口协作**：确实需要使用另一个 Feature 对外提供的能力时，通过其公开入口。
3. **提取稳定的共享领域能力**：若多个 Feature 长期共享同一明确概念，先识别其真正归属，再讨论独立模块或共享抽象。

禁止通过直接导入内部文件、读取另一个 Feature 的内部 Store、访问未公开 Query Key 或调用内部 Hook 建立隐式协作。

如果一个 Feature 必须大量了解另一个 Feature 的内部结构才能工作，通常说明模块边界不清晰，应重新评估职责划分。

## 6. 共享层准入条件

共享不是“暂时不知道放哪”的代名词。提取到共享层前必须确认：

- 至少有真实的跨模块复用需求，或该能力从定义上就是基础设施。
- 不包含特定业务实体、业务权限和业务流程。
- API 足够稳定，不需要接收大量业务开关来兼容不同 Feature。
- 共享层无需反向引用调用方 Feature。

`components/ui/` 是基础 UI 组件库，不受业务组件抽取数量门槛约束；但不能成为业务组件的藏身处。

业务能力找不到归属时，必须先明确业务边界，不得直接塞进全局层、共享目录或某个“common”分组。

## 7. 循环依赖

模块依赖图必须是有向无环图（DAG）。禁止：

- Feature A 导入 Feature B，Feature B 同时导入 Feature A。
- 通过相互 re-export 形成间接环路。
- 通过全局 barrel 文件隐藏真实循环依赖。
- 为避免循环依赖而把业务逻辑搬进 `lib/` 或基础 UI。

发生循环依赖时，应优先：

1. 将公共契约放到更合理的上层抽象或明确归属的模块。
2. 由 Route / App 负责组合两个业务能力。
3. 拆分职责过大的 Feature。
4. 移除不必要的双向调用。

不得只通过动态导入或重排导出顺序掩盖结构性问题。

## 8. 类型边界

- 公开类型应通过 Feature 公开入口导出。
- 内部类型保持模块私有，不要为了方便全部导出。
- 不允许跨 Feature 依赖对方的内部类型文件。
- API DTO 与领域类型必须明确区分；必要时使用映射层转换。
- 共享类型只有在语义确实稳定且跨模块通用时才进入共享层。

## 9. 评审规则

涉及新增 Feature、Feature 合并/拆分、跨模块依赖、共享层提取或公开接口扩展时，PR 描述必须说明：

- 业务边界是什么。
- 新代码归属哪个模块，为什么。
- 是否有跨 Feature 依赖；若有，使用了哪个公开接口。
- 是否新增共享抽象；若有，真实复用场景是什么。
- 是否可能形成环路。

## 10. 反例

| 做法                                                  | 问题                   | 正确方向                                                       |
| ----------------------------------------------------- | ---------------------- | -------------------------------------------------------------- |
| 把 `ProjectCard` 放进 `components/shared/`            | 组件包含项目业务概念   | 放入 `features/projects/components/`，需要外部使用时公开导出。 |
| 把 `formatTaskStatus` 放进 `lib/`                     | 工具包含任务领域语义   | 放入 `features/tasks/utils/`。                                 |
| Feature A 直接导入 Feature B 的 Hook 内部路径         | 穿透模块边界           | 由 B 的公开接口提供稳定能力，或由上层组合。                    |
| 为图省事建立全局 `index.ts` 导出所有 Feature 内部文件 | 隐藏依赖并扩大公共 API | 每个 Feature 单独维护最小公开入口。                            |
| 两个 Feature 相互调用内部服务                         | 双向耦合               | 重划边界或由上层协调。                                         |

## 11. 维护要求

模块公开接口不是越多越好。每次增加导出都应确认是否存在真实消费者；每次删除导出都应检索引用并验证构建。代码审查应关注依赖方向，而不只关注文件是否能编译。

## 12. 自动化边界检查策略

模块边界必须同时具备工具检查和人工审查。自动化检查应优先复用项目已经安装的 ESLint 及插件；只有现有规则无法可靠表达边界时，才考虑引入额外工具。

### 12.1 首选检查项

- **循环依赖**：评估启用现有 `import/no-cycle` 规则。启用前检查 TypeScript 类型导入、动态导入及生成文件带来的误报，并用一个允许样例和一个故意形成环路的样例验证。
- **基础层禁止依赖 Feature**：评估使用 ESLint 文件级配置与 `no-restricted-imports` 限制 `components/ui/`、`components/shared/`、全局 `hooks/`、`lib/` 和 `integrations/` 对 `features/` 的导入。
- **跨 Feature 深层导入**：评估限制 `features/<other-feature>/**` 内部路径，只允许通过目标 Feature 公开入口访问。必须确保规则可以识别当前 Feature 自身的内部相对导入，不得一刀切禁掉模块内部正常引用。
- **路由入口约束**：评估限制 `routes/` 直接导入 Feature 内部文件，只允许导入 Feature 公开接口。

### 12.2 工具选型规则

1. 先检查现有 ESLint 配置是否已加载相关插件及规则。
2. 优先尝试 ESLint 原生规则和项目已安装插件。
3. 若无法准确区分“同一 Feature 内部导入”和“跨 Feature 内部导入”，再比较专用边界插件或依赖图工具。
4. 新增工具前必须说明检测能力、误报风险、配置维护成本和 CI 运行成本，并单独确认后安装。
5. 不得为了自动化覆盖率而引入难以维护的大量自定义规则。

### 12.3 验证样例

每项自动化规则至少提供：

- 一个应通过的合法导入样例。
- 一个应失败的违规导入样例。
- 若规则存在例外，提供一个经批准的例外样例。

规则必须同时验证正向和反向行为，防止“规则始终通过”却没有真正约束力。

### 12.4 自动化边界与人工审查

工具可以检测导入路径、循环依赖和部分分层违规，但不能可靠判断一个组件是否真正具有业务语义、一个 Feature 是否划分合理、一个共享抽象是否过早。以下内容仍必须人工审查：

- Feature 的业务边界是否清晰。
- 共享层是否混入业务能力。
- 模块公开接口是否过度导出。
- 跨 Feature 协作是否造成隐式耦合。
- 是否为了通过规则而把业务代码移动到不合理的全局目录。

因此，自动化规则不能替代本规范的代码评审清单。

### 12.5 当前仓库评估（Stage 2 历史快照）

> 以下是 Stage 2 制定规范时的评估记录，不代表 Stage 5.5.3 之后的当前配置。当前实现见 12.6。

Stage 2 只做评估与方案记录，不修改 `eslint.config.js`，也不新增依赖。基于当前仓库的盘点结果：

- 已安装 `eslint@9.39.5` 与 `@tanstack/eslint-config@0.5.0`；配置已将 `eslint-plugin-import-x@4.19.0` 注册为 `import` 命名空间。
- `import/no-cycle` 规则存在但当前关闭；启用前需用类型导入、动态导入和生成文件样例验证误报。
- ESLint 核心 `no-restricted-imports` 可用，可配合 `files` 限定基础层目录，执行“基础层不得导入 Feature”。
- `import/no-restricted-paths` 规则由已安装的 `eslint-plugin-import-x` 提供，可用于按目录区域限制跨 Feature 深层导入，但需要为每个 Feature 配置区域，维护成本需单独评估。
- 当前未安装 `eslint-plugin-boundaries` 等专用边界插件；Stage 2 不引入新依赖。
- 当前仓库尚无 `features/`、`components/`、`integrations/` 目录，规则只能在首批业务模块创建后附带正向与反向样例落地。

评估结论：

- **可在后续独立任务启用**：`import/no-cycle`、基础层 `no-restricted-imports`、`routes/` 禁止深层导入 Feature 内部文件。
- **需要单独评审**：跨 Feature 深层导入的自动识别。核心规则无法区分“当前 Feature 内部相对导入”和“其他 Feature 深层导入”，需 `import/no-restricted-paths` 的逐模块区域配置或专用插件。
- **保持人工审查**：业务边界划分、共享抽象是否过早、公开接口是否过度导出。

实际启用规则时必须同时提交允许样例、违规样例和例外样例，并单独获得确认；Stage 2 只记录方案。

### 12.6 当前实现（Stage 5.5.3）

已启用：

- `import/no-restricted-paths`，按解析后的目标路径检查：
  - Route -> Feature 内部文件（只允许 `features/*/index.ts`、`features/account/*/index.ts`、`features/admin/*/index.ts`，以及 `features/*/pages/index.ts`、`features/*/*/pages/index.ts` 页面入口）。
  - Feature A -> Feature B 内部文件（允许自身目录和其他 Feature 的 `features/*/index.ts`、`features/account/*/index.ts`、`features/admin/*/index.ts`；`pages/index.ts` 仅允许 Route 导入）。
  - 基础层 / Integrations -> Feature 的反向依赖。
  - Feature -> app / routes。
  - Feature -> `integrations/theme`；Feature -> i18n 仅允许 `use-locale`。
  - `components/shared -> integrations`。
- `import/no-cycle` 继续检查循环依赖。
- 规则集中在 `eslint.architecture.js`，由 `eslint.config.js` 加载；Feature zone 从 `src/features/*` 动态生成。
- `pnpm lint` / `pnpm check` 是架构门禁，没有单独的 `check:architecture` 命令。
- `src/test/architecture.test.ts` 和 `tests/architecture/fixtures/` 提供正向/反向样例；包含 Route 导入顶层/嵌套 Feature `pages/index.ts` 的正向样例，以及 Feature 导入其他 Feature 顶层/嵌套页面入口、Route 深层导入页面内部文件的反向样例。

仍依赖人工审查：

- `integrations -> app`、`app/providers -> routes`、`components/ui -> integrations` 等待决策边。
- API / Query / Auth 的 integration 内部子路径（尚未定义正式公开接口）。
- 非字面量动态导入。
- Feature 业务边界是否清晰、共享抽象是否过早、公开接口是否过度导出。

详细规则和覆盖缺口见 [Stage 5.5.2 设计报告](../reports/stage-5.5-architecture-guard-design.md) 与 [Stage 5.5.3 实施记录](../reports/stage-5.5.3-architecture-guard-implementation.md)。
