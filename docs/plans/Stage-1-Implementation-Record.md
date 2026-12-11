# Stage 1 实施记录

> 对应计划：`docs/plans/Stage-1-Engineering-Foundation-Standardization-Implementation-Plan.md`
>
> 开始时间：2026-12-11
>
> 状态：已完成

---

## Task 0：建立当前工程基线

### 修改文件

- 无（仅执行检查与记录）。

### 基线信息

- Git 分支：`master`（初始提交 `00e28a3 chore: initialize console project` 已完成）。
- 工作区状态：仅 `docs/` 未跟踪（本计划文档）。
- Node.js：`v26.13.0`（仅本机开发环境，不作为最低版本依据）。
- pnpm：`12.16.1`。
- 直接依赖共 28 个（16 个 dependencies，11 个 devDependencies）。

### 依赖归属检查

| 依赖                              | 当前归属        | 其他使用者        | 结论                 |
| --------------------------------- | --------------- | ----------------- | -------------------- |
| `nitro`                           | dependencies    | 无，仅根项目      | Task 1 验证后移除    |
| `@faker-js/faker`                 | dependencies    | 无，`src/` 无引用 | 删除                 |
| `@tanstack/react-table`           | dependencies    | 无，`src/` 无引用 | 删除                 |
| `@tanstack/match-sorter-utils`    | dependencies    | 无，`src/` 无引用 | 删除                 |
| `@tanstack/react-devtools`        | dependencies    | 无                | 移至 devDependencies |
| `@tanstack/react-router-devtools` | dependencies    | 无                | 移至 devDependencies |
| `@tanstack/devtools-vite`         | devDependencies | 无                | 保持 devDependencies |

### 验证结果

- `git status --short`：仅 `?? docs/`。
- `git branch --show-current`：`master`。
- `node -v`：`v26.13.0`；`pnpm -v`：`12.16.1`。
- `pnpm list --depth 0`：28 个直接依赖，与 `package.json` 一致。
- `pnpm why`：上述待调整依赖均只被根项目直接引用，无间接使用者。
- 未修改任何文件。

### 未解决问题

- 无。

---

## Task 1：确立 TanStack Start SPA 模式

### 修改文件

- `vite.config.ts`：启用 `spa.enabled`；移除 `nitro/vite` 导入、`nitro()` 插件及 Sentry external 特殊配置；插件顺序调整为 `devtools()` → `tailwindcss()` → `tanstackStart()` → `viteReact()`。
- `src/router.tsx`：新增 `DefaultPendingComponent` 并配置 `defaultPendingComponent`，保证 SPA 初始加载期间有占位内容。
- `README.md`：移除 Nitro 部署章节（完整 README 重写见 Task 8）。

### 验证结果

- `pnpm build`：通过（client 141 modules / ssr 117 modules）。
- 产物：`dist/client/_shell.html` 已生成；`dist/client/` 无 `index.html`，确认 SPA 模式生效。
- `_shell.html` 包含 pending 占位内容（"Loading…"）。
- `@tanstack/devtools-vite` 日志确认生产构建从 `__root.tsx` 移除 devtools 代码；`dist/client` 搜索不到 `TanStackDevtools` / `react-devtools`。
- `pnpm lint`：通过。
- 开发服务器 `http://localhost:3002/` 返回 HTTP 200（已有 Vite 进程 PID 13512；重复启动被 Vite command lock 拦截，属预期保护）。

### 未解决问题

- 无。Nitro 依赖与 README 其余脚手架说明分别在 Task 2、Task 8 处理。

---

## Task 2：统一 package.json 和 pnpm 配置

### 修改文件

- `package.json`：
  - 删除 `pnpm.onlyBuiltDependencies` 旧配置。
  - 删除 `generate-routes` 脚本。
  - 新增 `"packageManager": "pnpm@12.16.1"`。
  - 新增 `"engines": { "node": "^22.13.0 || ^24.0.0 || ^26.0.0" }`。
  - 删除 `nitro`、`@faker-js/faker`、`@tanstack/react-table`、`@tanstack/match-sorter-utils`。
  - `@tanstack/react-devtools`、`@tanstack/react-router-devtools` 移至 `devDependencies`；`@tanstack/devtools-vite` 保持 `devDependencies`。
- `.npmrc`：删除（仅含 `ignore-workspace-root-check=true`，无注册表或认证配置）。
- `pnpm-lock.yaml`：同步更新。
- `pnpm-workspace.yaml`：保持不变，保留 `allowBuilds` 配置。

### Node.js engines 扫描

- 已安装包版本：300 个；声明 `engines.node` 的包：201 个。
- 关键约束：`^20.19.0 || ^22.13.0 || >=24`、`^20.19.0 || ^22.13.0 || ^23.5.0 || >=24.0.0` 等。
- Node 22.12.0：6 个包不满足；Node 22.13.0、24.x、26.x：全部满足。
- 结论：最低支持 Node 22.13.0；仅保留维护中的 LTS 主版本（22 / 24 / 26）。

### 验证结果

- `pnpm install`：通过（Already up to date）。
- `pnpm list --depth 0`：24 个直接依赖（11 个 dependencies，13 个 devDependencies）。
- `pnpm why` 检查：nitro、faker、react-table、match-sorter-utils 均无使用者。
- `pnpm install --frozen-lockfile`：通过。
- Lockfile 中无上述已删除依赖的解析记录。
- 已知 peer 警告：`@eslint/js@10.0.1` 要求 `eslint ^10`，当前安装 `eslint 9.39.5`。初始提交的 lockfile 中已存在该状态，`pnpm lint` 正常；按计划不做无关升级。

### 未解决问题

- Node.js 22.13.0 与 24.x 的真实运行时验证留到 Task 9（本机仅有 Node 26.13.0，计划下载官方 portable 版本验证）。

---

## Task 3：统一 TypeScript 配置

### 修改文件

- `tsconfig.json`：
  - `include` 收敛为 `src/**/*.ts`、`src/**/*.tsx`、`vite.config.ts`（Task 4 加入 `vitest.config.ts`）。
  - 新增 `exclude`：`node_modules`、`dist`、`.output`、`.tanstack`、`coverage`。
  - 移除 `verbatimModuleSyntax`。
  - 移除 `@/*` 别名，仅保留 `#/*`。
  - 保留 `strict`、`noUnusedLocals`、`noUnusedParameters`、`noFallthroughCasesInSwitch`、`noUncheckedSideEffectImports`。

### 验证结果

- 全局搜索 `@/` 导入：无残留。
- `pnpm exec tsc --noEmit`：通过。
- `pnpm build`：通过，`dist/client/_shell.html` 正常生成。
- `pnpm lint`：通过。

### 未解决问题

- 无。

---

## Task 4：统一工程脚本与测试基础设施

### 修改文件

- `package.json`：脚本调整为 `dev`、`build`、`preview`、`format`、`format:check`、`lint`、`lint:fix`、`typecheck`、`test`、`test:watch`、`check`。
- `vitest.config.ts`（新增）：启用 React 插件、`resolve.tsconfigPaths`、jsdom 环境、`src/test/setup.ts` 初始化文件。
- `src/test/setup.ts`（新增）：引入 `@testing-library/jest-dom/vitest` 匹配器。
- `src/lib/utils.test.ts`（新增）：覆盖 `cn()` 的类名合并与 falsy 值处理，共 2 个用例。
- `tsconfig.json`：`include` 加入 `vitest.config.ts`。

### 新增依赖

- `vitest@^5.1.2`（peer 支持 Vite ^8）。
- `jsdom@^29.1.1`（选择 29 而非 30：jsdom 30 要求 Node 22.22.2 / 24.15.0，会抬高 engines；29.1.1 支持 `^22.13.0`）。
- `@testing-library/react@^16.3.3`、`@testing-library/dom@^10.4.2`、`@testing-library/user-event@^14.6.15`、`@testing-library/jest-dom@^8.0.0`。

### ESLint 规则审查

六条关闭规则逐项审查后，本阶段维持关闭：

- `import/order`、`sort-imports`：当前代码为脚手架规模，开启只会产生纯风格变更，留待业务架构阶段统一。
- `import/no-cycle`：当前无循环依赖，规则需要额外 resolver 配置，模块增多后再启用。
- `@typescript-eslint/array-type`：纯风格规则，无实际收益。
- `@typescript-eslint/require-await`：测试与后续异步封装中容易误报。
- `pnpm/json-enforce-catalog`：项目未使用 catalog。

Prettier 配置保持 `semi: false`、`singleQuote: true`、`trailingComma: 'all'`。

### 验证结果

- `pnpm check`：`format:check`、`lint`、`typecheck`、`test` 全部通过；2 tests passed。
- `format` 不再执行 ESLint；`lint:fix` 不执行 Prettier；职责已拆分。
- `pnpm build`：Task 3 后已通过，测试依赖不影响生产构建（Task 9 复验）。

### 未解决问题

- `eslint@9.39.5` 的 peer 警告与 pnpm 弃用提示为既有状态；按计划不做 ESLint 10 升级。

---

## Task 5：生成文件与 Git 忽略规范

### 修改文件

- `eslint.config.js`：全局忽略配置移至数组首位，并补全 `src/routeTree.gen.ts`、`dist`、`coverage`、`.output`、`.tanstack`、`eslint.config.js`、`prettier.config.js`。
- `.prettierignore`：补全 `node_modules`、`dist`、`coverage`、`.output`、`.tanstack`、`src/routeTree.gen.ts` 与锁文件。
- `.gitignore`：新增 `.env.*` 与 `!.env.example`。

### 验证结果

- `pnpm exec eslint src/routeTree.gen.ts`：命中忽略规则，0 errors。
- `pnpm exec prettier --file-info src/routeTree.gen.ts`：`{ "ignored": true }`。
- `git ls-files src/routeTree.gen.ts`：生成文件仍纳入版本管理。
- `git check-ignore`：`.env.local`、`.env.production` 被忽略；`.env.example` 未被忽略。
- `pnpm format:check`、`pnpm lint`：通过。

### 未解决问题

- 无。

---

## Task 6：整理 Router 和 Root Route

### 修改文件

- `src/router.tsx`：保留 Router 工厂模式、类型注册、滚动恢复与预加载策略；Task 1 已加入 `defaultPendingComponent`。
- `src/routes/__root.tsx`：保留 `HeadContent`、`Scripts`、全局 CSS、HTML Document 外壳与开发 Devtools；页面标题由脚手架名称改为 `Console`。
- `src/routes/index.tsx`：清理脚手架品牌文案，改为中性占位首页。

### 验证结果

- 开发服务器 `http://localhost:3002/`：标题为 `Console`，外壳包含 `Loading…` pending 占位。
- `pnpm build`：通过，`dist/client/_shell.html` 标题为 `Console`。
- 生产 bundle 中包含新首页占位内容（"Engineering foundation is ready."）。
- `pnpm check`：通过。
- Devtools 生产剔除已在 Task 1 验证，Task 9 复验。

### 未解决问题

- 无。

---

## Task 7：整理全局 CSS 和 Shadcn 基础样式

### 修改文件

- `src/styles.css`：
  - 明确两层变量职责：品牌海岛色板（原始颜色，用于页面装饰与自定义全局元素）；Shadcn 语义 Token（组件使用，全部从品牌色板派生）。
  - 移除 Shadcn 语义 Token 中与品牌色无关的 zinc 硬编码值，统一由 `var(--foam)`、`var(--sea-ink)`、`var(--palm)`、`var(--line)` 等派生；暗色主题同步映射。
  - 合并 `body` 的两处定义为 `@layer base` 单一规则；背景、前景、字体、border / outline 均由设计变量驱动；移除无引用的 `#app` 选择器。
  - 移除无引用的 legacy 类：`.page-wrap`、`.display-title`、`.island-shell`、`.feature-card`、`.island-kicker`、`.nav-link`、`.rise-in`、`.site-footer`，以及相关 keyframes 与 transition 块。
  - 保留品牌色板 Token（含暂未使用项）；保留 Fraunces，并通过 `--font-display` 暴露。
  - 元素级 `a` / `code` / `pre` 样式纳入 `@layer base`，避免无层级样式覆盖 Tailwind 工具类。
- `components.json`：检查确认无需修改（`new-york`、`zinc`、Tailwind 4、Lucide、`#/` aliases）。

### 验证结果

- `pnpm build`：通过，Tailwind 正常编译。
- 编译产物包含 `--primary: var(--palm)`、`--background: var(--foam)` 等派生 Token。
- 编译 CSS 中不存在上述 legacy 类。
- `pnpm check`：通过（2 tests passed）。
- 亮色与暗色变量映射完整保留。

### 未解决问题

- 无。

---

## Task 8：建立正式开发文档

### 修改文件

- `README.md`：完全重写为项目开发文档，包含项目简介、技术栈、架构边界、环境要求（Node engines 与 pnpm）、安装、本地启动、开发命令、质量检查、自动化测试、生产构建、SPA 部署要求（静态资源优先 + 回退 `/_shell.html`）、目录规范入口、AI 约束入口与参考文档。
- `.cursorrules`：补充项目级 AI 开发约束（SPA-only、技术栈固定、生成文件保护、组件分层、依赖与检查要求），保留 Shadcn 安装说明。

### 验证结果

- README 命令与 `package.json` 完全一致。
- 文档中不再包含 Nitro 部署、Server Functions、Server Routes 或 loader 数据请求示例。
- Nitro / Server Functions / Server Routes 仅作为禁止事项出现。
- `pnpm format:check`、`pnpm lint`：通过。
- 文档链接路径有效（`docs/plans`、`.cursorrules`）。

### 未解决问题

- 无。

---

## Task 9：完整质量验证

### 最终检查（Node 26.13.0，主推 Active LTS）

- `pnpm install`：通过；`pnpm install --frozen-lockfile`：通过。
- `pnpm format` → `pnpm format:check`：通过。
- `pnpm lint`：通过。
- `pnpm typecheck`：通过。
- `pnpm test`：2 tests passed。
- `pnpm build`：通过，`dist/client/_shell.html` 正常生成。
- 开发服务器 `http://localhost:3002/`：HTTP 200，标题 `Console`。
- 浏览器验证（ZCode In-app Browser）：
  - hydration 前显示 `Loading…` pending 占位。
  - hydration 后显示一级标题 `Console` 与文案 `Engineering foundation is ready.`。
  - 无 `vite-error-overlay`，开发 Devtools 按钮正常。
- 生产预览（`vite preview`，端口 4173）：
  - `/` 返回 200，标题 `Console`，首页内容已预渲染。
  - JS、CSS 静态资源与 `/_shell.html` 均返回 200。
  - 未定义路由 `/projects/123` 返回路由 404，符合预期；已定义路由的深链回退由部署静态服务器负责，README 已说明。

### Nitro 与构建产物

- `package.json`、`pnpm-lock.yaml`、`vite.config.ts`、`README.md`、`.cursorrules` 均无 Nitro 引用。
- 删除脚手架遗留的 `.output`（Nitro Node Server 产物）。
- 当前 `dist/` 中无 `nitro.json` 或 `server/index.mjs`；`dist/server/` 仅为预渲染构建产物。

### Node 最低支持版本验证（22.13.0）

- 从 nodejs.org 下载官方 `node-v22.13.0-win-x64.zip`，SHA256 校验通过，解压到独立临时目录。
- PATH 指向 Node 22.13.0；`pnpm exec node` 输出 `v22.13.0`，确认脚本实际运行在最低支持版本。
- `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm build`：全部通过。
- Node 24 未单独运行时验证；依赖扫描确认其满足 `engines.node` 范围。
- Node 26.13.0（本机，主推 Active LTS）：完整检查全部通过。

### Lockfile 说明

- pnpm 12 在固定 `packageManager` 后会在 lockfile 中写入 `packageManagerDependencies`，产生 42 条 `@pnpm/exe.*` 平台记录；这是 pnpm 12 的预期行为，不属于依赖升级。
- 既有依赖版本未发生升级；`pnpm install --frozen-lockfile` 通过。

### 已知非阻塞问题

- `@eslint/js@10.0.1` 要求 `eslint ^10`，当前安装 `eslint 9.39.5`；该状态在初始提交中已存在，`pnpm lint` 正常，按计划不做无关升级。
- pnpm 12 提示 TanStack 相关包存在待批准的 “Agent skills”，不影响安装、构建与测试。

### Git Diff 审查结论

- `git diff --cached --check`：通过（仅 Windows LF → CRLF 提示）。
- 审查范围覆盖全部 19 个变更文件：配置、依赖、源码、样式、文档与实施记录。
- 变更仅限 Stage 1 计划范围：无业务页面、无 API 层、无无关依赖升级。
- 计划文档状态已更新为“已完成”，验收清单全部勾选。

### 未解决问题

- 无。
