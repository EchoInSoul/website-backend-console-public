# Stage 5.5.2 Architecture Guard 规则设计

> 阶段：Stage 5.5.2 — Architecture Guard 规则设计
>
> 日期：2026-12-12
>
> 方式：只读设计；未修改源码、配置、依赖或既有文档
>
> 设计依据：Stage 2 已批准的架构规范与当前仓库实际配置
>
> 修订：Stage 5.5.2.2 实施前设计校验与报告修订，已纳入用户确认的决策基线
>
> 输出状态：设计已实施（Stage 5.5.3），实现记录见 [实施记录](./stage-5.5.3-architecture-guard-implementation.md)

## 1. 架构规范依据

本次设计以以下文档为正式依据，不把此前讨论中的候选矩阵直接当成规则：

- [模块边界与依赖规范](../standards/module-boundaries.md)：D-002、Feature 公开接口、依赖方向、跨 Feature 协作、循环依赖。
- [前端总体架构规范](../architecture/frontend-architecture.md)：分层职责、Router/Query/Axios 关系、§7 依赖方向。
- [项目结构规范](../standards/project-structure.md)：目录职责、`app/` 与 `app/providers`、`components/shared`、`components/ui`、`lib/`。
- [代码组织与测试规范](../standards/code-organization.md)：基础 UI 与业务分离、Feature 内部组织。
- [命名与导入规范](../standards/naming-and-imports.md)：`#/` 别名、Feature 公开入口、导入规则。
- [Stage 2 实施计划](../plans/stage-2-routing-and-project-standards.md)：D-001、D-002、Task 5 / Task 7。
- 当前 `eslint.config.js`、`tsconfig.json`、`package.json`、`src/` 实际结构。

### 1.1 正式规则与候选规则的区别

Stage 2 明确批准的约束包括：

- 跨 Feature 导入必须通过被依赖 Feature 的显式公开接口。
- 禁止跨 Feature 深层导入。
- Feature 间默认不建立直接依赖；需要协作时通过公开接口，或由上层 Route / App 组合。
- `components/ui`、`components/shared`、`hooks`、`lib`、`integrations` 不得依赖具体业务 Feature。
- `integrations/api` 不得依赖 `features/auth`。
- 模块依赖图必须无环。
- Router entry / root route 负责应用组合，可以装配 Feature 公开接口、App providers 和 Layout。

Stage 2 **没有明确列出**的关系不会在本设计中自动变成禁止规则，统一标为 `待架构决策确认`。

### 1.2 Stage 5.5.2.1 修订基线

本次修订接受以下用户确认结果，并将其作为后续实现基线：

- `app/layouts` 可以使用 `integrations/i18n`、`integrations/theme`；不扩大为所有 `app` 模块都可以依赖所有 integrations。
- Feature 可以使用 `#/integrations/i18n/use-locale` 这一文档化公开 Hook；`integrations/theme` 暂不默认允许。
- `components/shared` 禁止依赖 integrations，通过 props 接收外部状态。
- `app` 禁止导入 Feature；Feature 由 routes 组合。
- 跨 Feature 公开入口按 Stage 2 有条件允许；只禁止深层导入。
- `components/ui` 可以使用纯工具 `lib`。
- 第一版测试文件不参与生产模块边界检查。
- 非字面量动态导入继续人工审查，不声称 Guard 能自动识别。
- 同 Feature 深层别名在架构上允许；路径风格另行遵循导入规范。
- 不新增独立检查命令；Guard 直接接入现有 ESLint / `pnpm lint`。

## 2. 当前模块职责与真实依赖

| 模块                      | Stage 2 职责                             | 当前实际内容                                                                                                       |
| ------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `src/routes/`             | URL、路由生命周期、页面入口组合          | `__root.tsx` 装配 AppProviders；`_public/*` 通过 `#/features/auth` 导入页面；`_public/route.tsx` 使用 `AuthLayout` |
| `src/router.tsx`          | Router entry / 应用组合                  | 创建 Router，注入 `integrations/query/query-client`                                                                |
| `src/app/layouts/`        | 应用级 Layout                            | `AuthLayout`，以及语言/主题切换控件                                                                                |
| `src/app/providers/`      | 应用级 Provider 组合                     | 组合 Theme、Locale、Query Provider                                                                                 |
| `src/features/auth/`      | 认证 Feature                             | pages、components、schemas、公开入口 `index.ts`                                                                    |
| `src/integrations/api/`   | Axios、Orval、错误归一化                 | Axios 实例、mutator、生成客户端、API 测试                                                                          |
| `src/integrations/query/` | QueryClient / Provider / 全局 Query 配置 | QueryClient 与 Provider                                                                                            |
| `src/integrations/i18n/`  | i18next、Locale Context/Provider、资源   | LocaleProvider、useLocale、语言资源                                                                                |
| `src/integrations/theme/` | Theme Context/Provider、useTheme         | ThemeProvider、useTheme                                                                                            |
| `src/components/ui/`      | 基础 UI 原语                             | Shadcn 基础组件；`button/card/form/input/label`                                                                    |
| `src/components/shared/`  | 跨业务、无领域语义的通用 UI              | 当前不存在                                                                                                         |
| `src/hooks/`              | 跨 Feature 通用 Hook                     | 当前不存在                                                                                                         |
| `src/lib/`                | 无业务语义纯工具                         | `cn()`                                                                                                             |
| `src/assets/`             | 静态资源                                 | Logo                                                                                                               |
| `src/test/`               | 测试初始化                               | `setup.ts`                                                                                                         |

当前真实边（仅列内部依赖）：

- `routes/__root.tsx -> app/providers/app-providers`
- `routes/_public/route.tsx -> app/layouts/auth-layout`
- `routes/_public/login.tsx`、`register.tsx -> features/auth` 公开入口
- `app/providers/app-providers.tsx -> integrations/i18n`、`integrations/query`、`integrations/theme`
- `app/layouts/locale-toggle.tsx -> components/ui/button`、`integrations/i18n/use-locale`
- `app/layouts/theme-toggle.tsx -> components/ui/button`、`integrations/theme/use-theme`
- `features/auth -> components/ui`、`lib/utils`；Feature 内部使用相对路径
- `components/ui/* -> lib/utils`
- `integrations/api/orval-mutator.ts -> integrations/api/axios-instance`
- `router.tsx -> integrations/query/query-client`

其中 `app/layouts -> integrations/i18n/theme` 当前存在；Stage 5.5.2.1 已确认允许 Layout 使用这两类集成，但不扩大为所有 `app` 模块都可以依赖所有 integrations。该边需要作为正向 fixture 保留。

`components/ui -> lib/utils` 也是当前真实边；Stage 5.5.2.1 已确认基础 UI 可以使用纯工具。

## 3. 模块依赖矩阵

状态说明：

- **允许**：Stage 2 有明确依据，或 Stage 5.5.2.1 已确认。
- **禁止**：Stage 2 有明确依据，或由已批准的有向依赖图直接推出反向边不成立，或 Stage 5.5.2.1 已确认。
- **待决策**：Stage 2 与 Stage 5.5.2.1 都没有明确说明，不得擅自加入 Guard。

### 3.1 上层与应用组合

| 来源             | 目标                                        | 状态   | 依据 / 说明                                                            |
| ---------------- | ------------------------------------------- | ------ | ---------------------------------------------------------------------- |
| `routes/`        | Feature 公开入口 `features/<name>/index.ts` | 允许   | 依赖图 `routes -> Feature public interfaces`；实际 login/register 使用 |
| `routes/`        | Feature 内部文件                            | 禁止   | 跨 Feature 不得深层导入；路由只能组合公开入口                          |
| `routes/`        | `app/layouts/`                              | 允许   | 项目结构规范允许路由接入复杂 Layout                                    |
| `routes/`        | `app/providers/`                            | 允许   | root route 负责应用组合；实际 `__root` 使用                            |
| `routes/`        | `integrations/*`                            | 待决策 | 依赖图只画应用组合入口，没有明确所有 route 文件可直接依赖 integrations |
| `router.tsx`     | `integrations/query`                        | 允许   | Router entry 注入 QueryClient，属于应用组合                            |
| `app/`           | Feature 公开入口                            | 禁止   | D-5.5-04：Feature 由 routes 组合，app 不承载业务入口                   |
| `app/`           | Feature 内部文件                            | 禁止   | 同上；更不允许深层依赖                                                 |
| `app/`           | `components/ui/`                            | 允许   | 应用级 Layout 可以使用基础 UI；实际 `AuthLayout` 使用 Card             |
| `app/layouts/`   | `integrations/i18n`、`integrations/theme`   | 允许   | D-5.5-01：仅 Layout 可使用 i18n/theme，不外扩到所有 app 模块           |
| `app/` 其他模块  | `integrations/*`                            | 待决策 | 不把 Layout 的例外扩大为通用 app -> integrations 规则                  |
| `app/providers/` | `integrations/*`                            | 允许   | 项目结构规范明确 Provider 组合使用 integrations                        |
| `app/providers/` | Feature                                     | 禁止   | D-5.5-04：app 不导入 Feature                                           |
| `app/providers/` | `routes/`                                   | 待决策 | Provider 职责不应承载路由，但 Stage 2 没有逐字禁止该边                 |

### 3.2 Feature

| 来源           | 目标                                      | 状态           | 依据 / 说明                                                  |
| -------------- | ----------------------------------------- | -------------- | ------------------------------------------------------------ |
| `features/<a>` | 自身内部文件（相对或 `#/features/a/...`） | 允许           | 同 Feature 内部正常引用；Guard 不得一刀切                    |
| `features/<a>` | `features/<b>/index.ts`                   | 允许（有条件） | 模块边界规范允许通过公开接口协作；不是默认方式，优先上层组合 |
| `features/<a>` | `features/<b>/` 内部文件                  | 禁止           | 跨 Feature 深层导入                                          |
| `features/<a>` | `components/ui/`                          | 允许           | Feature 可以依赖基础 UI                                      |
| `features/<a>` | `components/shared/`                      | 允许           | Feature 可以依赖跨业务共享 UI                                |
| `features/<a>` | `hooks/`                                  | 允许           | 依赖图明确列出                                               |
| `features/<a>` | `lib/`                                    | 允许           | 依赖图明确列出                                               |
| `features/<a>` | `integrations/api/`                       | 允许           | 依赖图明确列出                                               |
| `features/<a>` | `integrations/query/`                     | 允许           | 依赖图明确列出                                               |
| `features/<a>` | `integrations/auth/`（若存在）            | 允许           | 依赖图明确列为可选                                           |
| `features/<a>` | `integrations/i18n/use-locale`            | 允许           | D-5.5-02：Feature 可以使用 i18n 文档化公开 Hook              |     | `features/<a>` | `integrations/theme/` | 禁止（暂缓） | D-5.5-02：暂不默认允许；出现真实需求后单独决策 |
| `features/<a>` | `routes/`                                 | 禁止           | 依赖图只允许 routes -> Feature 公开入口，反向不成立          |
| `features/<a>` | `app/`                                    | 禁止           | 项目结构规范明确 Feature / 组件不得反向依赖 app              |

### 3.3 基础层与 Integrations

| 来源                 | 目标                                              | 状态   | 依据 / 说明                                                               |
| -------------------- | ------------------------------------------------- | ------ | ------------------------------------------------------------------------- |
| `components/ui/`     | Feature                                           | 禁止   | 明确禁止依赖业务 Feature                                                  |
| `components/ui/`     | `lib/`                                            | 允许   | D-5.5-06：基础 UI 可以使用纯工具；当前实际使用 `lib/utils`                |
| `components/ui/`     | `integrations/`                                   | 待决策 | Stage 2 只明确禁止 Feature、领域类型和业务 API，没有明确所有 integrations |
| `components/ui/`     | `components/shared/`                              | 待决策 | 没有明确说明                                                              |
| `components/ui/`     | `hooks/`                                          | 待决策 | 没有明确说明                                                              |
| `components/shared/` | Feature                                           | 禁止   | 明确禁止依赖业务 Feature                                                  |
| `components/shared/` | `components/ui/`、`lib/`                          | 允许   | 依赖图明确列出                                                            |
| `components/shared/` | `integrations/`                                   | 禁止   | D-5.5-03：Shared 通过 props 接收外部状态，不依赖 integrations             |
| `components/shared/` | `hooks/`                                          | 待决策 | 没有明确说明                                                              |
| `hooks/`             | Feature                                           | 禁止   | 基础层不得依赖具体业务 Feature                                            |
| `hooks/`             | `integrations/`、`components/`、`lib/`            | 待决策 | Stage 2 只定义职责，没有完整边表                                          |
| `lib/`               | Feature                                           | 禁止   | 明确禁止基础层依赖业务 Feature                                            |
| `lib/`               | `components/`、`integrations/`、`routes/`、`app/` | 待决策 | “纯工具”职责意味着不应依赖，但 Stage 2 没有逐项写明                       |
| `integrations/`      | Feature                                           | 禁止   | 明确禁止；`integrations/api` 不得依赖 `features/auth`                     |
| `integrations/`      | `routes/`                                         | 禁止   | 基础设施不得导入 React 页面/路由 UI；`module-boundaries.md` §3            |
| `integrations/`      | `app/`                                            | 待决策 | Stage 2 没有逐字禁止 integrations -> app；先不加入禁止规则                |
| `integrations/`      | `components/`                                     | 待决策 | 没有明确列出；当前无此依赖                                                |
| `integrations/`      | `lib/`、低层 integration contracts                | 允许   | 依赖图明确列出                                                            |

### 3.4 已确认的当前边

以下当前边已在 Stage 5.5.2.1 基线中确认，必须作为正向 fixture 保留：

1. `app/layouts -> integrations/i18n`、`app/layouts -> integrations/theme`（D-5.5-01，仅限 Layout）。
2. `components/ui -> lib/utils`（D-5.5-06）。
3. `routes/__root -> app/providers`、`routes/_public/route -> app/layouts`（项目结构规范允许）。
4. `router.tsx -> integrations/query`（Router entry 应用组合）。

Guard 配置必须为这些边保留合法路径，不能因为 Stage 2 依赖图没有逐一画出箭头就误报。

## 4. Feature 公开入口规则

### 4.1 公开入口定义

Feature 的公开入口是：

```text
src/features/<feature>/index.ts
```

默认只在确有外部消费者时创建；不得为了结构完整创建空入口。

### 4.2 跨 Feature 访问

- 跨 Feature 只能通过目标 Feature 的 `index.ts` 公开入口。
- 不得导入 `features/<other>/components`、`pages`、`hooks`、`schemas`、`types`、`utils` 等内部路径。
- Feature 间公开接口协作不是默认方案；优先由 Route / App 组合。评审需要说明为什么上层组合不足。

### 4.3 同 Feature 内部

- 同 Feature 内部允许相对路径导入。
- 同 Feature 内部允许通过 `#/features/<self>/...` 导入自身文件；这是结构上合法的边界内引用，是否统一使用相对路径属于命名风格问题，不属于 Architecture Guard 的禁止项。
- Guard 必须根据“导入方 Feature”和“被导入方 Feature”比较，而不是单纯禁止 `#/features/*/...` 字符串。

### 4.4 相对路径跨 Feature

- 跨 Feature 使用相对路径时，同样先解析到目标文件，再判断目标属于哪个 Feature。
- 例如 `features/a` 中的 `../../b/components/foo` 仍属于跨 Feature 深层导入，应禁止。
- 相对路径到另一个 Feature 的 `index.ts` 属于公开入口依赖；Stage 2 已确认有条件允许，Guard 应按公开入口处理，而不是因为使用相对路径就判违规。路径风格仍应遵循 `naming-and-imports.md` 的 SHOULD 规则。

### 4.5 `#/features/<feature>` 与深层路径

必须按解析结果区分：

- `#/features/a` → `src/features/a/index.ts`：公开入口。
- `#/features/a/pages/login-page` → 内部文件：跨 Feature 时禁止。
- `#/features/a/index`：解析后仍是公开入口文件；它不构成跨 Feature 深层依赖。是否优先写 `#/features/a` 属于导入风格问题，按命名规范处理，不作为 Architecture Guard 的禁止项。

### 4.6 Export 转发

`export { ... } from`、`export * from` 与 `import` 一样建立模块依赖。

- 跨 Feature 的 export 深层转发必须禁止。
- 公开入口 re-export 自身内部文件属于同 Feature 内部依赖，允许。
- Guard 必须覆盖 `ExportNamedDeclaration` 和 `ExportAllDeclaration`，不能只检查 `import`。

## 5. 路径解析策略

### 5.1 主策略

优先使用 **解析后的目标路径**，而不是 import 字符串前缀：

1. 使用 `eslint-plugin-import-x` 的 `import/no-restricted-paths`。
2. 依赖现有 `eslint-import-resolver-typescript` 和 `tsconfig.json` 的 `#/* -> ./src/*` 路径映射。
3. 每个 zone 的 `target` 是导入方文件目录，`from` 是被解析后的目标目录。
4. 使用 `except` 允许同 Feature 自身目录和目标 Feature 的公开 `index.ts`。
5. 相对路径与 `#/` 别名都先解析到绝对文件路径，再做模块归属判断。

当前配置已具备解析基础：

- `settings['import-x/resolver'] = { typescript: { project: './tsconfig.json' } }`
- `settings['import-x/parsers']` 包含 TypeScript parser
- `tsconfig.json` 的 `paths` 为 `#/* -> ./src/*`
- `eslint-plugin-import-x` 实际版本为 `4.19.0`

> 规则命名：插件原生规则名是 `import-x/no-restricted-paths`；当前项目通过 `@tanstack/eslint-config` 将插件注册为 `import` 命名空间，因此配置中应使用 `import/no-restricted-paths`。规则名必须以 `eslint --print-config` 显示的实际命名空间为准。

### 5.2 `no-restricted-paths` 的能力边界

该规则适合做路径边界，但不是“架构正确性”的完整证明：

- 它只检查导入/重导出/字面量动态导入的目标路径，不验证公开入口是否设计合理、是否为空、是否导出了正确的公开接口。
- 当 `from` 使用 Glob 时，`except` 也必须使用 Glob；不能把普通目录路径和 Glob 混用。实施时必须逐 zone 验证。
- 如果 resolver 无法解析某个 import，规则不会把它当作“成功匹配的违规导入”报告。`#/` 别名、相对路径、`index.ts` 解析必须通过 fixture 验证，不能只看配置是否存在。
- 它不能代替代码评审判断 Feature 边界是否合理、组件是否真的无业务语义。

### 5.3 为什么不只用 `no-restricted-imports`

`no-restricted-imports` 匹配的是源码中的 import 字符串：

- 能禁止 `#/features/*/**` 这类别名深层导入。
- 不能可靠判断相对路径解析后的模块归属。
- 无法自然区分“当前 Feature 自己的深层导入”和“其他 Feature 的深层导入”。
- 容易与 `import/no-restricted-paths` 形成两套重复规则。

因此：

- **`import/no-restricted-paths` 作为主规则**。
- `no-restricted-imports` 只在需要额外的 specifier 级策略时使用，例如明确禁止 `#/features/a/index` 这种写法；当前不作为默认方案。

### 5.4 声明冲突处理

如果 `import/no-restricted-paths` 的 `except` glob 在 `#/` 别名解析下表现不可靠，实施阶段可以：

1. 先用 fixture 验证 `except` 对 `index.ts`、同 Feature 目录和相对路径的行为。
2. 若无法表达，再增加一个窄范围的 `no-restricted-imports` 仅负责 specifier 级规则。
3. 不引入完整依赖图框架。

### 5.5 Zone 规则映射（设计）

以下是规则意图，不是最终 ESLint 配置。每个 zone 仍需结合目录和 Glob 规则做 fixture 验证。

| 检查对象             | 禁止导入目标                                       | 允许例外                                                  | 状态                                     |
| -------------------- | -------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------- |
| `routes/`            | Feature 内部文件                                   | Feature 根入口 `index.ts`；`app/layouts`、`app/providers` | 禁止深层；公开入口/应用组合允许          |
| Feature A            | 其他 Feature 内部文件                              | 自身目录；其他 Feature 根入口 `index.ts`                  | 允许公开协作，禁止深层                   |
| `integrations/`      | Feature                                            | 无                                                        | 禁止                                     |
| `components/ui/`     | Feature                                            | 无                                                        | 禁止                                     |
| `components/shared/` | Feature、integrations                              | 无（shared 通过 props 接收状态）                          | 禁止                                     |
| `app/`               | Feature                                            | 无                                                        | 禁止                                     |
| Feature A            | `integrations/i18n` 中 `use-locale` 之外的内部文件 | `use-locale`                                              | 第一版禁止除公开 Hook 外的 i18n 内部路径 |
| Feature A            | `integrations/theme`                               | 无（暂缓）                                                | 默认禁止，出现真实需求后单独决策         |
| `integrations/`      | `routes/`                                          | 无                                                        | 禁止                                     |
| `integrations/`      | `app/`                                             | 无                                                        | 待决策，不加入第一版规则                 |

已确认允许、不得作为 zone 禁止目标的边：

- `app/layouts -> integrations/i18n`、`app/layouts -> integrations/theme`（仅 Layout）。
- `Feature -> integrations/i18n/use-locale`（i18n 文档化公开 Hook；其他 i18n 内部文件不作为公开接口）。
- `components/ui -> lib`。
- `routes` / Feature -> 目标 Feature 的公开 `index.ts`。

注意：

- `Feature A -> Feature B/index.ts` 是允许的公开入口协作，不是“禁止跨 Feature 全部导入”。
- `Feature A -> Feature A/...` 属于同 Feature 内部，必须通过 `except` 保留。
- `#/features/a/index` 解析为公开入口；是否优先写 `#/features/a` 属于风格，不是边界违规。
- `from` 为 Glob 时，`except` 也必须使用 Glob，不能混用普通目录路径。

#### Feature Zone 的具体生成策略

对每个 `src/features/<feature>` 生成一个 zone：

```text
target: ./src/features/<feature>
from:   ./src/features/*/**
except:
  - ./src/features/<feature>/**
  - ./src/features/*/index.ts
```

- `except` 中第二个模式必须是**Feature 根目录的 `index.ts`**，不能写成 `**/index.ts`。后者会错误地允许 `features/projects/components/index.ts` 等内部 barrel。
- 自身目录例外允许同 Feature 相对路径和自身深层别名。
- 其他 Feature 根入口允许跨 Feature 公开协作；其他 Feature 内部文件仍然命中禁止规则。
- 新增 Feature 时，从 `src/features/*` 目录生成 zone，避免手工遗漏。

routes 的公开入口 zone：

```text
target: ./src/routes
from:   ./src/features/*/**
except: ./src/features/*/index.ts
```

该 zone 允许 routes 导入 Feature 根入口，禁止 Feature 内部路径；`except` 的 `*` 只匹配 `<feature>/index.ts`，不会匹配 `<feature>/components/index.ts`。

i18n / theme 的补充 zone：

```text
Feature -> integrations/i18n:
  target: ./src/features
  from:   ./src/integrations/i18n
  except: ./use-locale.ts

Feature -> integrations/theme:
  target: ./src/features
  from:   ./src/integrations/theme
  # 无 except：Feature 默认不得导入 theme
```

`except` 必须精确到 `use-locale.ts`；不能用 `**/use-locale.ts` 或整个 `i18n` 目录，否则会把内部文件误当成公开接口。这里 `from` 使用目录形式而不是 Glob，因此 `except` 使用相对于 `from` 的 `./use-locale.ts`；若未来把 `from` 改成 Glob，`except` 也必须同步改成 Glob（例如 `use-locale.{ts,tsx}`）。API、Query、Auth 尚未定义公开子路径，第一版不添加对应内部 path zone；该覆盖缺口必须记录为人工审查项。

#### App/Layout 的具体处理

当前 `src/app` 只有 `layouts` 和 `providers`：

- `app/layouts -> integrations/i18n`、`integrations/theme`：按 D-5.5-01 允许。
- `app/providers -> integrations/*`：按项目结构规范允许。
- `app/layouts -> integrations/*`（i18n/theme 之外）：**未被 Stage 2 或基线明确允许，标为待决策**；第一版不把它写成禁止规则，也不把它写成允许规则。
- 其他未来 App 模块 -> integrations：同样未被明确批准；第一版不为它们配置规则，仍需人工审查。

`no-restricted-paths` 是禁止清单，不是全局 allowlist。仅添加一条“允许 Layout 使用 i18n/theme”的记录不会自动阻止其他 App 模块使用 integrations；只有配置了对应 zone 才会阻断。因此第一版必须明确：

- 已自动阻断的边：本文档 Zone 表中标记为“禁止”的边。
- 明确允许的边：`app/layouts -> i18n/theme`、`app/providers -> integrations`、Feature -> `i18n/use-locale` 等。
- 仍需人工审查的边：13.2 中的待决策边，包括其他 App 模块 -> integrations。

不能把“矩阵里有一条允许关系”描述成“所有其他 App 模块已被自动禁止”。

### 5.6 Integration 公开接口边界

Stage 2 只定义了模块级依赖，没有为所有 integration 子目录定义正式公开入口。当前不创建新 barrel，也不把任意深层文件自动认定为公开接口。可确认的公开路径如下：

| 路径                                      | 角色                        | 允许的消费者                 | 当前处理                                                      |
| ----------------------------------------- | --------------------------- | ---------------------------- | ------------------------------------------------------------- |
| `#/integrations/i18n/use-locale`          | 文档化的 Locale Hook        | Feature、app/layouts         | 作为 i18n 的公开 Hook；第一版对 Feature 仅允许该 i18n 路径    |
| `#/integrations/i18n/i18n.ts`             | i18next 初始化/语言常量     | 应用初始化/测试              | i18n 内部实现，不作为 Feature 公开接口                        |
| `#/integrations/i18n/locale-context.ts`   | Locale Context              | Provider/Hook 内部           | i18n 内部实现，不作为 Feature 公开接口                        |
| `#/integrations/i18n/locale-provider.tsx` | Locale Provider             | `app/providers`              | 应用组装使用，不作为 Feature 接口                             |
| `#/integrations/i18n/locales/**`          | 语言资源                    | i18n 内部/测试               | 基础设施资源，不作为 Feature 接口                             |
| `#/integrations/theme/use-theme`          | 文档化的 Theme Hook         | `app/layouts`                | 允许 Layout；Feature 默认禁止（D-5.5-02b）                    |
| `#/integrations/theme/theme-context.ts`   | Theme Context               | Provider/Hook 内部           | 内部实现                                                      |
| `#/integrations/theme/theme-provider.tsx` | Theme Provider              | `app/providers`              | 应用组装使用                                                  |
| `#/integrations/api/generated/**`         | Orval 生成的 API 函数与类型 | Feature                      | 生成 API 表面；第一版保持模块级允许，不对内部子路径做额外限制 |
| `#/integrations/api/axios-instance.ts`    | 手写 Axios 实例             | integrations 内部            | 传输内部实现，不应被 Feature 直接使用；第一版人工审查         |
| `#/integrations/api/orval-mutator.ts`     | Orval mutator               | 生成代码/集成内部            | 传输内部实现，不应被 Feature 直接使用；第一版人工审查         |
| `#/integrations/api/api-error.ts`         | 错误归一化类型/辅助函数     | API 层/未来 Feature 错误映射 | 暂无 Feature 消费者；是否作为 Feature 公开错误合同待后续确认  |
| `#/integrations/query/query-client.ts`    | QueryClient 单例            | Router entry                 | 应用组合使用；Feature 应通过 Router Context/Query Hook 使用   |
| `#/integrations/query/query-provider.tsx` | Query Provider              | `app/providers`              | 应用组装使用                                                  |
| `#/integrations/auth/*`（未来）           | 凭据/会话适配               | Router/API/Feature（待设计） | 当前无代码；公开接口未定义                                    |

结论：

- 第一版强制 **Feature -> i18n 仅 `use-locale`**，因为这是文档中唯一明确的 i18n 公共 Hook。
- Feature -> theme 默认整体禁止；`app/layouts -> use-theme` 是应用级例外。
- API、Query、Auth 的 integration 子路径尚无正式公开入口定义；第一版只做模块级方向检查，不声称已经限制其内部子路径。后续需要真实消费者时，必须先明确公开路径，不能靠深层导入形成隐式合同。
- 不创建新 `index.ts` 或 barrel 来“补齐”公开接口。

## 6. ESLint 规则能力评估

`import/no-restricted-paths` 的实现使用 import-x 的 `moduleVisitor` 和解析器（本地依赖源码已核对），不是只按字符串匹配。能力评估如下：

| 场景                 | 评估                  | 实现方式                           | 限制 / 待验证                                     |
| -------------------- | --------------------- | ---------------------------------- | ------------------------------------------------- |
| `#/` 别名            | 支持                  | import-x resolver + tsconfig paths | 需用 fixture 验证 `target/from/except` 与别名组合 |
| 相对路径             | 支持                  | resolver 解析到绝对路径            | 需验证跨 Feature 相对路径                         |
| 跨 Feature 深层导入  | 支持                  | 每个 Feature 的 target/from zone   | 需为每个 Feature 生成 zone；验证响应消息          |
| 同 Feature 内部导入  | 支持                  | `except` 自身 Feature 目录         | 验证相对路径和自身别名均不误报                    |
| `import type`        | 支持                  | AST 的 `ImportDeclaration`         | 需 fixture；type-only 仍是 ImportDeclaration      |
| `export ... from`    | 支持                  | `ExportNamedDeclaration`           | 需 fixture                                        |
| `export * from`      | 支持                  | `ExportAllDeclaration`             | 需 fixture                                        |
| 字符串字面量动态导入 | 支持                  | `ImportExpression` / `Import` call | 需 fixture；非字面量不会进入判断                  |
| 非字面量动态导入     | 不支持自动判断        | 规则无法静态解析目标               | 已确认：人工审查，不声称 Guard 覆盖               |
| `require()`          | 支持（commonjs 模式） | `CallExpression`                   | 当前项目以 ESM 为主，仍可覆盖                     |
| 测试文件             | 不检查（第一版排除）  | ESLint ignores / files             | D-5.5-07：不参与生产模块边界检查                  |
| 生成文件             | 不检查                | 现有 ESLint ignores                | 生成目录和 route tree 不纳入 Guard                |
| 无法解析的 import    | 不报告                | resolver 失败时 rule 跳过          | 必须用 fixture 验证，不能把“无报错”当成合法       |

结论：

- 对于 Stage 2 已明确的模块方向、跨 Feature 深层导入和同 Feature 内部导入，`import/no-restricted-paths` 足够表达。
- 不需要为了这些规则引入 `eslint-plugin-boundaries`、dependency-cruiser 或自研 TS 扫描器。
- `no-restricted-paths` 不能验证公开入口内容、不能处理无法解析的 import，也不能自动判断非字面量动态导入；这些限制必须在实现和验收中明确记录。
- 第一版唯一需要额外人工处理的是**非字面量动态导入**；它不应被伪装成“已自动检查”。

## 7. 是否需要独立检查脚本

**第一版不需要独立 TypeScript Compiler API 脚本。**

理由：

- Stage 2 的明确约束可以由现有的 `import/no-restricted-paths` 表达。
- 独立脚本会重复解析路径、重复维护规则，并增加与 ESLint 结果不一致的风险。
- 当前 `pnpm lint` 已接入 `pnpm check`，Guard 放进 ESLint 后自然进入主检查流程。

只有在以下情况才评估轻量脚本：

1. 需要检查非字面量动态导入，而 ESLint 规则无法表达。
2. 需要检查“公开入口必须存在且非空”等不是 import 边的结构不变量。
3. `no-restricted-paths` 的 `except` 行为经 fixture 验证无法满足同 Feature/public entry 规则。

即使增加脚本，也只维护一套规则来源：脚本读取同一份模块/Feature 定义，或直接调用 ESLint API，不复制矩阵。

### 7.1 关于 `check:architecture`

按 Stage 5.5.2.1 基线，**不新增独立检查命令**：

- Guard 放进主 ESLint 配置后，`pnpm lint` / `pnpm check` 已经是架构门禁。
- 如果未来出现 ESLint 无法表达的不变量，再增加 `check:architecture`，让该命令承担真实且唯一的检查。
- 当前不维护第二套规则来源。

## 8. 类型导入、重导出和动态导入

| 场景                    | 是否应受边界检查 | 设计                                                |
| ----------------------- | ---------------- | --------------------------------------------------- |
| `import type`           | 是               | 与普通 import 相同；目标属于其他 Feature 内部时禁止 |
| `export { ... } from`   | 是               | 与 import 相同；跨 Feature 深层转发禁止             |
| `export * from`         | 是               | 与 import 相同；公开入口自身 re-export 允许         |
| 字面量 `import('./x')`  | 是               | `no-restricted-paths` 能解析字面量；应覆盖          |
| 非字面量 `import(path)` | 否（默认）       | 无法静态判断；第一版人工审查，不自动禁止            |
| `require('./x')`        | 是               | import-x 支持 commonjs 模式；当前项目以 ESM 为主    |

### 8.1 非字面量动态导入

Stage 2 没有规定非字面量动态导入必须禁止。Stage 5.5.2.1 已确认：

- 第一版 Guard 不把它算作违规，也不声称已覆盖。
- 在评审清单中要求人工确认其目标模块。
- 如果团队希望完全禁止，另立规则（例如 `no-restricted-syntax`），不要偷偷塞进边界规则。

## 9. 生成文件与测试文件处理策略

### 9.1 生成文件

不参与 Guard：

- `src/routeTree.gen.ts`
- `src/integrations/api/generated/**`

理由：

- 由生成器维护，禁止手工修改。
- 生成代码内部导入不属于手写架构决策。
- 当前 ESLint ignores 已覆盖这些路径。

### 9.2 测试文件

按 Stage 5.5.2.1 基线，第一版 **不把测试文件纳入 Architecture Guard**：

- 测试需要访问被测模块内部，可能合法地导入深层文件。
- 测试代码不进入生产 bundle，不构成运行时架构依赖。
- 统一排除 `**/*.test.ts` / `**/*.test.tsx`，避免误报。
- 实现方式必须是 Flat Config 的文件级覆盖：只对测试文件关闭 `import/no-restricted-paths`，不要把测试文件加入全局 `ignores`。测试文件仍须接受其他 ESLint 规则。
- 设计意图示例（不是当前配置）：

  ```js
  {
    files: ['src/**/*.test.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': 'off',
    },
  }
  ```

- 如果未来要把测试也纳入边界检查，应单独决策，并为测试提供明确例外，而不是直接打开规则。

### 9.3 扫描范围

第一版扫描：

```text
src/**/*.{ts,tsx}
```

排除：

- `src/routeTree.gen.ts`
- `src/integrations/api/generated/**`
- `**/*.test.ts`
- `**/*.test.tsx`
- 生成物、构建输出、依赖目录（沿用现有 ignores）

测试文件的排除只针对 Architecture Guard 规则，不是从整个 ESLint 检查中移除；实现时应使用文件级规则覆盖，其他规则继续执行。

## 10. 例外机制

- 同 Feature 自身目录：通过 zone `except` 允许，不需要逐文件禁用。
- 目标 Feature 的公开 `index.ts`：通过 `except` 允许。
- 测试文件：按类别排除，不做逐文件例外。
- 生成文件：由现有 ignores 排除。
- 其他例外：必须在架构配置中显式登记，写明原因、范围、清理条件；不得使用大范围 `eslint-disable`。
- 如果必须在代码中使用局部 `eslint-disable-next-line`，必须说明原因并经过评审；这应是最后手段。

## 11. Guard 测试用例设计

测试阶段应在独立 fixture 目录运行，不能污染正常 `eslint .`、`tsc` 和构建。以下为设计用例，不在本次创建。

### 11.1 应通过

| 场景                                                                     | 预期                                    |
| ------------------------------------------------------------------------ | --------------------------------------- |
| `routes/login.tsx` 导入 `#/features/auth`                                | 无错误：公开入口                        |
| `features/auth/components/login-form.tsx` 导入 `../schemas/login-schema` | 无错误：同 Feature 内部                 |
| `features/auth` 导入 `#/features/auth/schemas/login-schema`              | 无错误：同 Feature 自身别名（架构允许） |
| `features/auth` 导入 `#/features/projects` 公开入口                      | 无错误：Stage 2 条件允许公开协作        |
| `features/auth` 导入 `#/components/ui/button`                            | 无错误：Feature -> 基础 UI              |
| `features/auth` 导入 `#/lib/utils`                                       | 无错误：Feature -> lib                  |
| `features/auth` 导入 `#/integrations/api/...`                            | 无错误：依赖图允许                      |
| `features/auth` 导入 `#/integrations/i18n/use-locale`                    | 无错误：D-5.5-02 允许 i18n 公开 Hook    |
| `app/layouts` 导入 `#/integrations/i18n/use-locale`                      | 无错误：D-5.5-01 允许 Layout 使用 i18n  |
| `app/layouts` 导入 `#/integrations/theme/use-theme`                      | 无错误：D-5.5-01 允许 Layout 使用 theme |
| `components/ui/button.tsx` 导入 `#/lib/utils`                            | 无错误：D-5.5-06 允许基础 UI 使用纯工具 |
| `app/providers` 导入 `#/integrations/query/query-provider`               | 无错误：Provider 组合                   |
| `routes/__root.tsx` 导入 `#/app/providers/app-providers`                 | 无错误：应用组合                        |
| `features/auth` 导入类型 `import type { X } from '#/features/auth'`      | 无错误：自身公开入口                    |
| `features/auth` 从自身公开入口 `export * from './pages/login-page'`      | 无错误：自身内部 re-export              |

### 11.2 应失败

| 场景                                                                                             | 预期错误                              |
| ------------------------------------------------------------------------------------------------ | ------------------------------------- |
| `routes/login.tsx` 导入 `#/features/auth/pages/login-page`                                       | 跨 Feature 深层导入                   |
| `src/features/auth/components/login-form.tsx` 导入 `#/features/projects/components/project-card` | 跨 Feature 深层导入                   |
| `src/features/auth/components/login-form.tsx` 导入 `../../projects/components/project-card`      | 跨 Feature 深层导入（按解析结果）     |
| `integrations/api` 导入 `#/features/auth`                                                        | integrations 反向依赖 Feature         |
| `integrations/api` 导入 `#/routes/_public/login`                                                 | integrations 依赖路由 UI              |
| `components/ui/button.tsx` 导入 `#/features/auth`                                                | 基础 UI 依赖业务 Feature              |
| `components/shared` 导入 `#/features/auth`                                                       | Shared 依赖业务 Feature               |
| `components/shared` 导入 `#/integrations/theme`                                                  | D-5.5-03：Shared 禁止依赖 integration |
| `app/layouts/auth-layout.tsx` 导入 `#/features/auth`                                             | D-5.5-04：app 禁止导入 Feature        |
| `features/auth` 导入 `#/app/layouts/auth-layout`                                                 | Feature 反向依赖 app                  |
| `features/auth` 导入 `#/routes/_public/login`                                                    | Feature 反向依赖 routes               |
| `features/auth` 导入 `#/integrations/theme/use-theme`                                            | D-5.5-02：theme 暂不默认允许          |
| `features/auth` 导入 `#/integrations/i18n/locale-context`                                        | i18n 内部文件不是公开 Hook            |
| `features/auth/index.ts` 导出 `#/features/projects` 内部文件                                     | 跨 Feature 深层转发                   |
| 跨 Feature 的 `import type` 指向内部文件                                                         | 类型导入同样违规                      |
| 跨 Feature 的字面量 `import('#/features/projects/internal')`                                     | 动态导入同样违规（若规则验证通过）    |

fixture 必须包含真实的导入方文件和目标文件。以 `src/features/auth/components/login-form.tsx` 为例，到 `src/features/projects/components/project-card.tsx` 的相对路径是 `../../projects/components/project-card`。如果目标文件不存在或 resolver 无法解析，`no-restricted-paths` 会跳过该 import，测试就会变成假阳性；因此测试必须断言目标规则实际报错，而不只是运行成功。

### 11.3 暂不作为违规

以下关系仍未在 Stage 2 或 Stage 5.5.2.1 基线中明确，第一版 Guard 不得写成失败用例：

- `integrations/ -> app/`（但不包括 `integrations -> routes`，该边已禁止）。
- `app/providers/ -> routes/`。
- `components/ui/ -> integrations/`。
- `components/ui/ -> components/shared/`、`hooks/`。
- `components/shared/ -> hooks/`。
- `hooks/ -> integrations/`、`components/`、`lib/`。
- `lib/ -> components/`、`integrations/`、`routes/`、`app/`。
- `integrations/ -> components/`。
- `app/` 其他模块 -> `integrations/`（只有 `app/layouts -> i18n/theme` 是确认例外）。
- 非字面量动态导入：第一版继续人工审查，不自动判违规。
- 测试文件：第一版按类别排除，不作为失败用例。

### 11.4 测试实现建议

- 使用独立 fixture 目录和专属 ESLint 配置；正常 `eslint .` 不扫描 fixture。
- 正向用例断言 0 个目标规则错误。
- 反向用例逐个断言 `import/no-restricted-paths` 的错误消息和数量，不能只看 ESLint 进程退出码。
- fixture 中每个被导入目标必须真实存在；先验证 resolver 能解析，再断言边界错误，避免“无法解析导致规则跳过”的假阳性。
- 同时覆盖 `#/` 别名、相对路径、`import type`、`export from`、`export *`、字面量动态导入。
- 测试必须证明“规则会失败”，不能只证明“当前代码通过”。

## 12. 实施计划与风险

### 12.1 建议实施顺序

1. 以 Stage 5.5.2.1 已确认基线配置 Guard；未确认边不加入规则。
2. 将架构 zones 加入主 ESLint 配置，使用 `import/no-restricted-paths`。
3. 用 `src/features/*` 目录生成每 Feature 的 zone，避免新增 Feature 忘记配置。
4. 增加 Guard fixture 测试；先验证正向，再验证反向。
5. 运行 `pnpm lint` / `pnpm check`，修复误报。
6. 更新模块边界文档和 Stage 5.5 审计报告的状态。
7. 按基线不新增独立 `check:architecture`。

### 12.2 主要风险

| 风险                                                        | 影响                                 | 缓解                                                         |
| ----------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------ |
| `except` glob 与 `#/` 解析行为不确定                        | public entry/同 Feature 可能误报     | 实施前 fixture 验证，不能只看配置                            |
| 每 Feature zone 维护                                        | 新增 Feature 容易忘记                | 从目录生成 zones                                             |
| 测试文件深层导入                                            | 误报                                 | 只对测试文件关闭架构规则，不加入全局 ignores；其他 Lint 保留 |
| 非字面量动态导入                                            | 无法自动检测                         | 人工评审；不声称覆盖                                         |
| 跨 Feature 公开入口被误判为禁止                             | 误伤 Stage 2 允许的协作方式          | 用 public `index.ts` except；fixture 正向覆盖                |
| 未确认边（integrations -> app、app/providers -> routes 等） | 过早加入会造成误报或越权             | 不纳入第一版规则，保留 `待决策` 状态                         |
| 其他 App 模块 -> integrations 未自动覆盖                    | 可能被误认为全部 App 已受限          | 不声称全覆盖；未来 App 模块需新增 zone 或人工审查            |
| API / Query / Auth 的 integration 子路径未定义              | Feature 可能深层导入内部实现         | 第一版只做模块级检查；将其列为人工审查覆盖缺口               |
| i18n 公开路径只确认 `use-locale`                            | 未来需要其他 i18n 能力时必须显式扩展 | 先在 Integration 公开接口表中登记，再更新 zone，不靠深层导入 |

## 13. 决策基线与剩余待决策

### 13.1 Stage 5.5.2.1 已确认基线

| 编号      | 决策                                                                 | 已确认结果                                                         |
| --------- | -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| D-5.5-01  | `app/layouts` 是否允许导入 `integrations/i18n`、`integrations/theme` | 允许，但只限 Layout；不扩大为所有 app 模块可依赖所有 integrations  |
| D-5.5-02a | Feature 是否允许导入 `integrations/i18n`                             | 允许使用文档化公开 Hook `#/integrations/i18n/use-locale`           |
| D-5.5-02b | Feature 是否允许导入 `integrations/theme`                            | 暂不默认允许；出现真实需求后单独决策                               |
| D-5.5-03  | `components/shared` 是否允许导入 `integrations`                      | 禁止；Shared 通过 props 接收外部状态                               |
| D-5.5-04  | `app/` 是否允许导入 Feature                                          | 禁止；Feature 由 routes 组合                                       |
| D-5.5-05  | 跨 Feature 公开入口                                                  | Stage 2 已确认有条件允许；不是本阶段新增决策，Guard 只禁止深层导入 |
| D-5.5-06  | `components/ui -> lib`                                               | 允许；基础 UI 可以使用纯工具                                       |
| D-5.5-07  | 测试文件是否参与 Guard                                               | 第一版不参与生产模块边界检查                                       |
| D-5.5-08  | 非字面量动态导入                                                     | 第一版人工审查，不声称自动识别                                     |
| D-5.5-09  | 同 Feature 深层别名                                                  | 架构上允许；路径风格另行遵循导入规范，不是边界违规                 |
| D-5.5-10  | 是否新增独立检查命令                                                 | 不新增；Guard 直接接入现有 ESLint / `pnpm lint`                    |

说明：

- D-5.5-05、D-5.5-09、D-5.5-10 已在 Stage 2 或工具方案中确定，不再作为待用户决策。
- D-5.5-02 已按 i18n / theme 拆分；theme 的默认拒绝不是永久架构禁令，后续需求出现时单独评审。

### 13.2 仍未明确的架构边

以下边在 Stage 2 与 Stage 5.5.2.1 基线中仍没有明确依据。第一版 Guard 不为它们配置禁止规则，也不写成失败测试：

- `integrations/ -> app/`
- `app/providers/ -> routes/`
- `components/ui/ -> integrations/`
- `components/ui/ -> components/shared/`、`hooks/`
- `components/shared/ -> hooks/`
- `hooks/ -> integrations/`、`components/`、`lib/`
- `lib/ -> components/`、`integrations/`、`routes/`、`app/`
- `integrations/ -> components/`
- `app/` 非 Layout 模块 -> `integrations/`

这些边如果未来需要，应作为新的架构决策单独评审，不应在 Guard 实施时顺手确定。

## 14. 设计结论

- Stage 5.5.2.2 已完成实施前设计校验：Zone 生成策略、相对路径 fixture、Integration 公开路径、App/Layout 覆盖边界和测试文件覆盖方式均已补充。
- Stage 2 已明确的约束可以用现有 `import/no-restricted-paths` 表达，不需要大型框架或独立脚本。
- Stage 5.5.2.1 已确认的基线已纳入本设计：`app/layouts -> i18n/theme`、Feature -> `i18n/use-locale`、Shared 禁止 integrations、app 禁止 Feature、UI 允许 lib 等。
- 第一版 Guard 可以实施已确认的规则；13.2 中未明确的边不进入第一版规则，必须继续人工审查。
- 第一版不覆盖：测试文件（只关闭架构规则，不影响其他 Lint）、生成文件、非字面量动态导入，以及 API/Query/Auth 未定义的 integration 子路径。
- 不建议单独维护 `check:architecture`；Guard 进入 ESLint 后，`pnpm lint` / `pnpm check` 就是门禁。
- 设计已完成修订；经用户确认本修订稿后，可以进入 Guard 实施阶段。实施前仍需用真实 fixture 验证 `#/` 别名、相对路径、`except`、`import type`、导出和字面量动态导入，且测试必须断言目标规则实际报错。
