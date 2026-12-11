# Console

Console 是项目管理系统的前端应用，基于 TanStack Start 的 SPA 模式构建。当前处于 Stage 1 工程基础阶段，仅包含工程配置与占位首页；业务页面、API 层和权限体系在后续阶段实现。

## 技术栈

- TanStack Start（SPA 模式）
- TanStack Router（文件路由）
- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- Shadcn UI（New York / Zinc）
- Lucide Icons
- Vitest + jsdom + React Testing Library

Axios、Orval 和 TanStack Query 不在当前阶段接入，将在 API 契约阶段统一引入。

## 架构边界

- 前端只负责页面渲染、用户交互、路由导航、后端 API 调用、客户端状态管理、服务端数据缓存、用户凭证管理和界面权限控制。
- 后端负责身份认证、权限校验、业务逻辑、数据处理、数据持久化和 OpenAPI 契约。
- 应用使用 SPA 模式，不使用 SSR 运行时渲染、BFF、Server Functions 或 Server Routes。
- 不使用 Nitro 作为 Node 服务部署。

## 环境要求

- Node.js：`^22.18.0 || ^24.0.0 || ^26.0.0`（仅维护中的 LTS 版本）
- pnpm：`12.16.1`（已在 `packageManager` 中固定）
- 推荐使用 Node 26 LTS。

## 安装

```bash
pnpm install
```

## 环境变量

复制 `.env.example` 为本地 `.env`，并按部署环境配置后端 Origin：

```ini
# 后端 Origin，不包含 /api/v1 前缀；留空表示同源部署。
VITE_API_BASE_URL=http://localhost:3001
```

`VITE_` 变量会进入浏览器构建产物，禁止放入密钥或私密凭据。`.env` 已被 Git 忽略，`.env.example` 可以提交。

## 本地启动

```bash
pnpm dev
```

开发服务器运行在 [http://localhost:3002](http://localhost:3002)。

## 开发命令

| 命令                | 说明                                                |
| ------------------- | --------------------------------------------------- |
| `pnpm dev`          | 启动开发服务器（端口 3002）                         |
| `pnpm build`        | 生产构建                                            |
| `pnpm preview`      | 预览生产构建                                        |
| `pnpm format`       | Prettier 写入格式化                                 |
| `pnpm format:check` | Prettier 格式检查（不修改文件）                     |
| `pnpm lint`         | ESLint 检查                                         |
| `pnpm lint:fix`     | ESLint 自动修复                                     |
| `pnpm typecheck`    | TypeScript 类型检查                                 |
| `pnpm api:generate` | 根据 `openapi/backend.openapi.json` 生成 API 客户端 |
| `pnpm api:check`    | 校验生成代码是否与契约一致（不修改工作区）          |
| `pnpm test`         | 运行测试                                            |
| `pnpm test:watch`   | 监听模式运行测试                                    |
| `pnpm check`        | 统一质量检查：格式、Lint、类型、测试（不修改文件）  |

`format` 不执行 ESLint，`lint:fix` 不执行 Prettier；两者职责独立。

## 生产构建与 SPA 部署

```bash
pnpm build
```

生产静态产物位于 `dist/client/`，入口为 `dist/client/_shell.html`。

静态服务器需要满足：

1. 优先正常返回 `dist/client/` 中已经存在的静态资源。
2. 应用内部路由未命中静态文件时，回退到 `/_shell.html`。
3. 不需要启动 Node SSR 服务。

构建过程中会生成 `dist/server/` 作为预渲染阶段的构建产物，它不用于运行时部署。当前尚未确定部署平台，因此不提供 Netlify、Vercel、Nginx 等平台专用配置。

## 目录结构

```text
openapi/
  backend.openapi.json   后端 OpenAPI 契约快照（禁止手改）

src/
  routes/                文件路由
  router.tsx             Router 工厂与全局路由配置
  routeTree.gen.ts       TanStack Router 自动生成（禁止手改）
  integrations/
    api/
      generated/         Orval 生成代码（禁止手改，Lint/Prettier 已排除）
      axios-instance.ts  统一 Axios 实例
      orval-mutator.ts   Orval 请求适配
      api-error.ts       API 错误归一化
    query/
      query-client.ts    QueryClient
      query-provider.tsx QueryClientProvider
  styles.css             全局主题与 Shadcn 语义 Token
  lib/utils.ts           cn() 工具函数
  test/setup.ts          测试初始化
docs/                    工程规范、阶段计划与实施记录
```

目录职责将在业务架构阶段继续扩展；新增目录前先明确职责，不提前创建空目录。

## 工程规范入口

- 生成文件 `src/routeTree.gen.ts` 必须纳入 Git，禁止手工修改，ESLint 与 Prettier 已排除。
- Orval 生成代码位于 `src/integrations/api/generated/`，必须纳入 Git，禁止手工修改，ESLint 与 Prettier 已排除；契约变化后运行 `pnpm api:generate`。
- 路径别名统一使用 `#/`。
- Shadcn 基础 UI 组件放在 `src/components/ui`；业务组件不得混入该目录。
- 提交前运行 `pnpm check`。
- 工程规范、阶段计划与实施记录见 [docs/README.md](./docs/README.md)。

## AI 辅助开发约束入口

AI 编码约束见 [.cursorrules](./.cursorrules)。

## 参考文档

- [TanStack Start — SPA Mode](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode)
- [TanStack Router — File-Based Routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing)
- [Tailwind CSS 4 — Vite Installation](https://tailwindcss.com/docs/installation/using-vite)
- [Shadcn UI — Vite Installation](https://ui.shadcn.com/docs/installation/vite)
- [Vitest — Getting Started](https://vitest.dev/guide/)
