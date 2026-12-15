# 命名与导入规范

> 状态：Stage 5.1 规范；Stage 5.3 已完成代码整改
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：Stage 2 [命名规范](naming-conventions.md)、[项目结构规范](project-structure.md)、[模块边界规范](module-boundaries.md)
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为历史基线；Stage 5.2 已复核当前工作区，Stage 5.3 已完成代码整改；后续以实际工作区为准。

## 1. 适用范围

适用于 `src/` 下手写代码。生成文件不套用本规范。Stage 2 的命名基线继续有效，本文件补充导入规则与自动化约定，不重复 Stage 2 的全部内容。

## 2. 文件与目录命名

- MUST：普通源码文件和目录使用 `kebab-case`。
- MUST：React 组件文件使用 `kebab-case`，组件导出名称使用 PascalCase。
- MUST：Hook 文件使用 `use-` 前缀，例如 `use-project-detail.ts`。
- MUST：测试文件使用 `*.test.ts` / `*.test.tsx`，与被测模块对应。
- MUST：TanStack Router 特殊文件（`__root.tsx`、`route.tsx`、`index.tsx`、`$param`、`_layout` 等）服从路由约定，不套用普通命名规则。
- MUST：目录按业务名词或能力命名，不使用 `common/`、`misc/`、`helpers/` 作为兜底。

## 3. 符号命名

| 类型             | 规范                                           | 示例                                |
| ---------------- | ---------------------------------------------- | ----------------------------------- |
| 变量 / 函数      | camelCase                                      | `projectId`、`loadProject`          |
| React 组件       | PascalCase                                     | `ProjectDetailPage`                 |
| Hook             | `use` + camelCase                              | `useProjectDetail`                  |
| Type / Interface | PascalCase                                     | `ProjectSummary`                    |
| 常量             | camelCase；真正全局固定值可用 UPPER_SNAKE_CASE | `defaultPageSize`、`API_TIMEOUT_MS` |
| 布尔值           | 语义前缀 `is` / `has` / `can` / `should`       | `isPending`、`hasPermission`        |
| 事件回调         | `on` 前缀                                      | `onSubmit`、`onProjectChange`       |
| 事件处理函数     | `handle` 前缀                                  | `handleSubmit`                      |

- MUST NOT：给所有常量无差别使用全大写。
- MUST NOT：使用无意义缩写或 `data`、`info`、`item` 作为对外 API 名称。
- SHOULD：名称不重复所在模块已表达的信息。

## 4. 路径别名

- MUST：统一使用 `#/` 指向 `src/`。
- MUST NOT：新代码使用 `@/`。
- SHOULD：同一 Feature 内部或相邻文件使用相对路径；跨 Feature、跨目录使用 `#/`。
- MUST：新增别名或修改别名时同步核对 TypeScript、Vite、Vitest、ESLint、Shadcn 配置。

```ts
// 推荐
import { Button } from '#/components/ui/button'
import { useProjectDetail } from '#/features/projects'

// 推荐：同目录相对导入
import { formatStatus } from './format-status'

// 禁止
import { Button } from '@/components/ui/button'
```

## 5. 类型导入

- MUST：只导入类型时使用 `import type`。
- MUST：遵循 `@typescript-eslint/consistent-type-imports` 与 `import/consistent-type-specifier-style`。
- SHOULD：类型导入与值导入分开，保持可读性。

```ts
import type { ReactNode } from 'react'
import { useState } from 'react'
```

## 6. 导入分组与排序

- MUST：只使用一个主排序规则，不得同时启用 `import/order`、`sort-imports` 和其他排序插件。
- MUST：在启用排序规则前，先用 `eslint --print-config` 确认实际注册的插件命名空间。
- MUST：验证路径别名（`#/`）在该规则下能正确解析。
- SHOULD：排序规则先以 warn 级别试运行，测量 Lint 耗时和告警量，再决定是否升级为 error。

当前事实：

- 项目安装的是 `eslint-plugin-import-x@4.19.0`。
- `@tanstack/eslint-config` 将该插件注册为 `import` 命名空间，因此当前配置中的规则名是 `import/no-cycle`、`import/order` 等。
- 插件包原生规则名是 `import-x/no-cycle`、`import-x/order`；若未来更改命名空间，规则前缀必须同步修改。
- 当前 `import/order` 已启用（warn），`sort-imports` 保持关闭。

当前采用的方案：

1. 使用现有 `import` 命名空间启用 `import/order`。
2. 保持 `sort-imports` 关闭，避免重复职责。
3. Stage 5.2 已测量启用前后的 Lint 耗时和告警数量；Stage 5.3 已清零排序告警。

## 7. 导入分组建议

当前 `import/order` 的分组顺序：

1. Node / 第三方包
2. `#/` 别名导入
3. 相对导入
4. 类型导入（若规则要求独立分组）

组间空行由规则统一处理，不手工维护。不得为了排序而引入第二个排序插件。

## 8. Feature 公开入口

- MUST：跨 Feature 导入只能通过目标 Feature 的公开入口。
- MUST NOT：跨 Feature 深层导入内部文件。
- SHOULD：Feature 公开入口只在确有外部消费者时创建，不导出内部实现。
- MUST：不创建空的公开入口或空模块；`src/features/auth` 的公开入口已由 Stage 5.2 复核。
- Stage 5.2 已复核 `src/features/auth` 的公开入口、内部边界、深层导入和循环依赖，并启用 `import/no-cycle`。
- 跨 Feature 允许的公共入口：
  - `src/features/*/index.ts`
  - `src/features/account/*/index.ts`
  - `src/features/admin/*/index.ts`
- Route 额外允许的页面入口（仅用于 Route 加载 Feature 页面，其他 Feature 不得导入）：
  - `src/features/*/pages/index.ts`
  - `src/features/*/*/pages/index.ts`
- 页面 UI 与轻量路由配置/Query 能力应通过不同公共入口分离：
  - 登录、注册页面从 `#/features/auth/pages` 导入；认证守卫、Session 查询和退出 Mutation 从 `#/features/auth` 导入；
  - 用户管理页面从 `#/features/admin/users/pages` 导入；搜索常量、类型和 Query 能力从 `#/features/admin/users` 导入；
  - 会话管理页面从 `#/features/account/sessions/pages` 导入；搜索常量、摘要 Query 和格式化函数从 `#/features/account/sessions` 导入。
- 路由可按需从 Feature 公共入口或 `pages/index.ts` 导入页面，不得深层导入 `api/`、`components/`、`schemas/` 或页面内部文件。
- 其他 Feature 不得导入目标 Feature 的 `pages/index.ts`，只能使用其公共业务入口。

## 9. 重复与未使用导入

- MUST：不保留重复导入。
- MUST：不保留未使用导入；TypeScript `noUnusedLocals` 与 ESLint 规则共同约束。
- MUST：不使用仅为“看起来整齐”的全面 barrel re-export 隐藏依赖关系。

## 10. 自动化映射

| 规则         | 工具                          | 当前状态                                        |
| ------------ | ----------------------------- | ----------------------------------------------- |
| 类型导入     | ESLint                        | 已配置                                          |
| 重复导入     | `import/no-duplicates`        | 已配置                                          |
| 导入位置     | `import/first`                | 已配置                                          |
| 导入后空行   | `import/newline-after-import` | 已配置                                          |
| 排序         | `import/order`                | 已启用 `warn`；Stage 5.3 已清零                 |
| 循环依赖     | `import/no-cycle`             | 已启用 `error`；TS resolver                     |
| Feature 边界 | `import/no-restricted-paths`  | 已启用 `error`（Stage 5.5.3）；未明确边人工审查 |

## 11. 检查清单

- [ ] 文件名与目录名符合 kebab-case 或路由特殊约定。
- [ ] 符号命名符合上表。
- [ ] 使用 `#/`，没有 `@/`。
- [ ] 类型导入使用 `import type`。
- [ ] 没有重复或未使用导入。
- [ ] 没有同时启用多个排序规则。
- [ ] 跨 Feature 导入只走公开入口（有 Feature 时）。
