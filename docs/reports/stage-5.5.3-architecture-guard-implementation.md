# Stage 5.5.3 Architecture Guard 实施记录

> 阶段：Stage 5.5.3 — Architecture Guard 实施
>
> 日期：2026-12-12
>
> 设计依据：[Stage 5.5.2 Architecture Guard 规则设计](./stage-5.5-architecture-guard-design.md)
>
> 状态：已实施并通过本地门禁；已纳入架构守卫提交

## 1. 实施范围

本次实施只增加架构检查配置与测试，不改变业务行为：

- 新增 `eslint.architecture.js`：集中生成 Architecture Guard zones。
- 修改 `eslint.config.js`：
  - 从 `src/features/*` 动态读取 Feature 名称。
  - 将 `import/no-restricted-paths` 接入 `src/**/*.{ts,tsx}`。
  - 对 `src/**/*.test.{ts,tsx}` 只关闭 Architecture Guard 规则，其他 ESLint 规则继续执行。
  - 将 `tests/architecture` 加入 ESLint ignores，避免 fixture 被正常项目 lint 扫描。
- 新增 `src/test/architecture.test.ts`：通过 ESLint CLI 运行正向和反向 fixture。
- 新增 `tests/architecture/`：独立 ESLint 配置、fixture tsconfig 和真实目标文件。
- 在 `.gitignore` 中保留 `tests/*` 的忽略规则，只对 `tests/architecture/**` 做例外，使测试 fixture 可纳入版本控制。

没有新增依赖、脚本或 `check:architecture` 命令。Architecture Guard 由 `pnpm lint` / `pnpm check` 自动执行。

## 2. 实现的 Zone

`eslint.architecture.js` 生成以下规则：

- `routes` 只能导入 Feature 根 `index.ts`，禁止 Feature 内部路径。
- 每个 Feature 只能导入其他 Feature 的根 `index.ts`，允许自身目录。
- `integrations` 不得导入 Feature 或 routes。
- `components/ui`、`components/shared` 不得导入 Feature。
- `components/shared` 不得导入 integrations。
- `lib`、`hooks` 不得导入 Feature。
- `app` 不得导入 Feature；Feature 不得导入 `app` 或 `routes`。
- Feature 不得导入 `integrations/theme`。
- Feature 只能导入 `integrations/i18n/use-locale`，不能导入 i18n 其他内部文件。

Feature zones 从目录动态生成；新增 Feature 时会自动获得跨 Feature 边界规则。

## 3. 测试夹具

`tests/architecture/fixtures/` 包含真实的 `src` 目录结构和目标文件，使用独立 `tsconfig.json` 解析 `#/` 别名。

正向用例覆盖：

- Route -> Feature 公开入口。
- Feature 内部相对路径和自身别名。
- Feature -> components/ui、lib、integrations/api、i18n/use-locale。
- app/layouts -> i18n/theme。
- app/providers -> integrations/query。
- components/ui -> lib。
- 跨 Feature 公开入口。

反向用例覆盖：

- Route -> Feature 内部文件。
- Feature A -> Feature B 深层别名。
- Feature A -> Feature B 深层相对路径。
- `export * from` / `export { ... } from` 深层转发。
- `import type` 深层导入。
- 字面量动态 `import()` 深层导入。
- Feature -> i18n 内部文件、Feature -> theme。
- Feature -> app/routes。
- components/ui / components/shared / lib / hooks -> Feature。
- components/shared -> integrations。
- integrations -> Feature / routes。
- app -> Feature。

测试断言 `import/no-restricted-paths` 的实际错误，不只检查 ESLint 进程退出码。fixture 目标文件真实存在，避免 resolver 失败导致规则静默跳过。

## 4. 验证结果

```text
pnpm check
EXIT=0
```

- Prettier 通过。
- ESLint 通过，0 errors / 0 warnings。
- TypeScript 通过。
- Vitest：6 个测试文件 / 19 个测试通过。
- API 生成检查：146 文件一致。

```text
pnpm check:full
EXIT=0
```

生产构建成功。

## 5. 当前覆盖与未覆盖

已自动覆盖：

- 跨 Feature 深层导入。
- Feature 公开入口深层绕过。
- 基础层 / Integrations 反向依赖已确认部分。
- Feature -> app/routes。
- Feature -> theme。
- Feature -> i18n 非 `use-locale` 内部文件。
- components/shared -> integrations。

仍需人工审查：

- `integrations -> app`。
- `app/providers -> routes`。
- `components/ui -> integrations`。
- `components/shared -> hooks`。
- `hooks -> integrations/components/lib`。
- `lib -> components/integrations/routes/app`。
- `integrations -> components`。
- 其他 App 模块 -> integrations。
- API / Query / Auth 的 integration 内部子路径（尚未定义正式公开接口）。
- 非字面量动态导入。
- 测试代码的架构边界（第一版只关闭架构规则，其他 Lint 仍执行）。

这些未覆盖项不是隐藏缺陷，已在代码/设计报告中列为手工审查范围；不能声称所有依赖方向已经自动化。

## 6. 后续建议

- 保持 Architecture Guard 在 `pnpm lint` / `pnpm check` 内，不新增重复命令。
- 新增 Feature 时确认动态 zone 已生成，并补充对应的正向/反向 fixture。
- 随真实消费者出现，逐步确定 API / Query / Auth 的公开路径；不要靠深层导入形成隐式合同。
- 如果未来需要非字面量动态导入检查，再单独评估 AST 脚本或语法规则；不要塞进当前路径规则。
