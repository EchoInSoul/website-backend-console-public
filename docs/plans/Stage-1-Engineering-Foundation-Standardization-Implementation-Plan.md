# Stage 1：Engineering Foundation Standardization Implementation Plan

> **项目：** Console / Project Management System
>
> **阶段：** Stage 1 — Engineering Foundation
>
> **状态：** 已完成（2026-12-11）
>
> **执行方式：** Native，按任务顺序执行；不默认派发子智能体。
>
> **当前原则：** 本阶段只规范工程基础，不提前实现业务功能。

---

## 一、目标

将目前初始化完成的 TanStack Start 脚手架整理成一套稳定、统一、可持续扩展的前端工程基础。

完成后，项目应具备：

1. 明确的 SPA 应用运行模式。
2. 清晰的构建和运行配置。
3. 统一的 TypeScript 类型检查规范。
4. 统一的 ESLint 和 Prettier 规范。
5. 可靠的 pnpm 依赖管理规范。
6. 自动化测试基础设施。
7. 清晰的全局样式和 UI 基础配置。
8. 明确的生成文件管理规则。
9. 正式的项目开发文档和 AI 开发约束。

## 二、已经确认的架构决策

以下内容视为本阶段的固定约束，不再重新讨论技术选型。

### 2.1 技术栈

| 技术            | 职责                    |
| --------------- | ----------------------- |
| TanStack Start  | 应用框架，使用 SPA 模式 |
| TanStack Router | 路由管理                |
| React           | UI 渲染                 |
| Axios           | HTTP 请求               |
| Orval           | OpenAPI 代码生成        |
| TanStack Query  | 服务端数据管理与缓存    |
| Tailwind CSS 4  | 样式体系                |
| Shadcn UI       | 基础 UI 组件            |

**范围说明：** Axios、Orval、TanStack Query 不在本阶段接入，留到后续 API 契约阶段。

### 2.2 前后端边界

前端只负责：

- 页面渲染。
- 用户交互。
- 路由导航。
- 后端 API 调用。
- 客户端状态管理。
- 服务端数据缓存。
- 用户凭证管理和界面权限控制。

后端负责：

- 身份认证。
- 权限校验。
- 业务逻辑。
- 数据处理。
- 数据持久化。
- OpenAPI 契约。

### 2.3 SPA 约束

明确不采用以下能力：

- SSR 运行时渲染。
- BFF。
- Server Functions。
- Server Routes。
- 前端承担后端业务逻辑。
- 为前端单独维护一套服务端数据接口。

补充说明：TanStack Start SPA 模式可能在构建阶段生成 `/_shell.html` 应用外壳。这属于构建阶段生成静态文件，不代表生产请求需要 SSR。

### 2.4 工程原则

- 先明确职责，再建立目录。
- 不为了代码复用而提前抽象。
- 不为了统一而增加没有实际价值的依赖。
- 生成文件不能人工维护。
- 检查命令不能修改源代码。
- 不进行没有依据的批量依赖升级。
- 每个修改必须有明确验收标准。

### 2.5 补充确认的工程决策（2026-12-11）

以下决策已由项目负责人确认，作为本计划的执行约束。

#### 2.5.1 未使用依赖

- 删除 `@faker-js/faker`。
- 删除 `@tanstack/react-table`。
- 删除 `@tanstack/match-sorter-utils`。
- 后续在表格架构设计或实际业务需要时再引入，不提前保留。

#### 2.5.2 Devtools 依赖归属

- `@tanstack/react-devtools`、`@tanstack/react-router-devtools`、`@tanstack/devtools-vite` 全部放入 `devDependencies`。
- CI 和生产构建阶段正常安装开发依赖。
- 通过生产构建验证 Devtools 不进入最终运行代码。

#### 2.5.3 计划文档管理

- 本计划文档纳入 `docs/plans/`。
- 文档纳入 Git 版本管理，作为项目工程资产。
- 不提前创建无内容的文档目录。

#### 2.5.4 Node.js 版本策略

- 根据当前全部相关依赖的 `engines.node` 确定兼容范围。
- 仅支持仍在维护的 Node.js LTS 版本，不支持已经 EOL 的版本。
- 不将本机 Node 26.13.0 直接作为最低版本。
- 最终在 `package.json` 中明确 `engines.node`，并验证最低支持版本和主推 LTS 版本。

扫描结果：全部已安装依赖的最低兼容线为 Node 22.13.0（约束主要来自 ESLint 10、Tailwind Oxide 的 `^20.19.0 || ^22.13.0 || >=24` 等范围；Node 22.12.0 有 6 个包不满足）。

最终取值：`"engines.node": "^22.13.0 || ^24.0.0 || ^26.0.0"`。

- 最低支持：Node 22.13.0（Node 22 维护期 LTS）。
- 主推版本：Node 26（当前 Active LTS）。
- 排除已 EOL 的 Node 20 及非 LTS 主版本。

#### 2.5.5 执行记录

每个 Task 完成后，在 `docs/plans/Stage-1-Implementation-Record.md` 记录：

- 修改文件。
- 验证结果。
- 未解决问题。

全部 Task 完成后审查完整 Git Diff，再宣布 Stage 1 完成。

---

## 三、实施前置检查

### Task 0：建立当前工程基线

**目标：** 记录项目当前真实状态，避免后续误删依赖或覆盖已有修改。

**涉及文件：** 无。

执行：

```powershell
git status --short
git branch --show-current

node -v
pnpm -v

pnpm list --depth 0
```

进一步检查：

```powershell
pnpm why nitro
pnpm why @faker-js/faker
pnpm why @tanstack/react-devtools
pnpm why @tanstack/react-router-devtools
```

要求：

- 记录当前工作区是否干净。
- 检查直接依赖和间接依赖关系。
- 确认 Nitro 是否存在其他使用者。
- 检查 Faker 是否被实际业务代码使用。
- 检查 Devtools 是否只用于开发调试。
- 不覆盖用户已有未提交修改。

**验收标准：**

- 形成当前依赖基线。
- 明确后续依赖调整范围。
- 不发生任何文件修改。

---

## 四、工程配置规范化

### Task 1：确立 TanStack Start SPA 模式

**目标：** 将当前默认 Start 配置调整为已确认的 SPA 架构。

**涉及文件：**

- `vite.config.ts`
- `src/router.tsx`
- `package.json`

#### 1.1 启用 SPA 模式

将：

```ts
tanstackStart()
```

调整为：

```ts
tanstackStart({
  spa: {
    enabled: true,
  },
})
```

要求：

- 明确启用 SPA。
- 不使用运行时 SSR。
- 不新增 Server Functions。
- 不新增 Server Routes。

#### 1.2 移除 Nitro

当前项目已经明确不需要 BFF 和前端服务端业务。

因此：

- 删除 `nitro/vite` 导入。
- 删除 `nitro()` 插件。
- 删除不再需要的 Sentry external 特殊配置。
- 检查并移除直接依赖 `nitro`。
- 清除 README 中依赖 Nitro 的部署说明。
- 删除不再适用的 Node 服务启动脚本（如果存在）。

**前置条件：** 必须先确认没有其他实际使用者，并验证当前 TanStack Start 版本在移除显式 Nitro 插件后的构建方式。不得仅凭依赖名称推断依赖关系。

#### 1.3 整理 Vite 插件顺序

要求：

- `devtools()` 保持第一个插件。
- `tanstackStart()` 必须先于 `viteReact()`。
- Tailwind CSS 4 的 Vite 插件顺序根据当前 Vite 8、TanStack Start 和 Tailwind 4 官方集成方式确定。
- 不引入重复的 React 插件。
- 保留必要的 `resolve.tsconfigPaths` 配置。

候选结构（最终顺序以实际兼容性验证为准）：

```ts
plugins: [
  devtools(),
  tailwindcss(),
  tanstackStart({
    spa: {
      enabled: true,
    },
  }),
  viteReact(),
]
```

不能仅为了和示例代码保持一致而忽略插件约束。

#### 1.4 SPA 应用外壳

SPA 模式需要有合理的初始加载占位内容。

要求：

- 配置统一的默认 pending fallback。
- 不将业务 API 请求放在 Router Loader 中。
- 不让初始加载期间出现完全无内容的页面。
- 确认构建生成 `/_shell.html`。

**验收标准：**

- SPA 模式实际生效。
- 开发环境正常启动。
- 生产构建正常。
- 生成的应用外壳包含预期的文档结构和加载占位内容。
- 不依赖 Nitro Node Server 启动业务应用。

---

### Task 2：统一 package.json 和 pnpm 配置

**目标：** 形成明确的依赖管理和脚本规范。

**涉及文件：**

- `package.json`
- `pnpm-workspace.yaml`
- `.npmrc`
- `pnpm-lock.yaml`

#### 2.1 package.json

删除旧配置：

```json
"pnpm": {
  "onlyBuiltDependencies": [
    "esbuild",
    "lightningcss"
  ]
}
```

原因：当前 pnpm 版本不再从 `package.json#pnpm` 读取项目配置。

保留并核实 `pnpm-workspace.yaml` 中的构建脚本许可配置：

```yaml
allowBuilds:
  esbuild: true
  lightningcss: true
```

#### 2.2 固定包管理器版本

增加：

```json
"packageManager": "pnpm@12.16.1"
```

要求团队和 CI 使用一致的 pnpm 版本。

Node.js 最低支持版本则根据实际依赖的 `engines` 要求确定，不盲目限定到当前开发机器的版本。

按 2.5.4 的决策：

- 扫描全部已安装依赖的 `engines.node`，计算兼容范围。
- 仅保留仍在维护的 Node.js LTS（排除已 EOL 的版本）。
- 将最终范围写入 `package.json` 的 `engines.node`。
- 验证最低支持版本与主推 LTS 版本均可完成安装、类型检查、测试与构建。

#### 2.3 调整 .npmrc

目前：

```ini
ignore-workspace-root-check=true
```

要求：

- 删除该 pnpm 专用配置。
- 如果 `.npmrc` 没有其他注册表或认证配置，则删除整个文件。
- 后续安装根项目依赖时使用明确的 `pnpm add -w`。

#### 2.4 依赖归属

根据实际代码使用情况调整：

| 依赖                              | 目标                   |
| --------------------------------- | ---------------------- |
| `nitro`                           | 经 Task 1 验证后移除   |
| `@tanstack/devtools-vite`         | 保留在 devDependencies |
| `@tanstack/react-devtools`        | 移至 devDependencies   |
| `@tanstack/react-router-devtools` | 移至 devDependencies   |
| `@faker-js/faker`                 | 删除                   |
| `@tanstack/react-table`           | 删除                   |
| `@tanstack/match-sorter-utils`    | 删除                   |

未使用依赖直接删除，后续在表格架构设计或实际业务需要时再引入，不提前保留。

其他依赖暂时不升级。

特别是 TanStack 相关依赖版本，不进行无理由的大范围统一。

#### 2.5 删除重复脚本

目前：

```json
"generate-routes": "vite build"
```

该脚本实际上执行完整构建，不是独立路由生成。删除它，保留 TanStack Router 自动生成路由树的机制。

**验收标准：**

- 不再存在 `package.json#pnpm` 旧配置。
- pnpm 配置集中在 `pnpm-workspace.yaml`。
- `packageManager` 版本明确。
- 依赖归属合理。
- Lockfile 与 `package.json` 一致。
- 不发生无关依赖升级。

---

### Task 3：统一 TypeScript 配置

**目标：** 建立适用于 React SPA 和 Vite 工程配置的类型检查规则。

**涉及文件：**

- `tsconfig.json`
- `package.json`

#### 3.1 调整模块语法配置

当前：

```json
"verbatimModuleSyntax": true
```

计划移除该设置。实施时需结合当前安装版本的 TanStack Start 官方 TypeScript 要求和构建结果验证，不得只改配置而不做构建检查。

#### 3.2 修复 include 配置

目前错误地包含：

```json
"vite.config.js"
```

实际文件是：

```text
vite.config.ts
```

调整包含范围。

要求：

- 包含 `src/**/*.ts`。
- 包含 `src/**/*.tsx`。
- 包含实际存在的 `vite.config.ts`。
- 后续新增 Vitest 配置时纳入类型检查。
- 排除构建输出目录。
- 排除不需要纳入应用类型检查的缓存目录。

#### 3.3 统一路径别名

当前存在两套别名：

```json
"#/*": ["./src/*"],
"@/*": ["./src/*"]
```

当前项目已有：

```json
"imports": {
  "#/*": "./src/*"
}
```

同时 Shadcn 的 `components.json` 也使用 `#/`。

因此优先统一使用：

```ts
import { something } from '#/lib/something'
```

实施前全局搜索现有 `@/` 导入。确认没有遗留使用后，删除 `@/*` 别名。

#### 3.4 TypeScript 严格检查

保留现有：

```json
"strict": true,
"noUnusedLocals": true,
"noUnusedParameters": true,
"noFallthroughCasesInSwitch": true,
"noUncheckedSideEffectImports": true
```

不在本阶段为了追求严格而批量增加可能引入大量迁移成本的规则。

**验收标准：**

- `pnpm typecheck` 正常运行。
- 不存在失效的配置文件路径。
- 应用只使用统一的路径别名。
- 现有严格模式全部保留。
- 没有服务端模块意外进入客户端代码。

---

## 五、代码质量与测试规范

### Task 4：建立统一工程脚本

**涉及文件：**

- `package.json`
- `eslint.config.js`
- `.prettierignore`
- 新增 `vitest.config.ts`
- 新增必要的测试初始化文件

#### 4.1 统一脚本职责

目标脚本：

| 命令           | 职责                |
| -------------- | ------------------- |
| `dev`          | 开发服务器          |
| `build`        | 生产构建            |
| `preview`      | 预览生产构建        |
| `format`       | Prettier 自动格式化 |
| `format:check` | 检查格式            |
| `lint`         | ESLint 检查         |
| `lint:fix`     | ESLint 自动修复     |
| `typecheck`    | TypeScript 类型检查 |
| `test`         | 执行测试            |
| `test:watch`   | 测试监听            |
| `check`        | 执行统一质量检查    |

参考定义：

```json
{
  "scripts": {
    "dev": "vite dev --port 3002",
    "build": "vite build",
    "preview": "vite preview",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "check": "pnpm format:check && pnpm lint && pnpm typecheck && pnpm test"
  }
}
```

实际执行时，根据最终测试配置调整。

核心要求：

- `format` 不执行 ESLint。
- `lint:fix` 不执行 Prettier。
- `check` 不修改任何源文件。
- `build` 独立执行。

#### 4.2 建立测试基础设施

使用与 Vite 8 兼容的 Vitest 版本。

增加最小必要测试能力：

- Vitest。
- jsdom。
- React Testing Library。
- User Event。
- jest-dom 匹配器。

建立统一测试配置和测试初始化文件。

至少添加一个基础单元测试，验证现有 `cn()` 工具函数的 class 合并行为。

暂时不引入 Playwright 等端到端测试框架。

#### 4.3 审查 ESLint

保留：

```js
...tanstackConfig
```

对当前关闭的规则逐项审查：

```js
'import/no-cycle'
'import/order'
'sort-imports'
'@typescript-eslint/array-type'
'@typescript-eslint/require-await'
'pnpm/json-enforce-catalog'
```

不要批量开启或关闭。

根据实际规则效果、项目规模和未来模块依赖规范决定是否调整。

#### 4.4 Prettier

保留：

```js
{
  semi: false,
  singleQuote: true,
  trailingComma: 'all',
}
```

不改变现有格式偏好。

**验收标准：**

- 所有脚本职责明确。
- 测试运行器能正常启动。
- `cn()` 有测试覆盖。
- ESLint 和 Prettier 不互相承担职责。
- 测试环境不会影响生产构建。

---

### Task 5：统一生成文件和 Git 忽略规范

**涉及文件：**

- `eslint.config.js`
- `.prettierignore`
- `.gitignore`
- `.vscode/settings.json`（视情况新增）

#### 5.1 routeTree.gen.ts

当前：

```text
src/routeTree.gen.ts
```

属于 TanStack Router 自动生成文件。

必须遵循：

| 项目         | 规则         |
| ------------ | ------------ |
| Git          | 纳入版本管理 |
| 人工编辑     | 禁止         |
| ESLint       | 排除         |
| Prettier     | 排除         |
| 搜索         | 建议排除     |
| VS Code 编辑 | 建议只读     |

特别注意：不能为了避免检查生成文件而将它加入 `.gitignore`。

#### 5.2 ESLint 忽略范围

补全：

- `src/routeTree.gen.ts`
- `.output`
- `.tanstack`
- `dist`
- `coverage`

使用 Flat Config 正确的全局忽略写法。

#### 5.3 Prettier 忽略范围

补全：

- `src/routeTree.gen.ts`
- `dist`
- `coverage`
- 其他实际存在的生成目录。

保留已有 `node_modules`、`.output`、`.tanstack` 和锁文件忽略规则。

#### 5.4 Git 环境变量忽略规则

补充：

```gitignore
.env
.env.*
!.env.example
```

如果后续需要其他公开示例文件，再按实际命名扩展例外规则。

要求：

- 本地环境变量不能被意外提交。
- `.env.example` 可以纳入 Git。
- 不忽略项目需要提交的配置模板。

**验收标准：**

- `routeTree.gen.ts` 能正常生成并纳入 Git。
- ESLint 不检查生成代码。
- Prettier 不修改生成代码。
- 环境变量文件受到正确保护。

---

## 六、应用基础结构

### Task 6：整理 Router 和 Root Route

**涉及文件：**

- `src/router.tsx`
- `src/routes/__root.tsx`
- `src/routes/index.tsx`

#### 6.1 Router

保留当前的工厂函数：

```tsx
export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
  })

  return router
}
```

原则：

- 保留 Router 工厂模式。
- 保留类型注册。
- 保留滚动恢复。
- 保留合理的预加载策略。
- 不提前将 Query Client 塞入 Router Context。

`defaultPreloadStaleTime` 暂时保留，后续接入 TanStack Query 时再统一设计 Router 和 Query 的缓存职责。

#### 6.2 Root Route

保留：

- `HeadContent`
- `Scripts`
- 全局 CSS 引入
- HTML Document 外壳
- 开发环境 Devtools

当前 `shellComponent` 结构不因模板差异而直接推翻。

验证它与当前 SPA 模式生成应用外壳的兼容性。如果实际验证需要调整根路由结构，再按最小改动处理。

#### 6.3 Devtools

保留 TanStack Devtools 开发能力。

要求：

- 只用于开发调试。
- 通过 Vite Devtools 插件确保生产构建移除调试代码。
- 不让开发工具成为业务组件依赖。
- 不将调试面板作为正式业务 UI。

#### 6.4 首页

当前 `index.tsx` 仅作为初始化占位页。

保留根路由可访问能力，不在本阶段实现登录页、项目列表或后台布局。

可以清理脚手架品牌文字，但不进行业务页面开发。

**验收标准：**

- `/` 路由正常。
- Root Document 正常。
- SPA 启动后 Router 正常接管导航。
- 开发 Devtools 正常。
- 生产 Bundle 不包含开发调试工具。

---

### Task 7：整理全局 CSS 和 Shadcn 基础样式

**涉及文件：**

- `src/styles.css`
- `components.json`
- `src/lib/utils.ts`

#### 7.1 保留基础技术方案

继续使用：

- Tailwind CSS 4。
- Shadcn New York。
- Zinc 基础主题。
- Lucide 图标。
- CSS Variables。
- `tailwind-merge`。
- `clsx`。
- `class-variance-authority`。

不更换 UI 体系。

#### 7.2 整理 CSS 变量

当前存在两套变量：

1. 自定义海岛主题变量。
2. Shadcn 标准语义变量。

要求：

- 明确主题变量职责。
- 避免相同职责出现两套互不关联的颜色定义。
- 保留现有主题视觉方向，除非后续明确要求设计调整。
- 确保 Shadcn 组件的 semantic tokens 与全局主题一致。

#### 7.3 修复 body 样式层级

目前普通 CSS 中定义了一次 `body`，`@layer base` 中又定义了一次。

需要重新整理：

- 背景色。
- 前景文字颜色。
- 全局字体。
- 边框默认颜色。
- Outline 默认样式。

确保 CSS Cascade 的最终结果与设计变量一致。

#### 7.4 清理遗留样式

检查：

- `.page-wrap`
- `.display-title`
- `.island-shell`
- `.feature-card`
- `.island-kicker`
- `.nav-link`
- `.rise-in`
- `.site-footer`
- `#app`

只有在完整搜索确认无人使用后，才移除无用样式。

不允许因为当前首页没有使用，就直接删除仍有明确保留价值的设计 Token。

#### 7.5 Shadcn 配置

检查 `components.json`：

- 保留 `new-york`。
- 保留 `zinc`。
- 保留 Tailwind 4 兼容配置。
- 保留 Lucide。
- 统一 aliases 为 `#/`。
- 不无故更改已有组件库风格。

**验收标准：**

- Tailwind 编译正常。
- Shadcn CSS 变量正常。
- `cn()` 正常。
- 亮色与暗色变量均可正常使用。
- 没有明显重复或相互覆盖的全局 CSS 声明。

---

## 七、项目文档

### Task 8：建立正式开发文档

**涉及文件：**

- `README.md`
- `.cursorrules`

#### 8.1 README

删除初始化脚手架的介绍，改为项目实际开发文档。

至少包含：

1. 项目简介。
2. 技术栈。
3. 环境要求。
4. 安装方式。
5. 本地启动。
6. 开发命令。
7. 代码检查命令。
8. 自动化测试命令。
9. 生产构建。
10. SPA 部署要求。
11. 目录规范入口。
12. AI 辅助开发约束入口。

特别说明：

- 不再介绍 Nitro 部署。
- 不再提供 Server Functions 示例。
- 不再提供 Server Routes 示例。
- 数据请求以未来的 Axios + Orval + TanStack Query 规范为准。

SPA 部署文档必须说明：静态服务器需要把应用内部路由回退到 `/_shell.html`，并优先正常提供已经存在的静态资源。

暂时不为 Netlify、Vercel、Nginx 等特定平台编写部署配置，因为当前尚未确定部署平台。

#### 8.2 AI 开发规范

更新 `.cursorrules`。

当前只有 Shadcn 安装说明，需要补充项目基础约束：

- 技术栈固定。
- SPA 架构固定。
- 禁止擅自引入 SSR/BFF。
- 禁止修改生成文件。
- 业务组件不能随意放进基础 UI 目录。
- 基础组件和业务组件必须明确职责。
- 遵守 TypeScript 和 ESLint 规范。
- 不擅自安装重复功能的依赖。
- 修改前先检查现有实现。
- 不为简单功能过度抽象。
- 变更必须执行相关检查。

保留 Shadcn 官方组件安装方式：

```bash
pnpm dlx shadcn@latest add button
```

不要复制一大份与 README 重复的技术文档到 AI 规则文件中。

**验收标准：**

- README 不再包含错误的模板说明。
- 开发命令与 `package.json` 一致。
- AI 开发规范与既定架构一致。
- 没有互相矛盾的技术约束。

---

## 八、最终验收

### Task 9：完整质量验证

执行顺序：

```powershell
pnpm install
```

确认锁文件更新后，再执行：

```powershell
pnpm install --frozen-lockfile
```

然后：

```powershell
pnpm format
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

检查开发环境：

```powershell
pnpm dev
```

检查生产预览：

```powershell
pnpm preview
```

重点验证：

1. 开发首页正常。
2. SPA 应用外壳正常生成。
3. 客户端路由正常。
4. 生产构建正常。
5. 不产生需要启动 Nitro Node Server 的部署产物。
6. 页面不存在明显空白或 Hydration 类错误。
7. 路由生成文件正常。
8. 生成文件不会被格式化或 Lint 修改。
9. 所有测试通过。
10. Lockfile 与 `package.json` 一致。

最后检查：

```powershell
git diff --check
git status --short
```

人工审查最终 Diff，确认没有无关修改。

---

## 九、Stage 1 验收标准

Stage 1 只有全部满足下列条件才允许结束。

- [x] TanStack Start SPA 模式正确启用。
- [x] 不再使用 Nitro。
- [x] 没有运行时 SSR 或 BFF 职责。
- [x] Vite 插件顺序经过验证。
- [x] pnpm 配置符合 pnpm 12 规则。
- [x] 包管理器版本已经固定。
- [x] TypeScript 配置正确。
- [x] 路径别名统一。
- [x] ESLint 配置清晰。
- [x] Prettier 配置清晰。
- [x] 自动生成文件受到正确保护。
- [x] Git 环境变量忽略规则完整。
- [x] 自动化测试基础设施正常。
- [x] Shadcn 和 Tailwind 主题体系清晰。
- [x] README 已更新。
- [x] AI 开发规则已更新。
- [x] `format:check` 通过。
- [x] `lint` 通过。
- [x] `typecheck` 通过。
- [x] `test` 通过。
- [x] `build` 通过。
- [x] 最终 Git Diff 通过人工审查。

如果某项检查因为现有脚手架兼容性问题无法完成，必须记录具体原因和解决方案，不能跳过后直接宣布完成。

---

## 十、本阶段明确不做的事情

以下内容全部留到后续阶段。

### 项目架构

- 不建立 `features/` 业务模块。
- 不建立完整的业务组件目录。
- 不提前抽取公共业务 Hook。
- 不建立大型全局状态管理体系。

### API

- 不安装 Axios。
- 不安装 Orval。
- 不安装 TanStack Query。
- 不建立 API 请求层。
- 不生成 OpenAPI 类型。

### 业务功能

- 不实现登录。
- 不实现权限。
- 不实现项目管理页面。
- 不实现任务管理页面。
- 不实现成员管理。

### UI

- 不设计后台布局。
- 不开发侧边栏。
- 不开发 Header。
- 不开发 Dashboard。
- 不进行整套视觉重构。

这些工作都有各自的实施阶段，不在基础工程规范化过程中混合推进。

---

## 十一、阶段交付物

Stage 1 最终应交付：

1. 一套明确的 SPA 工程配置。
2. 一套稳定的 TypeScript 配置。
3. 一套统一的代码质量检查流程。
4. 一套自动化测试基础设施。
5. 一套明确的 pnpm 依赖管理规则。
6. 一套 CSS 和 Shadcn 基础主题规范。
7. 一份正式 README。
8. 一份项目 AI 开发约束。
9. 一份完整的测试验收记录（`docs/plans/Stage-1-Implementation-Record.md`）。

**完成 Stage 1 后，项目才正式进入业务架构设计阶段。**

---

## 十二、参考文档

实施时以当前安装版本对应的官方文档为准，重点核验配置选项和插件兼容性：

- [TanStack Start — SPA Mode](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode)
- [TanStack Start — Quick Start](https://tanstack.com/start/latest/docs/framework/react/quick-start)
- [TanStack Router — File-Based Routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing)
- [TanStack Devtools](https://tanstack.com/devtools/latest)
- [Tailwind CSS — Vite Installation](https://tailwindcss.com/docs/installation/using-vite)
- [pnpm — Settings](https://pnpm.io/settings)
- [pnpm — Workspace](https://pnpm.io/pnpm-workspace_yaml)
- [Vitest — Getting Started](https://vitest.dev/guide/)
- [Shadcn UI — Vite Installation](https://ui.shadcn.com/docs/installation/vite)
