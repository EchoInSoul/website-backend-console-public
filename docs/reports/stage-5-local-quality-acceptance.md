# Stage 5 本地质量验收报告

> 阶段：Stage 5 — Code Standards & Local Quality Engineering
>
> 日期：2026-12-12
>
> 验收范围：当前工作区（Stage 5.2 / 5.3 已提交）
>
> 状态：本地质量检查通过，等待用户最终确认；不包含远程 CI/CD
>
> 后续：Stage 5.5.3 已实施 Architecture Guard；本报告保留为 Stage 5.4 的验收快照。

## 1. 最终规范文档清单

### 1.1 Stage 5 代码规范

| 文档                                              | 内容                                       |
| ------------------------------------------------- | ------------------------------------------ |
| [代码规范索引](../standards/README.md)            | 规则总览、自动化状态与本地命令             |
| [格式与通用代码风格](../standards/code-style.md)  | Prettier、注释、Lint 与格式化职责          |
| [TypeScript 类型安全](../standards/typescript.md) | `strict`、`any` / `unknown`、断言与边界    |
| [命名与导入](../standards/naming-and-imports.md)  | 命名、`#/` 别名、类型导入、排序与循环依赖  |
| [React 组件](../standards/react-components.md)    | 组件分层、Props、状态、Effect、表单与异步  |
| [Hooks](../standards/hooks.md)                    | Rules of Hooks、Effect、Query 与 Hook 归属 |
| [状态管理](../standards/state-management.md)      | Query、路由状态、表单、缓存与认证状态      |
| [错误处理](../standards/error-handling.md)        | 传输错误、HTTP 错误、401/403 与反馈层级    |
| [测试](../standards/testing.md)                   | 单元/组件/集成测试、Mock、命令与覆盖率策略 |

### 1.2 继续有效的 Stage 2 / Stage 3 文档

- [文件路由规范](../standards/routing-conventions.md)
- [项目结构规范](../standards/project-structure.md)
- [模块边界与依赖规范](../standards/module-boundaries.md)
- [命名规范](../standards/naming-conventions.md)
- [代码组织与测试规范](../standards/code-organization.md)
- [API 契约规范](../standards/api-contract-conventions.md)
- [API 集成总体架构](../architecture/api-integration-architecture.md)

## 2. 最终工具与版本清单

| 工具                                | 版本      |
| ----------------------------------- | --------- |
| Node.js                             | `26.13.0` |
| pnpm                                | `12.16.1` |
| React / React DOM                   | `19.3.1`  |
| TanStack Router                     | `1.171.0` |
| TanStack Start                      | `1.170.1` |
| TanStack Query                      | `5.108.7` |
| Axios                               | `1.22.0`  |
| Orval                               | `8.53.0`  |
| Vite                                | `8.4.2`   |
| Vitest                              | `5.1.2`   |
| ESLint                              | `9.39.5`  |
| TypeScript                          | `6.0.3`   |
| Prettier                            | `3.10.2`  |
| `eslint-plugin-react-hooks`         | `7.1.1`   |
| `eslint-import-resolver-typescript` | `4.4.6`   |
| MSW                                 | `3.0.10`  |

## 3. 最终本地命令

| 命令                | 职责                                              |
| ------------------- | ------------------------------------------------- |
| `pnpm dev`          | 开发服务器（端口 3002）                           |
| `pnpm build`        | 生产构建                                          |
| `pnpm start`        | 以生产构建启动本地预览（端口 4173）               |
| `pnpm preview`      | 预览生产构建                                      |
| `pnpm format`       | Prettier 写入格式化                               |
| `pnpm format:check` | Prettier 格式检查                                 |
| `pnpm lint`         | ESLint 检查；`--max-warnings 0`，warning 视为失败 |
| `pnpm lint:fix`     | ESLint 自动修复                                   |
| `pnpm typecheck`    | TypeScript 类型检查                               |
| `pnpm api:generate` | 根据 OpenAPI 快照生成客户端                       |
| `pnpm api:check`    | 校验生成客户端与契约一致，不修改工作区            |
| `pnpm test`         | Vitest 一次性运行，非 watch                       |
| `pnpm test:watch`   | Vitest watch 模式                                 |
| `pnpm check`        | 快速检查：格式、Lint、类型、测试、API 生成检查    |
| `pnpm check:full`   | 完整检查：执行 `check` 后再执行生产构建           |

## 4. 验收命令与结果

| 命令                  | 退出码 | 结果                                               |
| --------------------- | ------ | -------------------------------------------------- |
| `pnpm format:check`   | 0      | 所有匹配文件格式正确                               |
| `pnpm lint`           | 0      | 0 errors / 0 warnings                              |
| `pnpm typecheck`      | 0      | TypeScript 检查通过                                |
| `pnpm test`           | 0      | 5 个测试文件 / 17 个测试通过                       |
| `pnpm api:check`      | 0      | 生成客户端与 OpenAPI 快照一致，146 文件            |
| `pnpm build`          | 0      | 客户端与预渲染构建成功                             |
| `pnpm check`          | 0      | 统一快速检查通过                                   |
| `pnpm check:full`     | 0      | 完整检查与生产构建通过                             |
| `pnpm check` 失败探针 | 1      | 临时加入未格式化文件后正确返回非零；探针文件已删除 |

失败退出码验证使用临时文件 `src/__quality_gate_probe.ts`，确认 `pnpm check` 在 Prettier 失败时返回 `1`；验证后文件已删除，工作区恢复干净。

## 5. 架构边界检查

人工检查与现有自动化结果：

- `#/features` 只出现在 `src/routes` 和 `src/features` 内部；没有其他层导入 Feature。
- `src/integrations` 没有导入 `features`、`components`、`routes` 或 `app`。
- `src/components/shared` 已不存在；当前主题/语言切换位于 `src/app/layouts`，仅由认证布局消费。
- `import/no-cycle` 已启用，`pnpm lint` 通过；没有新增循环依赖。
- 没有跨 Feature 深层导入。
- 没有新增共享层业务代码容器。
- 未建立 `check:architecture`；边界继续由 `import/no-cycle` 和人工检查覆盖，原因与后续触发条件记录在 Stage 5.3 报告中。

## 6. API 数据层回归检查

- **Axios**：`timeout`、`withCredentials`、`Accept` 和错误请求行为保持不变；`resolveBaseUrl` 仅提取为可测试纯函数，空值、相对路径、绝对 URL、非法地址均有测试。
- **Orval 生成代码**：`src/integrations/api/generated/**` 无改动，`pnpm api:check` 通过（146 文件）。
- **Mutator**：仅导入顺序调整；请求配置合并与 `return response.data` 行为不变，signal 透传和返回值均有测试。
- **Session / CSRF**：没有修改认证、Cookie 或 CSRF 请求处理；没有接入真实登录/注册请求。Stage 5.4 时 API-003 仍待确认；后续已按后端实现确认登录/注册不要求 CSRF。
- **401 / 403**：错误归一化逻辑未改变；标准 envelope、非标准错误体、普通 Error、无 response 网络错误和未知值均有测试。
- **TanStack Query**：`query-client` 未修改；`query-provider` 仅调整导入顺序，没有改变 Provider 或缓存语义。
- **媒体 / Range**：本阶段未修改媒体、二进制或 Range 相关代码。

## 7. 构建与工作区检查

- `pnpm build` 通过，构建产物位于 `dist/`，未被纳入源码。
- `git status --short` 为空；没有意外生成或修改的文件。
- 没有新增 `.github/workflows`、远程 CI、Git Hooks 或其他 CI/CD 配置。
- 所有验收命令均在本地 Windows / Git Bash + pnpm 环境执行。
- Stage 5.2 / 5.3 已按“工具链 / 代码整改 / 文档”拆分为三个提交。

## 8. 本阶段修改范围摘要

- **Stage 5.2**：ESLint Flat Config、React Hooks recommended、`import/order`、`import/no-cycle`、类型感知 Promise 规则、`check:full`、相关 devDependencies 与 lockfile。
- **Stage 5.3**：将应用级切换组件移出 `components/shared`；清零 Lint warning；`lint` 固定 `--max-warnings 0`；补充 API 错误、baseURL、mutator 返回值与 AbortSignal 测试；调整认证页布局和标题语义。
- **文档**：Stage 5 计划、代码规范索引、Stage 5.2 / 5.3 报告、README 与状态同步。

## 9. 遗留问题与风险

| 遗留项               | 影响                                                       | 后续处理                                                  |
| -------------------- | ---------------------------------------------------------- | --------------------------------------------------------- |
| `check:architecture` | 当前依赖人工检查，新增 Feature 后可能漏掉深层导入          | Feature 增加或出现跨模块依赖时评估专用规则/脚本           |
| MSW 未接入           | 没有 HTTP 边界测试；当前 API 测试以单元测试和 adapter 为主 | 首个 Query / Mutation 集成测试出现时评估                  |
| 覆盖率门槛未设置     | 无法用数字阻止测试覆盖回退                                 | 测试量和业务风险增长后再评估                              |
| API-003 登录 CSRF    | 策略已确认：登录/注册不要求 CSRF；登录/注册仍为占位提交    | 接入真实 API 时使用登录响应返回的 Token                   |
| 路由 pending UI      | 默认 pending fallback 已被用户移除，当前没有全局 pending   | 使用 loader / beforeLoad 前补路由级 pending，避免导航空白 |
| 表单错误处理         | 当前 `void` 只适用于占位提交，真实请求失败会被静默丢弃     | 接 API 时改为 `.catch()` + `form.setError('root', ...)`   |
| 认证页容器契约       | `AuthPage` 仍隐含必须放在 Card 内                          | 后续认证页布局重构时再解耦                                |

## 10. 范围声明

本阶段只完成本地代码规范、本地质量工具链和本地验收，不包含 GitHub Actions、远程 CI/CD、Pull Request 检查、分支保护或强制 Git Hooks。Stage 5 的验收结果以本地命令为准。
