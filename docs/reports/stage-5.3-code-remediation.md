# Stage 5.3 代码整改记录

> 阶段：Stage 5 — Code Standards & Local Quality Engineering
>
> 日期：2026-12-12
>
> 基线：Stage 5.2 完成后的当前工作区
>
> 状态：代码整改完成，本地门禁通过，等待审查；未进入 Stage 5.4

## 1. 待整改问题清单

按 Stage 5.2 的复核结果排序：

| 严重程度 | 问题                                                                                            | 处理方式                                                                 |
| -------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 高       | `components/shared` 的主题/语言切换组件依赖 `integrations`，超出 Stage 2 对该目录声明的依赖方向 | 移到 `app/layouts`，由认证页布局负责组合                                 |
| 中       | AuthLayout 绝对定位与 AuthPage `pr-24` 形成跨层魔法数字契约                                     | 两个切换都放回 Card 右上角；移除 `pr-24`，当前标题短，不新增跨层 padding |
| 中       | 14 条 `import/order` warning                                                                    | `eslint --fix` 后逐项检查，无业务逻辑变化                                |
| 中       | 2 条 `no-misused-promises` warning（登录/注册表单 async submit）                                | 用 `void` 包装 `handleSubmit` 调用，保留异步提交行为                     |
| 中       | `normalizeApiError`、Axios 基础配置、mutator 返回值与 AbortSignal 链路缺少测试                  | 新增 3 个测试文件，共 12 个测试                                          |
| 低       | `components/shared` 已空，README 仍描述该目录和 `useLocaleText`                                 | 删除空目录，更新 README 与状态文档                                       |

没有发现 TypeScript 类型错误、React Hooks 规则错误、循环依赖或跨 Feature 深层导入。

## 2. Batch A：工程与基础设施

- Stage 5.2 已确定的 ESLint、TypeScript、Prettier、Vitest 和生成代码检查配置保持不变。
- `lint` 脚本增加 `--max-warnings 0`，把 warning 固定为失败，避免 `check` 在 warning 回潮时仍然通过。
- 未新增依赖、脚本、CI 配置或其他工具链规则。
- 重新执行格式、Lint、类型检查，确认 Stage 5.2 基线可继续使用。

## 3. Batch B：共享基础代码

- 删除 `src/components/shared/locale-toggle.tsx`、`theme-toggle.tsx` 和空的 `src/components/shared/`。
- 主题/语言切换属于应用外壳组合，不是跨业务共享展示组件；迁移到：
  - `src/app/layouts/locale-toggle.tsx`
  - `src/app/layouts/theme-toggle.tsx`
- 两个 toggle 当前只有认证页布局一个消费者，因此暂与布局放在同一目录；不为单一消费者新建 `components/shared`。出现第二个消费者时，优先拆成纯展示组件放入 `components/shared`，由应用层注入 integration 状态，避免 `shared -> integrations`。
- `src/app/layouts/auth-layout.tsx` 将语言和主题切换都放在 Card 右上角；AuthPage 不再需要用 `pr-24` 为其预留空间。
- `src/features/auth/components/auth-page.tsx` 不再导入共享 UI 或集成层，不再依赖 `pr-24` 魔法数字；标题改为真正的 `h1`，移除重复的 `sr-only` 标题。
- `components/ui`、`lib` 只发生导入顺序调整，没有行为变化。

## 4. Batch C：API 集成与 Feature 数据逻辑

新增测试：

- `src/integrations/api/api-error.test.ts`
  - 标准 `{ error: { code, message, details } }` 错误体。
  - 未包裹的错误体。
  - 普通 `Error`。
  - 无 response 的网络错误（status 为 `undefined`）。
  - 未知值。
- `src/integrations/api/axios-instance.test.ts`
  - `resolveBaseUrl` 的空值、相对路径、绝对 URL、非法地址四条路径。
  - 30 秒超时、`withCredentials`。
  - 实际请求的 `Accept: application/json`。
  - 不再断言 `baseURL` 字面量，避免被本地 `.env` 干扰。
- `src/integrations/api/orval-mutator.test.ts`
  - 验证 `AbortSignal` 从 Orval 生成函数传入 `customInstance`，最终进入 Axios 请求配置。
  - 验证 mutator 返回 `response.data`，而不是 Axios response 对象。

验证结论：`queryFn` 的 `signal` 可以通过生成函数的第二个参数传入 mutator，并由 mutator 合并到 Axios 配置；该链路已由测试覆盖。

未修改 Axios 行为、Orval mutator 行为、错误归一化逻辑或任何生成代码。

## 5. Batch D：路由与页面组件

- 认证页布局拥有主题/语言切换控件，避免 Feature 反向依赖应用外壳或共享层。
- 语言和主题切换都位于 Card 右上角，Feature 不再通过 `pr-24` 为其预留空间。当前标题较短，未新增跨层 padding 契约；若后续标题变长导致重叠，再调整布局结构。
- 语言切换由 `EN` / `中` 文本改为 `Languages` 图标，保留 `aria-label` 和 `title`；与主题切换使用相同的图标按钮尺寸。
- 登录/注册表单的提交方式改为：

  ```tsx
  onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
  ```

  这不改变表单校验或占位提交行为，只明确异步 Promise 已被处理。接入真实 API 时必须改为捕获失败并通过 `form.setError('root', ...)` 展示，不能继续静默丢弃 Promise。

- 认证页标题改为 `h1`，移除与 `CardTitle` 重复的 `sr-only` 标题。

## 6. Batch E：测试与收尾

- 全仓检查 `eslint-disable`、`@ts-ignore`、`@ts-nocheck`、`@ts-expect-error`、显式 `any`：手写代码中均未使用。
- 检查 `components/shared`：目录和相关导入已移除。
- 检查 `src/integrations`：没有导入 `features`、`components`、`routes` 或 `app`。
- 检查跨 Feature 导入：`#/features` 只出现在 `src/routes` 和 `src/features` 内部。
- 检查生成文件：`src/integrations/api/generated/**` 与 `src/routeTree.gen.ts` 没有工作区改动。
- 逐批检查 Git diff，改动仅涉及上述问题及对应文档，没有无关业务修改。

## 7. 验证结果

| 命令                | 结果                                            |
| ------------------- | ----------------------------------------------- |
| `pnpm format:check` | 通过                                            |
| `pnpm lint`         | 通过；`--max-warnings 0`，0 errors / 0 warnings |
| `pnpm typecheck`    | 通过                                            |
| `pnpm test`         | 5 个测试文件 / 17 个测试通过                    |
| `pnpm api:check`    | 通过；生成客户端与 OpenAPI 快照一致（146 文件） |
| `pnpm check`        | 通过（exit 0）                                  |
| `pnpm check:full`   | 通过（exit 0）；生产构建成功                    |

## 8. 遗留事项与风险

| 遗留项               | 原因与影响                                                                 | 责任范围            | 后续处理                                                           |
| -------------------- | -------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------ |
| `check:architecture` | 当前 Feature 数量少，专用规则收益低；边界暂由 `import/no-cycle` 和人工审查 | 前端工程            | Feature 增加或出现跨模块深层导入时重新评估                         |
| MSW                  | 当前测试集中在纯逻辑和配置，没有 HTTP 边界场景                             | 后续 Feature 开发   | 首个 Query / Mutation 集成测试出现时评估是否接入                   |
| 覆盖率门槛           | 当前测试量小，过早设门槛容易诱导低价值测试                                 | 前端工程            | 测试量和业务风险增长后再评估                                       |
| API-003 登录 CSRF    | 后端策略未明确；登录/注册保持占位提交，不发起真实请求                      | 后端 / API 接入     | 后端明确策略后接入真实 API                                         |
| 表单 Promise 错误    | 当前 `void` 只适用于占位提交；真实请求失败会被静默丢弃                     | API 接入            | 接入 API 时改为 `.catch()`，并用 `form.setError('root', ...)` 展示 |
| 路由 pending UI      | 用户已移除默认 pending fallback，当前没有全局 pending 占位                 | 路由 / 后续 Feature | 使用 loader / beforeLoad 前设计路由级 pending，避免导航长时间空白  |
| AuthPage 容器契约    | `AuthPage` 仍渲染 `CardHeader` / `CardContent`，隐含必须放在 Card 内       | 后续认证页重构      | 重新设计认证页布局时再解耦，不在本次整改扩大范围                   |
| 整改结果提交         | 工作区同时包含 Stage 5.2、5.3 源码与文档变更                               | 用户确认            | 建议拆成“5.2 工具链 / 5.3 整改 / 文档”三个提交后再提交             |

- 本次整改没有改变 API 请求、认证、CSRF、缓存或路由行为。
- 整改结果尚未提交；是否提交及提交范围由用户确认。
