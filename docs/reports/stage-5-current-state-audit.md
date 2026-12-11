# Stage 5.0 现状审查报告

> 阶段：Stage 5 — Code Standards & Local Quality Engineering
>
> 审查日期：2026-12-12
>
> 审查快照：`master` @ `2d1f3aa`
>
> 状态：Stage 5.0 已通过用户验收，允许进入 Stage 5.1
>
> 审查方式：只读。未修改项目文件、未安装或升级依赖、未执行格式化。
>
> 基线声明：本报告是 `2d1f3aa` 的历史快照。Stage 5.0 之后出现的并行改动已在 `8aaea2d` 提交（登录/注册 UI、i18n、主题、表单等），但尚未完成架构复核。Stage 5.2 开始前，必须先对当前工作区（HEAD 已包含 `8aaea2d`）重新执行只读基线检查，并依据实际代码确认规范适用范围；不得直接将本报告中的“没有 Feature / 组件 / Hooks”等结论视为当前状态。

## 1. 审查范围

- 工程配置：`package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`tsconfig.json`、`eslint.config.js`、`prettier.config.js`、`.prettierignore`、`.gitignore`、`vite.config.ts`、`vitest.config.ts`、`components.json`、`orval.config.ts`
- 源码：`src/routes/`、`src/router.tsx`、`src/integrations/api/`、`src/integrations/query/`、`src/lib/`、`src/test/`
- 生成物：`src/routeTree.gen.ts`、`src/integrations/api/generated/`
- 文档：`docs/` 下已有规范与计划
- 命令：本地可安全执行的只读基线检查

## 2. 工具与版本

| 工具                    | 版本                                                     |
| ----------------------- | -------------------------------------------------------- |
| Node.js                 | 26.13.0（engines：`^22.18.0` 或 `^24.0.0` 或 `^26.0.0`） |
| pnpm                    | 12.16.1                                                  |
| TypeScript              | 6.0.3                                                    |
| ESLint                  | 9.39.5                                                   |
| Prettier                | 3.10.2                                                   |
| Vite                    | 8.4.2                                                    |
| Vitest                  | 5.1.2                                                    |
| jsdom                   | 29.1.1                                                   |
| React                   | 19.3.1                                                   |
| TanStack Router / Start | 1.171.0 / 1.170.1                                        |
| TanStack Query          | 5.108.7                                                  |
| Axios                   | 1.22.0                                                   |
| Orval                   | 8.53.0                                                   |
| MSW                     | 3.0.10（已安装，未使用）                                 |

## 3. Scripts 现状

现有脚本：

- `dev` / `build` / `preview`
- `format` / `format:check`
- `lint` / `lint:fix`
- `typecheck`
- `test`（`vitest run`，非 watch）/ `test:watch`
- `api:generate` / `api:check`
- `check` = `format:check && lint && typecheck && test && api:check`

发现：

- `format` 不执行 ESLint，`lint:fix` 不执行 Prettier，职责正确分离。
- `test` 非 watch，退出码正确。
- `check` 不包含生产构建。
- 没有 `check:full`，也没有 `check:architecture`。
- README 对 `check` 的说明尚未包含 `api:check`。

## 4. TypeScript / ESLint / Prettier 现状

### TypeScript

已启用：

- `strict`
- `noUnusedLocals`
- `noUnusedParameters`
- `noFallthroughCasesInSwitch`
- `noUncheckedSideEffectImports`
- `moduleResolution: bundler`
- `#/` 路径别名

检查范围包含应用源码、Vite / Vitest / Orval 配置；`tsc --showConfig` 显示 162 个文件（含 146 个生成文件）。

未启用、需要评估：

- `noUncheckedIndexedAccess`
- `exactOptionalPropertyTypes`

`skipLibCheck: true` 只跳过声明文件检查，不掩盖应用自身错误。

### ESLint

有效规则中较好的部分：

- `@typescript-eslint/consistent-type-imports`
- `@typescript-eslint/no-unnecessary-condition`
- `import/consistent-type-specifier-style`
- `import/no-duplicates`
- `import/first`
- `prefer-const`
- `no-var`

明显缺口：

- 没有任何 React / React Hooks 规则（`react-hooks/rules-of-hooks`、`exhaustive-deps` 均不存在）。
- 没有 `jsx-a11y`。
- 没有 `@typescript-eslint/no-explicit-any`。
- 没有 `no-floating-promises` / `no-misused-promises`。
- `import/order`、`sort-imports`、`import/no-cycle` 全部关闭。
- 当前只有 `@stylistic/spaced-comment` 一条风格规则。

生成物处理正确：

- `src/routeTree.gen.ts` 被 ESLint / Prettier 忽略，纳入 Git。
- `src/integrations/api/generated/` 被 ESLint / Prettier 忽略，纳入 Git，并由 `api:check` 校验。

现有 peer 提示：`@eslint/js@10.0.1` 要求 `eslint ^10`，当前为 `eslint 9.39.5`；该状态在初始提交中已存在，Lint 正常。

### Prettier

当前配置：

```js
semi: false
singleQuote: true
trailingComma: 'all'
```

`printWidth`、`tabWidth`、`endOfLine` 使用默认值，没有显式写入配置。

`.prettierignore` 已覆盖 `node_modules`、`dist`、`coverage`、`.output`、`.tanstack`、路由树、Orval 生成代码、`openapi` 与锁文件。

## 5. 测试工具链

已有：

- Vitest 5.1.2
- jsdom
- React Testing Library
- user-event
- jest-dom
- `src/test/setup.ts`
- `pnpm test` 非 watch 执行

现状：

- 审查时只有 `src/lib/utils.test.ts`，2 个测试。
- 没有 API 层测试（错误归一化、Axios 配置、mutator）。
- 没有 Query 或组件测试。
- MSW 已安装但没有 handlers 或测试接入。
- 没有覆盖率配置与覆盖率依赖。
- 没有 E2E，符合当前阶段。

## 6. 代码抽样

- 路由：只有 `__root.tsx` 与 `index.tsx`，无业务页面。
- 审查时 `features/`、`components/`、`hooks/` 不存在。
- `router.tsx` 注入 `queryClient`，保留 `defaultPreloadStaleTime: 0`。
- `__root.tsx` 用 `QueryProvider` 包裹路由内容。
- `axios-instance.ts`：统一实例、Base URL 校验、`withCredentials`、超时。
- `orval-mutator.ts`：透传请求配置，返回 `response.data`，不承担业务逻辑。
- `api-error.ts`：错误归一化逻辑合理，但没有测试。
- QueryClient 默认值为临时值，尚未与业务确认。
- 手写源码中未发现 `any`、`@ts-ignore`、`eslint-disable`、`console`、`debugger`。
- 唯一 `any` / `eslint-disable` 位于生成的 `routeTree.gen.ts`。

## 7. 架构边界

- `integrations/api`、`integrations/query` 与路由/应用层分离清楚。
- 生成代码只依赖 model 与 mutator，没有反向依赖页面。
- 路由层可以依赖 Query 集成，方向正确。
- 审查时没有 Feature，因此跨 Feature 深层导入、Feature 公开入口、循环依赖规则暂不适用。
- `import/no-cycle` 关闭，且没有架构检查脚本；当前 HEAD 已有 `src/features/auth`（`8aaea2d`），应在 Stage 5.2 架构复核后补齐自动化或人工检查方案。

## 8. 基线命令结果

| 命令                | 退出码 | 结果                                                      |
| ------------------- | -----: | --------------------------------------------------------- |
| `pnpm format:check` |      1 | 仅 Stage 5 计划文档未格式化（当时位于 `docs/standards/`） |
| `pnpm lint`         |      0 | 通过                                                      |
| `pnpm typecheck`    |      0 | 通过                                                      |
| `pnpm test`         |      0 | 1 个文件 / 2 个测试通过                                   |
| `pnpm api:check`    |      0 | 生成代码与契约一致（146 文件）                            |
| `pnpm build`        |      0 | 通过，生成 `dist/client/_shell.html`                      |
| `pnpm check`        |      1 | 因文档格式检查失败而失败                                  |

说明：

- `format:check` 失败仅来自 Stage 5 计划文档，不代表业务源码有质量问题。
- `pnpm build` 只写入 gitignored 的 `dist/`，未修改源码。
- `pnpm test -- --run` 不适用：现有 `test` 已经是 `vitest run`。
- 未执行 `prettier --write`、`lint:fix` 或其他会修改文件的命令。

## 9. 四类清单

### 已合格

- 脚本职责拆分正确。
- `typecheck` 独立存在，检查范围正确。
- `test` 非 watch，退出码正确。
- 生成代码与路由树被正确忽略和保护。
- 手写源码基础质量干净。
- 没有 CI / Husky / lint-staged 越界配置。

### 需要调整

- Prettier 检查因 Stage 5 计划文档未格式化而失败。
- `check` 不包含 `build`，缺少完整检查入口。
- ESLint 缺 React / React Hooks / 异步 / `any` 相关规则。
- 导入排序和循环依赖检查仍关闭。
- API 层缺少测试保护。
- README 的 `check` 说明需同步 `api:check`。
- `.gitignore` 尚未包含 `coverage`（当前未生成覆盖率，不阻塞）。

### 缺失

- `docs/standards/README.md` 及 Stage 5 规范文档。
- `docs/reports/` 目录与审查/验收报告。
- `check:architecture` 或等价人工架构检查方案。
- React Hooks ESLint 规则。
- API 错误归一化、Axios 配置测试。
- 覆盖率配置与策略。

### 暂不适用

- Feature 公开入口、跨 Feature 深层导入（没有 Feature）。
- 组件 / Hook / 可访问性规则（审查时没有业务组件与 Hook）。
- E2E 测试。
- 覆盖率数字门槛。

## 10. 新增依赖建议

| 依赖                               | 必要性 | 建议                                     |
| ---------------------------------- | ------ | ---------------------------------------- |
| `eslint-plugin-react-hooks`        | 高     | Stage 5.2 必加；当前完全没有 Hooks 规则  |
| `eslint-plugin-react` / `jsx-a11y` | 中     | 等首批 UI 组件出现后再评估               |
| 导入排序插件                       | 不需要 | 复用已安装的 `eslint-plugin-import-x`    |
| 循环依赖工具                       | 不需要 | 先尝试现有 `import/no-cycle`；不够再评估 |
| 覆盖率工具                         | 低     | 等测试量增加后再决定                     |

## 11. API 数据层保护清单

Stage 5.3 整改时不得改变：

- `src/integrations/api/axios-instance.ts`：baseURL、`withCredentials`、timeout、Accept
- `src/integrations/api/orval-mutator.ts`：请求透传、`response.data` 返回
- `src/integrations/api/api-error.ts`：错误码 / 状态 / 详情归一化
- `src/integrations/api/generated/**`：禁止手改
- `openapi/backend.openapi.json`：契约快照
- `orval.config.ts`、`scripts/check-api-generated.mjs`
- `src/integrations/query/query-client.ts`、`query-provider.tsx`
- `src/router.tsx` 的 `queryClient` Context
- `src/routes/__root.tsx` 的 `QueryProvider`
- `src/routeTree.gen.ts`

## 12. 建议的 5.1～5.4 顺序

1. **5.1**：审查报告、规范文档、规则映射表；只写文档。
2. **5.2**：React Hooks 官方推荐规则集、单一导入排序规则、循环依赖评估、类型感知规则评估、`check:full`、README 命令说明。
3. **5.3**：按 Batch A / C / D / E 渐进整改；优先补 API 层测试，不重做 API 数据层。
4. **5.4**：完整本地验收并生成验收报告。

## 13. 审查后工作区变化（未纳入本次审查）

Stage 5.0 汇报后、Stage 5.1 执行期间，工作区出现了并行改动。这些改动已在 2026-12-12 以 `8aaea2d feat: add login and register ui` 提交，但仍不属于 `2d1f3aa` 的审查结论。以下路径是 `8aaea2d` 时点的记录；后续 `b38bc65` 已将 i18n / theme / providers 迁移为 `integrations/i18n`、`integrations/theme`、`app/providers`，Stage 5.2 以当前工作区为准。

- `package.json` / `pnpm-lock.yaml`：新增 `react-hook-form`、`@hookform/resolvers`、`zod`、`i18next`、`react-i18next`、`@radix-ui/react-label`、`@radix-ui/react-slot` 等依赖。
- `components.json`：Shadcn `baseColor` 从 `zinc` 改为 `slate`。
- `src/styles.css`、`tsconfig.json`、`src/routeTree.gen.ts`、`src/routes/__root.tsx`、`src/routes/index.tsx` 等：已修改。
- 当时新增 `src/hooks/`、`src/providers/`、`src/lib/i18n.ts`、`src/lib/locales/`；这些路径已由 `b38bc65` 迁移。
- 新增 `src/app/`、`src/assets/`、`src/components/`、`src/features/`、`src/routes/_public/` 等 UI / 路由脚手架。
- `src/lib/locales/locales.test.ts`：新增本地化测试（后续已迁移到 `src/integrations/i18n/locales/`）。

需要特别确认：

- 当时 `src/providers/` 与 Stage 2 目标结构中的 `app/providers/` 不一致；该问题已由 `b38bc65` 迁移解决，Stage 5.2 复核最终归属。
- `src/features/`、`src/components/`、`src/app/` 已进入当前工作区，但未经过 Stage 5 审查；其目录归属需要进行一次新的架构基线确认。
- 这些改动来自另一条并行工作流；Stage 5.2 前必须按当前实际 HEAD 重新执行只读审查，并确认是否纳入新的质量基线。
- 本报告的命令结果仍是 `2d1f3aa` 快照的结果；后续改动需要重新执行基线检查。
- Stage 5.2 必须以执行时的实际 HEAD 和工作区为准，本报告不保证捕获所有后续并行变化。

## 14. Stage 5.0 验收

- [x] 未修改任何项目文件。
- [x] 所有结论有实际配置或代码依据。
- [x] 未将“未检查”写成“已合格”。
- [x] 对不能执行的命令说明了原因。
- [x] 报告足以支持后续规范和工具配置决策。
- [x] 用户已确认 Stage 5.0 通过，允许进入 Stage 5.1。
