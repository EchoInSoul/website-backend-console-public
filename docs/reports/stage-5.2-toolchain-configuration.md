# Stage 5.2 工具链配置记录

> 阶段：Stage 5 — Code Standards & Local Quality Engineering
>
> 日期：2026-12-12
>
> 基线：Stage 5.1 完成后提交 `a96041f` 及当前工作区
>
> 状态：工具链配置完成并提交；遗留事项已由 Stage 5.3 处理

## 1. 当前工作区重新审查（5.2.0）

- `src/features/auth/index.ts` 只导出 `LoginPage` / `RegisterPage`；公开路由只从 `#/features/auth` 导入，没有深层导入。
- 未发现跨 Feature 导入或循环依赖。
- `src/integrations/{api,i18n,theme,query}` 未导入 Feature、页面或组件。
- `src/app/providers/app-providers.tsx` 只组合 Theme、Locale、Query Provider；`src/app/layouts/auth-layout.tsx` 只依赖 `components/ui` 与 `assets`。
- `src/components/ui` 只依赖基础工具；`src/lib` 保持纯工具；`src/hooks` 已不存在。
- 发现一个待 5.3 处理的边界问题：
  - `src/components/shared/locale-toggle.tsx` 和 `theme-toggle.tsx` 依赖 `integrations/i18n`、`integrations/theme`。
  - Stage 2 依赖图只声明 `components/shared -> components/ui / lib`，未明确允许 `shared -> integrations`。
  - 本次先记录，不在 5.2 改代码。

## 2. 配置变更

### ESLint

- 启用 `eslint-plugin-react-hooks@7.1.1` 的官方 `configs.flat.recommended`：
  - 16 条规则，包括 `rules-of-hooks`、`exhaustive-deps`、组件纯度、Ref、状态更新等。
  - 未启用实验性的 `recommended-latest`。
- `import/order` 设为 `warn`，作为唯一导入排序规则；`sort-imports` 保持关闭。
- `import/no-cycle` 设为 `error`，并配置：
  - `@typescript-eslint/parser` 作为 import-x 的 TS 解析器；
  - `eslint-import-resolver-typescript` 解析 `#/` 与 `tsconfig` 路径。
- `@typescript-eslint/no-explicit-any` 设为 `error`。
- `@typescript-eslint/ban-ts-comment` 配置为禁止 `@ts-ignore`、`@ts-nocheck`；`@ts-expect-error` 允许但要求说明。
- 类型感知规则：
  - `projectService: true`，同时关闭与它冲突的 `project`；
  - `no-floating-promises`、`no-misused-promises` 设为 `warn`。
- 新增 devDependencies：
  - `eslint-plugin-react-hooks@^7.1.1`
  - `eslint-import-resolver-typescript@^4.4.6`

### Scripts / 文档

- 新增 `pnpm check:full`：执行 `pnpm check` 后再执行 `pnpm build`。
- `pnpm check` 保持快速检查，不包含 build。
- 根 README 命令表已更新。
- Prettier 配置未改；现有忽略范围仍覆盖生成代码、路由树、构建输出、锁文件与 OpenAPI 快照。
- 测试环境未改：Vitest + jsdom + Testing Library。
- MSW 已安装但当前没有 HTTP 测试，暂不接入；不为使用而使用。
- 未引入覆盖率门槛。

## 3. 验证

- `pnpm check`：通过（exit 0）
  - 格式、Lint、TypeScript 通过
  - 2 个测试文件 / 5 个测试通过
  - API 生成检查通过（146 文件）
- `pnpm check:full`：通过（exit 0），生产构建成功。
- 循环依赖规则验证：
  - 临时创建相对路径循环与 `#/` 别名循环各一组；
  - `import/no-cycle` 均正确报错；
  - 验证文件已删除，没有留在工作区。
- Lint 结果：
  - 0 errors
  - 14 条 `import/order` warning
  - 2 条 `no-misused-promises` warning（登录/注册表单的 async submit）
- Lint 耗时：约 4.36s（未启用类型感知时约 3.77s），增加约 0.6s，可接受。

## 4. 未解决事项（进入 Stage 5.3）

- 修复 14 条导入排序 warning 与 2 条 `no-misused-promises` warning。
- 决定 `components/shared` 是否允许依赖 `integrations`；若不允许，将两个 toggle 移到合适层级。
- 基础层与跨 Feature 深层导入的自动限制尚未配置；等 auth Feature 边界复核完成后再评估。
- MSW 是否用于后续 HTTP 边界测试留到具体测试需求出现时评估。
- 覆盖率门槛仍不设置。

## 5. 后续处理

- 14 条 `import/order` 和 2 条 `no-misused-promises` warning 已在 Stage 5.3 清零。
- `components/shared` 的主题/语言切换组件已迁移到 `app/layouts`，不再违反依赖方向。
- Pipeline、MSW 与覆盖率门槛仍按本记录的决定保留。
- 处理结果见 [Stage 5.3 代码整改记录](./stage-5.3-code-remediation.md)。
