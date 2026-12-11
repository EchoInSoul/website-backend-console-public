# Stage 5.5 质量体系收尾与长期维护审查报告

> 阶段：Stage 5.5 — 质量体系收尾与长期维护审查
>
> 日期：2026-12-12
>
> 审查方式：只读审查
>
> 审查范围：当前仓库实际代码、配置、规范文档与本地命令
>
> 后续：P1-01 Architecture Guard 已在 Stage 5.5.3 实施；本报告保留为 Stage 5.5.1 审查快照。
>
> 工作区：审查前 `git status` 干净；审查后仅新增本报告，未修改源码、配置、依赖或已有文档

## 1. 总体结论

当前质量体系已经具备可日常运行的本地基础：

- Prettier、ESLint、TypeScript、Vitest、API 生成检查均有独立命令。
- `pnpm check` 覆盖格式、Lint、类型、测试和 API 生成一致性。
- `pnpm check:full` 在 `check` 之后执行生产构建。
- ESLint 已启用循环依赖、导入排序、React Hooks、`no-explicit-any`、`ban-ts-comment` 和类型感知 Promise 规则。
- 现有基础设施测试覆盖了 API 错误归一化、Axios 配置、mutator 取值和 AbortSignal 透传。
- 本次实际执行 `pnpm check`：exit 0，5 个测试文件 / 17 个测试通过，API 生成检查一致（146 文件）。

但**当前还不能认为长期维护能力已经完整建立**，核心原因是：

> **实际仓库中没有已落地的 Architecture Guard。**

当前只能自动检查循环依赖和导入排序。跨 Feature 深层导入、Feature 反向依赖、Shared/Integrations 反向依赖仍主要依赖人工审查。新增 Feature 时，现有 `pnpm check` 不会因为这类架构违规而失败。

因此结论是：

- **质量工具链可用**。
- **架构约束尚未真正自动化**。
- **不建议现在正式结束 Stage 5**；建议先处理 P1-01 和 P2-01，再决定是否收尾。

## 2. Stage 5.0～Stage 5.4 实际落地情况

| 阶段                 | 当前仓库证据                                                                                           | 结论       |
| -------------------- | ------------------------------------------------------------------------------------------------------ | ---------- |
| Stage 5.0 现状审查   | `docs/reports/stage-5-current-state-audit.md` 存在；计划中记录已通过用户验收                           | 已落地     |
| Stage 5.1 规范定稿   | `docs/standards/` 下的规范文档与 Stage 5 计划存在；提交历史包含规范定稿                                | 已落地     |
| Stage 5.2 工具链配置 | `eslint.config.js`、`package.json`、`pnpm-lock.yaml` 与 `stage-5.2-toolchain-configuration.md` 存在    | 已落地     |
| Stage 5.3 代码整改   | `stage-5.3-code-remediation.md`、API 测试、Lint 清零和 `lint --max-warnings 0` 存在                    | 已落地     |
| Stage 5.4 本地验收   | `stage-5-local-quality-acceptance.md` 存在；本次重新执行 `pnpm check` 通过                             | 已落地     |
| Architecture Guard   | `eslint.config.js` 没有边界规则；`package.json` 没有 `check:architecture`；仓库中没有 Guard 实现或测试 | **未落地** |

### 2.1 与 Stage 5.5 前提的差异

Stage 5.5 背景中写明“Stage 5.3 现有代码整改与架构约束建设已完成”，并要求“不要重复实施已经完成的 Architecture Guard”。

但按当前仓库实际状态：

- `eslint.config.js:37-55` 只有 `import/no-cycle` 和 `import/order`，没有 `import/no-restricted-paths` 或 `no-restricted-imports`。
- `package.json:12-27` 没有 `check:architecture`。
- 仓库中的 Stage 5.3 和 Stage 5.4 报告本身也写明：架构边界由 `import/no-cycle` 和人工审查覆盖，未建立 `check:architecture`。
- 当前仓库没有 Guard 的测试文件或违规样例。

因此，本报告以“Architecture Guard 尚未落地”为审查事实，不把 Stage 5.5 背景中的该描述视为当前状态。若 Guard 存在于其他分支或工作区，应以对应分支的实际文件为准；当前 `master` 工作区没有这些实现。

## 3. 当前工程质量检查体系

### 3.1 命令与职责

| 命令                      | 职责                                 | 评估                         |
| ------------------------- | ------------------------------------ | ---------------------------- |
| `pnpm format:check`       | Prettier 格式检查                    | 职责清晰，只读               |
| `pnpm lint`               | ESLint 检查，`--max-warnings 0`      | 职责清晰，warning 会阻断     |
| `pnpm typecheck`          | `tsc --noEmit`                       | 职责清晰                     |
| `pnpm test`               | Vitest 一次性运行                    | 非 watch，退出码正确         |
| `pnpm api:check`          | Orval 生成代码一致性检查             | 使用临时目录，不修改工作区   |
| `pnpm check`              | 格式、Lint、类型、测试、API 生成检查 | 覆盖快速质量门禁             |
| `pnpm check:full`         | `pnpm check` + `pnpm build`          | 正确包含生产构建             |
| `pnpm check:architecture` | 不存在                               | **架构检查没有进入任何命令** |

### 3.2 实际执行结果

本次执行：

```text
pnpm check
EXIT=0
```

结果：

- Prettier 通过。
- ESLint 通过，0 errors / 0 warnings。
- TypeScript 通过。
- Vitest 通过：5 个测试文件 / 17 个测试。
- API 生成检查通过：146 文件一致。
- 审查前后 `git status --short` 均为空（报告生成前）。

`pnpm check:full` 的脚本定义为 `pnpm check && pnpm build`，脚本结构正确。本次没有重跑 `pnpm build`，以避免审查过程写入 `dist/`；Stage 5.4 报告已记录该命令实际通过。若需要把“本次审查”也作为构建证据，应在获得允许后单独运行并记录退出码。

### 3.3 重复与遗漏

- 没有发现质量检查命令之间的职责重复：格式、Lint、类型、测试、生成代码检查各自独立。
- `check:full` 只调用 `check` 后追加构建，没有重复实现检查项。
- `start` / `preview` 是运行命令，不参与质量门禁，不构成重复检查。
- **主要遗漏**：`check` 不包含 `check:architecture`；该命令本身也不存在。

## 4. Architecture Guard 长期维护能力评估

### 4.1 实际生效规则

通过 `eslint --print-config` 查看实际生效规则：

| 规则                         | 实际状态                                          |
| ---------------------------- | ------------------------------------------------- |
| `import/no-cycle`            | `error`                                           |
| `import/order`               | `warn`（但 `--max-warnings 0` 会使 warning 阻断） |
| `import/no-restricted-paths` | 未配置                                            |
| `no-restricted-imports`      | 未配置                                            |

### 4.2 边界能力评估

| 检查内容                       | 当前情况                                    | 评估                 |
| ------------------------------ | ------------------------------------------- | -------------------- |
| 循环依赖                       | `import/no-cycle`                           | 自动覆盖             |
| 导入排序                       | `import/order`                              | 自动覆盖             |
| Feature 公开入口               | 文档定义；`src/features/auth/index.ts` 存在 | 人工遵守，无自动检查 |
| 跨 Feature 深层导入            | 无规则                                      | **未覆盖**           |
| Feature 反向依赖 routes/app    | 无规则                                      | **未覆盖**           |
| Integrations 依赖 Feature      | 无规则                                      | **未覆盖**           |
| Shared/UI 依赖业务             | 无规则                                      | **未覆盖**           |
| 相对路径和 `#/` 别名           | `import/no-cycle` 能解析，但只检查环路      | 边界方向未覆盖       |
| 类型导入 / 导出转发 / 动态导入 | 无边界规则                                  | **未覆盖**           |
| 新增 Feature 自动受约束        | 只有循环依赖约束                            | **不足**             |

当前代码本身没有发现跨 Feature 深层导入：`src/routes` 只通过 `#/features/auth` 使用公开入口，`src/features/auth` 没有导入其他 Feature，`src/integrations` 也没有导入 Feature。这只是当前状态的“人工复核结果”，不是 Guard 提供的持续保证。

### 4.3 Guard 测试与例外

- 没有 Architecture Guard 的独立测试。
- 没有正向/反向违规样例。
- 没有架构规则的集中例外清单。
- 没有针对类型导入、重导出、动态导入的边界验证。
- 生成代码和路由树被 ESLint 忽略；测试文件没有被排除在架构规则之外，因为目前根本没有架构规则。

这违反了 `docs/standards/module-boundaries.md:12.3` 对规则正向/反向样例的要求，也使未来修改 ESLint 配置时无法证明规则仍在工作。

## 5. 规范文档与实际代码一致性

### 5.1 一致的部分

- `README.md` 的命令表与 `package.json` 当前 scripts 一致，包括 `start` / `preview`。
- `docs/standards/README.md:106-118` 明确写明 Feature 边界目前是 `import/no-cycle` + 人工审查，与实际配置一致。
- `docs/standards/README.md:184` 明确写明未建立 `check:architecture`。
- `docs/reports/stage-5-local-quality-acceptance.md:104` 和 `:134` 明确记录架构边界主要依靠人工检查。
- 目录结构文档与当前 `src/app`、`src/features/auth`、`src/components/ui`、`src/integrations`、`src/routes` 基本一致。
- API、错误处理和测试文档中的当前实现描述与现有测试文件基本一致。

### 5.2 已确认的文档问题

1. **Stage 5 计划 Definition of Done 未更新**
   - `docs/plans/stage-5-code-standards-and-local-quality.md:103-114` 的 DoD 全部仍是 `[ ]`，但同一文档的阶段表已把 5.0～5.4 标为完成。
   - `9.2`（`:492-496`）和 `13.3`（`:630-633`）的验收项也仍未勾选。
   - 影响：读者会得到“阶段已完成”和“验收项未完成”两个相反信号，后续审计无法判断哪些是正式接受、哪些是遗留。

2. **Stage 2 边界评估段落已过时**
   - `docs/standards/module-boundaries.md:214` 写“`import/no-cycle` 规则存在但当前关闭”，实际已启用。
   - `docs/standards/module-boundaries.md:218` 写“当前仓库尚无 `features/`、`components/`、`integrations/` 目录”，实际这些目录已存在。
   - 该段落标题是 `12.5 当前仓库评估（Stage 2）`，可作为历史快照理解；但“当前”措辞会误导读者，应标注为历史或更新当前状态。

3. **包名与项目名称不一致**
   - `package.json:2` 为 `"name": "console-backend"`，README 和仓库定位是 Console 前端应用。
   - 影响主要是包元数据、日志和工具识别；不影响当前构建。

## 6. 测试体系完整性评估

### 6.1 当前测试清单

| 文件                                            | 测试数 | 覆盖内容                                        |
| ----------------------------------------------- | -----: | ----------------------------------------------- |
| `src/lib/utils.test.ts`                         |      2 | `cn` 类名合并                                   |
| `src/integrations/i18n/locales/locales.test.ts` |      3 | locale 资源、key 对齐、插值占位符               |
| `src/integrations/api/api-error.test.ts`        |      5 | 标准/非标准错误体、普通 Error、网络错误、未知值 |
| `src/integrations/api/axios-instance.test.ts`   |      5 | `resolveBaseUrl` 四条路径、传输默认值、Accept   |
| `src/integrations/api/orval-mutator.test.ts`    |      2 | AbortSignal 透传、返回 `response.data`          |

合计：5 个文件 / 17 个测试，全部通过。

### 6.2 覆盖评估

- API 错误归一化、Axios 基础配置、mutator 行为已有针对性测试，且使用 adapter/纯函数，不依赖真实后端。
- 没有发现测试重复或明显绑定内部实现的问题。
- 没有 Architecture Guard 测试，因为 Guard 尚未存在。
- 没有组件测试：`AuthPage`、登录/注册表单、语言/主题切换均未覆盖；`docs/standards/testing.md:16` 也明确写着“组件行为测试尚未补充”。
- 没有 Feature Query Key / Mutation / 缓存失效测试，因为当前还没有真实 Feature 数据逻辑。
- MSW、覆盖率和 E2E 都是有意未引入；当前不应为了数字强行加入。

测试体系足以支撑当前基础设施，但**不足以覆盖架构约束和认证 UI 行为**。

## 7. 剩余问题清单

### P1-01：Architecture Guard 没有落地

| 字段     | 内容                                                                                                                                                                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 优先级   | P1                                                                                                                                                                                                                                                    |
| 涉及文件 | `eslint.config.js`、`package.json`、`docs/standards/README.md`、`docs/reports/stage-5-local-quality-acceptance.md`                                                                                                                                    |
| 问题描述 | 没有 Feature/层次边界规则，跨 Feature 深层导入和反向依赖不会被自动阻断；也没有 `check:architecture`                                                                                                                                                   |
| 实际证据 | 实际 ESLint 配置只有 `import/no-cycle`、`import/order`；`import/no-restricted-paths` 和 `no-restricted-imports` 均未配置；`pnpm run check:architecture` 返回 `ERR_PNPM_NO_SCRIPT`（exit 1）；仓库文档也记录“未建立 `check:architecture`”              |
| 影响范围 | 新增第二个 Feature 后，可能绕过公开入口或反向依赖基础层，而 `pnpm check` 仍然通过；架构约束无法长期维持                                                                                                                                               |
| 建议方案 | 使用已安装的 `eslint-plugin-import-x`：`import/no-restricted-paths` 做解析后的层/Feature zones，`no-restricted-imports` 禁止 `#/features/*/**` 深层 specifier；先加入主 ESLint 配置，让 `pnpm lint` / `pnpm check` 自动阻断，不急于新增重复的独立命令 |
| 修改风险 | zones 可能误报同 Feature 内部导入、相对路径或测试导入；需要正向/反向样例和测试文件策略，不能改动 Stage 2 已批准的边界                                                                                                                                 |
| 验证方式 | 临时违规样例（跨 Feature 别名、跨 Feature 相对路径、Integrations→Feature）必须报错；合法 routes→Feature 公开入口必须通过；删除临时文件后 `pnpm lint` 和 `pnpm check` 仍通过                                                                           |

### P2-01：Architecture Guard 没有独立测试

| 字段     | 内容                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 优先级   | P2                                                                                                                                                 |
| 涉及文件 | 当前无 Guard 文件；未来 `eslint.config.js` 或独立 Guard 配置、测试/fixture 目录                                                                    |
| 问题描述 | 没有正向/反向违规样例，也没有验证规则是否真的会失败的测试                                                                                          |
| 实际证据 | 当前 5 个测试文件全部是工具/API/i18n 测试，没有 architecture 测试；`docs/standards/module-boundaries.md:12.3` 要求每项规则提供允许、违规和例外样例 |
| 影响范围 | 规则可能因配置改动、插件升级或路径解析变化而静默失效                                                                                               |
| 建议方案 | 在 Guard 落地时增加 fixture 测试：合法导入通过、跨 Feature 深层导入失败、基础层反向依赖失败；通过 ESLint API 或独立脚本断言错误消息                |
| 修改风险 | fixture 文件不能被正常 `eslint .` / `tsc` 误扫；测试运行成本需控制                                                                                 |
| 验证方式 | 故意破坏 Guard 配置时测试失败；恢复后测试通过                                                                                                      |

### P2-02：Stage 5 计划完成状态与 DoD 矛盾

| 字段     | 内容                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------- |
| 优先级   | P2                                                                                                    |
| 涉及文件 | `docs/plans/stage-5-code-standards-and-local-quality.md`                                              |
| 问题描述 | 阶段表标记 5.0～5.4 完成，但 Definition of Done、9.2 和 13.3 的检查项仍为未勾选                       |
| 实际证据 | `:103-114` 全部 `[ ]`；`:492-496`、`:630-633` 仍为 `[ ]`；阶段表 `:1001-1007` 为 `[x]`                |
| 影响范围 | 后续维护者无法判断阶段是否真正满足完成定义；容易把未完成项误当作已完成                                |
| 建议方案 | 在本轮决策后统一更新：已完成项勾选并补充证据；未完成项明确标记为遗留或延期，特别是 Architecture Guard |
| 修改风险 | 文档修改风险低；不得为“好看”而勾选未实际完成的项                                                      |
| 验证方式 | 对照实际命令、报告和配置逐项核对                                                                      |

### P2-03：Stage 2 边界文档包含过时当前状态

| 字段     | 内容                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------- |
| 优先级   | P2                                                                                                                  |
| 涉及文件 | `docs/standards/module-boundaries.md`                                                                               |
| 问题描述 | `:214` 说 `import/no-cycle` 当前关闭，`:218` 说仓库没有 `features/`、`components/`、`integrations/`，与当前仓库不符 |
| 实际证据 | `eslint.config.js:38` 已启用 `import/no-cycle`；`src/features`、`src/components`、`src/integrations` 均存在         |
| 影响范围 | 规范读者可能误判当前自动检查范围，影响后续 Guard 决策                                                               |
| 建议方案 | 将该节明确标为 Stage 2 历史快照，或在当前状态段落更新规则和目录状态；不要改动 Stage 2 架构决策                      |
| 修改风险 | 纯文档修改，风险低                                                                                                  |
| 验证方式 | 文档描述与 `eslint.config.js`、`find src` 输出一致                                                                  |

### P2-04：认证 UI 没有组件测试

| 字段     | 内容                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| 优先级   | P2                                                                                                                |
| 涉及文件 | `src/features/auth/components/**`、`src/app/layouts/**`、`docs/standards/testing.md`                              |
| 问题描述 | 登录/注册页面、表单校验、占位提交和切换控件没有组件测试                                                           |
| 实际证据 | 5 个测试文件均为工具/API/i18n；`testing.md:16` 明确写“组件行为测试尚未补充”；没有 `.test.tsx`                     |
| 影响范围 | 接入真实 auth API 后，表单错误、提交状态和可访问性行为可能回归而无人发现                                          |
| 建议方案 | 在 auth API 接入时补充 focused RTL 测试：校验失败、提交中、占位/错误提示、语言/主题切换；不在当前阶段强行增加 E2E |
| 修改风险 | 组件测试可能绑定内部实现；应断言用户可观察行为                                                                    |
| 验证方式 | 测试在 jsdom 下稳定通过，不依赖真实后端                                                                           |

### P3-01：包名与前端项目定位不一致

| 字段     | 内容                                                                              |
| -------- | --------------------------------------------------------------------------------- |
| 优先级   | P3                                                                                |
| 涉及文件 | `package.json`                                                                    |
| 问题描述 | 包名为 `console-backend`，仓库和 README 是 Console 前端应用                       |
| 实际证据 | `package.json:2` 为 `"name": "console-backend"`；README 标题为 `Console` 前端应用 |
| 影响范围 | 包管理、日志、工具识别和后续 workspace 命名可能产生混淆                           |
| 建议方案 | 在合适时机改为 `console` 或项目正式包名，并验证 `pnpm install` / build            |
| 修改风险 | 低；lockfile 和本地脚本可能引用名称，需检查                                       |
| 验证方式 | `pnpm install --lockfile-only` 或实际安装后检查，`pnpm check` 通过                |

## 8. 后续维护计划

### 8.1 必须修复

1. **P1-01 Architecture Guard**：在第一版多 Feature 开发前落地。
2. **P2-01 Guard 测试/fixture**：与 Guard 同一批次完成，否则不能证明规则有效。
3. **P2-02 计划状态**：Guard 决策后更新 DoD 和验收项，明确“已完成 / 遗留 / 延期”。

### 8.2 值得尽快优化

1. **P2-03 文档历史标注**：避免当前状态与 Stage 2 快照混淆。
2. **P2-04 Auth UI 测试**：随 auth API 接入一起做，不单独为了数字补测试。

### 8.3 可随业务开发逐步完善

- Feature Query Key、Mutation、缓存失效测试。
- 首次 HTTP 边界测试出现时评估 MSW。
- UI 复杂度上升后评估 `jsx-a11y`。
- 测试量和风险足够后再评估覆盖率门槛。
- 路由 loader 上线前补 pending UI 设计。

### 8.4 暂时不值得引入

- `eslint-plugin-boundaries`、dependency-cruiser 等新框架：现有 `import-x` 足够，先验证规则表达力。
- 复杂自定义 AST 架构扫描器：在 ESLint 规则无法表达具体不变量之前不引入。
- 更多重复职责的 ESLint 规则。
- E2E、覆盖率强制门槛、GitHub Actions、远程 CI。
- 为了形式完整而继续拆分的工程文档。

### 8.5 关于 `check:architecture`

建议不要把 `check:architecture` 做成重复执行 `pnpm lint` 的空壳。

- 如果 Guard 规则放进主 ESLint 配置，`pnpm lint` / `pnpm check` 已经是架构门禁。
- 只有出现 ESLint 不适合表达的不变量（例如“公开入口必须存在且非空”、Feature 目录命名约束）时，再增加独立 `scripts/check-architecture.mjs`，并把它接入 `check`。
- 不建议当前同时维护两套规则来源。

## 9. 是否建议正式结束 Stage 5

**当前不建议正式结束 Stage 5。**

理由：

- 本地质量命令和现有测试是可用的。
- 但 Architecture Guard 是 Stage 5 目标中“可长期维护”的关键部分，目前实际未落地。
- `pnpm check` 对跨 Feature 深层导入和反向依赖没有阻断能力，新增 Feature 后风险会快速上升。
- 计划文档的完成状态仍有矛盾，不能作为可靠的收尾依据。

建议的结束条件：

1. P1-01 落地并通过正向/反向验证。
2. P2-01 的 Guard fixture 测试存在且能证明规则会失败。
3. P2-02 的计划状态与实际一致，Architecture Guard 不再以“已完成”含糊表述。
4. 重新执行 `pnpm check` 和一次生产构建，记录实际退出码。

完成以上条件后，可以建议正式结束 Stage 5。若业务决定暂不接受 Guard，必须以明确的风险例外记录“架构边界仍为人工审查”，不能把当前状态描述为已自动化。

## 10. 本次审查限制遵守情况

- 未修改源码。
- 未修改 ESLint、TypeScript、Prettier 或其他工具配置。
- 未修改依赖或 lockfile。
- 未自动修复 warning、未自动格式化代码、未重构模块。
- 未修改 API、Auth、CSRF、Query 缓存或路由行为。
- 未新增 CI/CD、GitHub Actions 或远程检查。
- 仅执行了只读检查命令；`pnpm check` 前后 `git status` 均无源码/配置变化。
- 本报告是本次唯一新增文件。
