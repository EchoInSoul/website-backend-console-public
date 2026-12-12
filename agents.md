# Project Rules

## Architecture

- 技术栈固定：TanStack Start（SPA 模式）、TanStack Router、React、TypeScript、Vite、Tailwind CSS 4、Shadcn UI。
- 应用只运行 SPA 模式，禁止引入 SSR、BFF、Server Functions 或 Server Routes。
- 禁止使用 Nitro 或其他 Node 服务运行时承载前端应用。
- 后续 API 接入统一使用 Axios + Orval + TanStack Query，不引入功能重叠的数据请求方案。
- 引入新依赖前先检查现有实现，不擅自安装功能重复的依赖。

## Code

- 路径别名只使用 `#/`，不使用 `@/`。
- 遵守 TypeScript 严格模式、ESLint 与 Prettier 规则。
- 禁止手工修改生成文件，特别是 `src/routeTree.gen.ts`；该文件必须保留在 Git 中。
- Shadcn 基础 UI 组件放在 `src/components/ui`，业务组件必须放在该目录之外。
- 修改前先检查现有实现，不为简单功能过度抽象。
- 变更后执行相关检查；完成前运行 `pnpm check`。

## Git

- 未经明确授权，禁止创建新分支；默认在当前分支完成工作。
- 开始改动前先确认当前分支，不得擅自切换分支或改写已推送的分支历史。
- 需要新分支时，先说明分支名、目的和生命周期，并取得确认。
- 日常改动优先进入开发分支；主分支保持稳定，只有确认后才同步。

## Shadcn

使用最新版 Shadcn 安装组件，例如：

```bash
pnpm dlx shadcn@latest add button
```
