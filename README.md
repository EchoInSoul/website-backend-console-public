# Console

Console 是项目管理系统的前端应用，基于 TanStack Start 的 SPA 模式构建。当前包含工程基础、API 集成基础设施，以及已接入 Auth API 的登录/注册 UI。业务页面和权限体系在后续阶段实现。

## 技术栈

- TanStack Start（SPA 模式）
- TanStack Router（文件路由）
- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- Shadcn UI（New York / Slate）
- Sonner（Toast）
- Lucide Icons
- React Hook Form + Zod
- i18next + react-i18next（中文 / English，默认中文）
- Axios + Orval + TanStack Query
- Vitest + jsdom + React Testing Library

登录表单已接入真实 Auth API，成功后跳转 `/`；`/` 受登录守卫保护并渲染空白占位页。注册成功回到 `/login`，因为当前后端注册不建立 Session。登出 UI、业务页面和完整权限体系尚未实现。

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

开发服务器运行在 [http://localhost:3002](http://localhost:3002)。当前公开页面：

- `/login`：登录 UI
- `/register`：注册 UI
- `/`：暂时重定向到 `/login`，后续替换为基于认证状态的入口分流

## 开发命令

| 命令                | 说明                                                |
| ------------------- | --------------------------------------------------- |
| `pnpm dev`          | 启动开发服务器（端口 3002）                         |
| `pnpm build`        | 生产构建                                            |
| `pnpm start`        | 以生产构建启动本地预览（端口 3002）                 |
| `pnpm preview`      | 预览生产构建（端口 3002）                           |
| `pnpm format`       | Prettier 写入格式化                                 |
| `pnpm format:check` | Prettier 格式检查（不修改文件）                     |
| `pnpm lint`         | ESLint 检查（warning 视为失败）                     |
| `pnpm lint:fix`     | ESLint 自动修复                                     |
| `pnpm typecheck`    | TypeScript 类型检查                                 |
| `pnpm api:generate` | 根据 `openapi/backend.openapi.json` 生成 API 客户端 |
| `pnpm api:check`    | 校验生成代码是否与契约一致（不修改工作区）          |
| `pnpm test`         | 运行测试                                            |
| `pnpm test:watch`   | 监听模式运行测试                                    |
| `pnpm check`        | 快速质量检查：格式、Lint、类型、测试、API 生成检查  |
| `pnpm check:full`   | 完整检查：执行 `check` 后再执行生产构建             |

`format` 不执行 ESLint，`lint:fix` 不执行 Prettier；两者职责独立。

## 生产构建与 SPA 部署

```bash
pnpm build
pnpm start
```

`pnpm start` 启动 Vite 的生产构建预览，默认地址为 [http://localhost:3002](http://localhost:3002)。它用于本地验证生产产物，不是长期运行的静态服务器；正式部署仍需按下面的静态服务器规则处理 `dist/client/`。

开发服务器与生产预览都使用端口 3002，不能同时启动；切换前需要先停止另一个进程。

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
  routes/
    _public/             公开区路由：login / register
    index.tsx            受登录守卫保护的空白根页面
  router.tsx             Router 工厂与全局路由配置
  routeTree.gen.ts       TanStack Router 自动生成（禁止手改）
  features/
    auth/                登录/注册页面、表单、Schema、Auth API 与 Query/Mutation
  app/
    layouts/             应用级布局、语言与主题切换
    providers/           AppProviders（组合 Theme / Locale / Query）
  components/
    ui/                  Shadcn 基础组件
  integrations/
    api/
      generated/         Orval 生成代码（禁止手改，Lint/Prettier 已排除）
      axios-instance.ts  统一 Axios 实例
      orval-mutator.ts   Orval 请求适配
      api-error.ts       API 错误归一化
    auth/
      csrf-token.ts      CSRF Token 内存存储
    i18n/
      i18n.ts            i18next 初始化与支持语言
      locale-context.ts  Locale Context
      locale-provider.tsx LocaleProvider
      use-locale.ts      useLocale Hook
      locales/           zh-CN / en 文案资源
    query/
      query-client.ts    QueryClient
      query-provider.tsx QueryClientProvider
    theme/
      theme-context.ts   Theme Context
      theme-provider.tsx ThemeProvider
      use-theme.ts       useTheme Hook
  lib/
    utils.ts             cn() 工具函数
  styles.css             全局 slate 主题与 Shadcn 语义 Token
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

AI 编码约束见 [agents.md](./agents.md)。

## 参考文档

- [TanStack Start — SPA Mode](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode)
- [TanStack Router — File-Based Routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing)
- [Tailwind CSS 4 — Vite Installation](https://tailwindcss.com/docs/installation/using-vite)
- [Shadcn UI — Vite Installation](https://ui.shadcn.com/docs/installation/vite)
- [Vitest — Getting Started](https://vitest.dev/guide/)
