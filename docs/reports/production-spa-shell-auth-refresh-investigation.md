# 生产预览下 SPA 路由回退与刷新后登录态丢失排查报告

> 日期：2026-12-13
>
> 项目：`E:\full-stack\console`
>
> 范围：本地生产构建与 `vite preview`（前端 3002，后端 3001）
>
> 状态：已实施前端预览回退修复；构建和 HTTP 路由验证通过；真实浏览器登录后刷新仍待最终验收。

## 1. 问题现象

本次排查针对以下现象：

1. 使用生产构建启动前端后，登录请求可以成功。
2. 登录响应返回 Session Cookie；登录后紧接着发出的 `GET /api/v1/user/me` 返回 `200 OK`，并携带 Cookie。
3. 按 F5 刷新页面后，地址栏被带到 `/login`。
4. 刷新时浏览器 Network 面板主要看到健康检查请求，没有看到浏览器发出的 `GET /api/v1/user/me`。
5. 在登录页点击「注册」等客户端导航后，又能够返回控制台首页；此时功能正常；再次刷新则重复出现问题。

## 2. 结论：生产预览把 SPA 页面请求交给了服务端路由渲染

项目在 `vite.config.ts` 中已经启用 TanStack Start SPA 模式：

```ts
tanstackStart({
  spa: {
    enabled: true,
  },
})
```

构建产物中也确实生成了 `dist/client/_shell.html`。因此，SPA Shell 本身不是缺失问题。

真正缺少的是：**当前本地 Vite Preview 没有将普通前端页面路径（例如 `/`、`/login`、`/register`、`/users`）统一回退到生成的 `/_shell.html`。**

### 2.1 直接证据

修复前，直接请求原有 3002 预览服务，结果如下：

| 请求           | 状态 | 响应大小 | 响应特征                                                          |
| -------------- | ---: | -------: | ----------------------------------------------------------------- |
| `/`            |  200 |   9307 B | 包含服务端路由匹配信息                                            |
| `/login`       |  200 |   9307 B | 包含 `__root__`、`/_public`、`/_public/login` 等 SSR 路由匹配信息 |
| `/_shell.html` |  200 |   3068 B | 生成的 SPA Shell                                                  |

修复前 `/login` 的 HTML 中包含路由匹配状态和 `ssr: true`。这证明该请求当时被 TanStack Start Preview 服务端入口处理并执行了路由渲染，而不是直接返回 SPA Shell。

### 2.2 为什么会导致刷新后误判为未登录

公共路由 `src/routes/_public/route.tsx` 的 `beforeLoad` 会调用 `getSessionStatus(context.queryClient)`。受保护路由也会进行会话检查。

在服务端渲染页面时，这些路由守卫可能在 Node.js 服务端执行。浏览器中的 Cookie 不会因为 Axios 配置了 `withCredentials: true` 就自动转发给 Node.js 发出的另一条后端 HTTP 请求。该选项不能代替服务端显式转发入站请求中的 Cookie。

因此，刷新时可能出现以下过程：

1. 浏览器请求前端页面，例如 `GET http://localhost:3002/`。
2. Vite Preview 中的 TanStack Start 服务端入口执行页面路由和认证守卫。
3. 服务端认证请求没有自动继承浏览器发给前端页面请求的 Session Cookie。
4. 后端无法据此识别原浏览器会话，路由守卫按未认证状态处理，最终显示登录页。
5. 服务端发出的后端请求不会作为浏览器自己的 Network 请求出现，因此开发者工具中可能看不到对应的 `GET /api/v1/user/me`。
6. 点击注册链接等客户端导航时，TanStack Router 在浏览器中执行导航，浏览器能够按正常凭证策略向后端发送 Cookie，于是会话又能被识别。

这一执行链与用户观察到的“刷新回登录页、点击链接又能回首页、再次刷新又复现”一致。

## 3. 已排除或暂不应修改的部分

此前的网络记录显示：

- 登录接口 `POST /api/v1/user/auth/login` 返回 `200 OK`。
- 登录响应包含 `__Host-website_session` 的 `Set-Cookie`。
- `GET /api/v1/user/me` 在登录后立即执行时返回 `200 OK`，请求带有 Cookie。
- 后端对 `http://localhost:3002` 返回了正确的 CORS Origin 和 `Access-Control-Allow-Credentials: true`。
- 前端 Axios 实例已经设置 `withCredentials: true`。
- 前端构建产物中的 API Base URL 指向 `http://localhost:3001`。

这些证据说明登录接口、浏览器登录后的 Cookie 传递和后端会话验证在登录即时流程中可以正常工作。它们不能单独证明刷新流程正确，但不支持通过修改 Cookie 属性、CORS 或登录接口来解决当前问题。

## 4. 修复方案与实施内容

### 4.1 修改文件

本次只修改：

- `vite.config.ts`

新增 `spaShellPreviewFallback` Vite 插件，并注册到 Vite plugins。

### 4.2 插件行为

插件只挂载到 `configurePreviewServer`，因此不会改变 `vite dev` 的开发服务行为。它执行以下规则：

1. 只处理 `GET` 和 `HEAD` 页面请求。
2. 保留 `/api`、`/api/*`、`/_serverFn` 和 `/_serverFn/*` 请求，不改写为 HTML。
3. 已存在的客户端静态文件继续正常提供。
4. 带文件扩展名但不存在的路径继续交给静态资源处理，保持 404，不伪装成 HTML。
5. 其他前端页面路径重写到 `/_shell.html`，让浏览器启动 TanStack Router 并在客户端执行页面路由与认证检查。
6. 当 `TSS_PRERENDERING=true` 时跳过该回退逻辑，避免干扰 TanStack Start 在 `pnpm build` 期间启动的内部预渲染服务。

### 4.3 不采用的方案

不再要求手动设置：

```powershell
$env:TSS_SHELL = "true"
```

该变量会改变 TanStack Start 服务端处理 Shell 的行为，不等同于给 Vite Preview 配置 SPA 路径回退，也不是本项目当前 `pnpm start` 流程需要的常规操作。应清除之前手动设置的变量，不把它写入启动脚本。

## 5. 验证结果

### 5.1 代码质量与构建

| 检查                                        | 结果 |
| ------------------------------------------- | ---- |
| `pnpm exec prettier --check vite.config.ts` | 通过 |
| `pnpm typecheck`                            | 通过 |
| `pnpm build`                                | 通过 |
| `git diff --check`                          | 通过 |

构建过程中仍有 chunk 大小和 ineffective dynamic import 警告；本次没有处理这些与登录刷新问题无直接关系的告警。

### 5.2 生产预览 HTTP 验证

新配置构建后，已在独立测试端口验证，再将服务切换回项目原端口 3002。3002 的实际 HTTP 检查结果：

| 请求                        | 状态 | 响应大小 | 结果                        |
| --------------------------- | ---: | -------: | --------------------------- |
| `/`                         |  200 |   3068 B | SPA Shell                   |
| `/login`                    |  200 |   3068 B | SPA Shell                   |
| `/register`                 |  200 |   3068 B | SPA Shell                   |
| `/users`                    |  200 |   3068 B | SPA Shell                   |
| `/_shell.html`              |  200 |   3068 B | SPA Shell                   |
| `/assets/index-25XhNr_0.js` |  200 | 712754 B | JavaScript 静态资源正常返回 |

同时确认原有后端仍独立运行在 3001；前端 API Base URL 仍指向后端端口。

## 6. 当前运行与工作区状态

- 前端生产预览服务已使用新配置重新启动，监听 3002。
- 本次修改没有更改后端项目。
- 本次没有修改登录 API、Cookie 属性、CORS 或认证路由守卫。
- 未创建分支、未暂存、未提交 Git。
- 当前工作区包含本次前端配置修改；本报告及文档索引更新也属于本次文档变更。

## 7. 尚待最终验收

目前已经证明生产预览对前端页面路径返回 SPA Shell，但 HTTP 响应检查不能替代真实浏览器认证流程。仍需在浏览器完成：

1. 打开 `http://localhost:3002` 并正常登录。
2. 确认进入控制台首页。
3. 按 F5 刷新。
4. 确认页面仍停留在控制台。
5. 在浏览器 Network 中确认刷新后出现 `GET http://localhost:3001/api/v1/user/me`，请求带有 Cookie，且返回 `200 OK`。

只有上述真实浏览器流程通过，才能将故障状态更新为最终解决。

## 8. 部署边界

本次插件解决的是项目当前使用的本地 `vite preview`（`pnpm start`）路由回退。

若以后将 SPA 构建产物部署到 Nginx、Caddy、对象存储静态网站或其他托管平台，仍需在对应平台配置等价的 History API fallback：前端应用页面路径回退到 `/_shell.html`，同时不要把 API、Server Function 和静态资源请求错误改写成 HTML。

## 9. 相关位置

- `vite.config.ts`：SPA Preview fallback 插件。
- `src/routes/_public/route.tsx`：公共路由会话检查。
- `src/routes/_authenticated/route.tsx`：受保护路由会话检查。
- `src/features/auth/api/auth-route-guards.ts`：会话状态判定和路由重定向。
- `src/features/auth/api/auth-api.ts`：`fetchCurrentUser` 的当前用户验证。
- `src/integrations/api/axios-instance.ts`：Axios Base URL 与凭证配置。
- [TanStack Start — SPA Mode](https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode)
