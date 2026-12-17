# 项目结构规范

> 对应决策：D-002
>
> 核心原则：以 Feature 作为业务代码归属单位
>
> 状态：规范基线 v1.1
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 目标结构

以下为逻辑目标结构。它用于决定新代码应放在哪里，不代表 Stage 2 必须一次性创建所有目录。目录仅在存在实际内容时创建，禁止为了“结构完整”而建立大量空目录。

```text
src/
├── routes/                   # TanStack Router 文件路由
├── features/                 # 业务模块
│   ├── auth/                 # 认证页面与认证用例（有实际代码时创建）
│   ├── projects/
│   ├── tasks/
│   └── members/
├── components/
│   ├── ui/                   # 基础 UI 原语 / Shadcn UI
│   └── shared/               # 跨业务复用的通用 UI
├── hooks/                    # 跨 Feature 的通用 Hook（严格控制）
├── integrations/
│   ├── api/                  # Axios 与 API 生成代码集成
│   ├── auth/                 # 可选：凭据读取/会话适配器与 Session 通知 Store（如需要）
│   ├── i18n/                 # i18next 初始化、Locale Store/Provider、语言资源
│   ├── query/                # QueryClient / Provider / 全局 Query 配置
│   └── theme/                # Theme Store/Provider、useTheme
├── lib/                      # 无业务依赖的纯工具
├── app/                      # 可选：应用级组装
│   ├── layouts/              # 公开区/认证区应用布局（实际需要时创建）
│   └── providers/            # 应用级 Provider 组合（AppProviders）
├── router.tsx
├── styles.css
└── routeTree.gen.ts          # 自动生成，禁止手工修改
```

`app/` 是否单独存在取决于应用级代码的实际规模。若只需少量 Provider，可以由现有入口文件承载，不要求为了结构形式创建目录。

### `app/layouts/` 与 Route Layout

- `routes/__root.tsx` 负责 Start 文档 Shell 与根路由内容装配，不等同于后台业务 Layout。
- `app/layouts/` 用于跨路由区域的应用级布局实现，例如公开区域外壳、认证后台主布局；只在确有共享布局实现需要时创建。
- `features/<feature>/` 中的布局只负责该业务域内部的页面结构，例如项目详情区域的 Tabs / Sidebar，不应承担全局后台布局。
- `routes/_authenticated/route.tsx` 负责认证区域路由守卫与将认证区 Layout 接入路由树；复杂 Layout 实现可从该文件导入 `app/layouts/` 的组件。
- 仅服务于某个布局的小型组合控件可以与其布局放在同一目录；一旦被第二个布局或 Feature 使用，再迁到 `components/shared/`（纯展示）或对应 Feature。
- `routes/_public/route.tsx` 同理负责公开区路由挂载，不应承载大量完整 UI 实现。

不要把所有 Layout 都放进 `app/layouts/`。只有跨多个路由、属于应用区域的布局才放这里。

### 认证 Feature 与认证基础设施

认证需要区分业务交互和底层凭据适配：

- `features/auth/`：登录/退出页面、认证交互、认证用例协调、认证领域相关 UI 与类型。它可以调用认证基础设施公开能力，但不承担 Axios 的底层拦截器实现。
- `integrations/auth/`（仅在实际需要时创建）：提供与 UI 无关的凭据读取/写入或认证会话适配接口，供 Axios 请求层和 Router 初始化层使用。具体采用哪种浏览器存储、Cookie 或刷新策略，留到认证专项阶段评估，不在本规范中预先决定。
- `integrations/api/` 不得直接导入 `features/auth/` 的组件或 Hook。若请求拦截器需要凭据，只能依赖低层、无 UI 的认证适配接口，避免形成 `integrations/api -> features/auth -> integrations/api` 循环。
- 后端仍是身份认证与权限校验的最终权威；前端状态只用于交互和导航体验。

## 2. 顶层目录归属

### `routes/`

只放路由定义和路由局部资源。业务页面由 Feature 提供。禁止把 `routes/` 变成所有页面组件的总目录。

### `features/`

每个目录代表一个清晰的业务能力边界。Feature 内部组织页面、组件、Hook、Schema、领域类型、查询封装和业务工具。模块边界按业务能力划分，不按技术文件类型把所有组件集中到全局目录。

### `components/ui/`

基础 UI 组件库，例如 Button、Dialog、Input、Select、Avatar 等可复用原语。

- 该目录不适用“抽取数量门槛”，基础 UI 原语可以直接位于这里。
- 可以包含无业务语义的可访问性、样式、交互封装。
- 禁止放入 ProjectCard、TaskStatusBadge（带领域规则）、MemberRoleEditor 等业务组件。
- 不得导入 Feature、领域类型或业务 API。

### `components/shared/`

仅放被多个业务区域真实复用，且不属于某一个 Feature 的通用组件。不能把“暂时找不到归属”的业务组件塞在这里。

组件如果包含明确业务概念、领域格式化或 Feature API，即使当前被多个页面使用，也应先判断它是否属于一个业务模块，再通过该模块公开接口复用。

### `hooks/`

只放跨多个 Feature 的通用 Hook，例如通用媒体查询或通用浏览器能力封装。只被一个 Feature 使用的 Hook 必须放在该 Feature 内。

基础设施 Hook 不放在这里。`useTheme`、`useLocale` 这类订阅基础设施 Zustand Store 的兼容 Hook 必须和对应基础设施放在一起，位于 `integrations/theme/` 或 `integrations/i18n/`。Store 定义也不能放在 `hooks/`。

### `integrations/api/`

负责 API 传输与生成代码的集成边界，包括 Axios 实例、拦截器、错误归一化、Orval 配置和生成产物。生成产物的细节目录由 API 契约阶段决定。

### `integrations/query/`

负责 QueryClient 创建、默认策略、Provider 和全局 Query 基础设施。具体业务 Query Options 不集中堆放到这里，而应归属对应 Feature，生成器产物除外。

### `integrations/i18n/`

负责 i18next 初始化、Locale Zustand Store、Locale Provider（初始化与启动门控）、`useLocale` Hook 和语言资源文件。不提供只包装 `useTranslation` 的一行 Hook；语言资源属于基础设施内容，不放入 `lib/`，Store 也不放入 `hooks/`。

### `integrations/theme/`

负责 Theme Zustand Store、Theme Provider（初始化与 DOM/媒体查询副作用同步）和 `useTheme` Hook。主题切换、持久化和 `theme-color` 同步属于基础设施，不放入 `lib/`。

### `app/providers/`

只负责应用级 Provider 的组合，例如 `AppProviders` 把 Theme、Locale、Query 等 Provider 按顺序包起来。具体 Provider 实现放在对应 `integrations/` 目录，Feature / 组件不得反向依赖 `app/`。

### `integrations/auth/`（可选）

仅当 Axios / Router 需要共享无 UI 的凭据或会话适配时建立。该层提供低层接口，并承载 Session 通知等无 UI 客户端状态 Store（`session-notice.ts`），不放登录页面、表单或业务交互。凭据存储和刷新策略由认证专项设计，不由目录规范预先指定。

### `lib/`

只允许无业务语义、可在不同业务场景复用的纯工具。判断标准：函数不能因为业务实体、业务状态或业务流程变化而改变。

例如通用 `clamp`、安全的字符串处理、通用日期底层工具可以考虑放入 `lib/`；`formatProjectStatus`、`getTaskProgress`、`canManageMember` 必须留在对应 Feature 或权限领域模块。

## 3. Feature 内部结构

Feature 按实际复杂度增量组织，允许使用下列目录，但不要求每个模块全部具备：

```text
features/projects/
├── api/             # 该 Feature 的 API 适配 / Query Options（非生成文件）
├── components/      # 项目业务组件
├── hooks/           # 项目业务 Hook
├── pages/           # 页面级实现
├── schemas/         # 表单或输入校验 Schema
├── types/           # 项目领域类型与 UI 类型
├── utils/           # 项目领域工具
└── index.ts         # 显式公开接口（存在跨模块消费者时）
```

目录规则：

- 仅当某类文件达到足以形成清晰边界的规模时再建立子目录。
- 简单 Feature 可以少量文件平铺在模块根目录，不强制套娃。
- `pages/` 放完整页面级组合；页面内局部组件不必为了形式拆到 `components/`。
- `components/` 放被该 Feature 多处使用或具有独立职责的业务组件。
- `api/` 放针对本 Feature 的 API 适配、Query Options 或 Mutation 编排，不复制生成代码。
- `types/` 放真正可复用的领域类型；一次性局部类型就近定义。
- `utils/` 放该 Feature 私有且有明确领域语义的工具。
- 不为了迎合目录模板而创建空目录或只有单个无意义 re-export 的文件。

## 4. 页面、组件与路由的放置规则

| 内容                         | 放置位置                                   |
| ---------------------------- | ------------------------------------------ |
| URL 与路由配置               | `routes/`                                  |
| 页面主体实现                 | 对应 `features/<name>/pages/` 或模块根目录 |
| Feature 专属业务组件         | `features/<name>/components/`              |
| 跨业务、无领域语义的通用组件 | `components/shared/`                       |
| 基础视觉与交互原语           | `components/ui/`                           |
| 单 Feature Hook              | `features/<name>/hooks/`                   |
| 跨 Feature 通用 Hook         | `hooks/`                                   |
| 单 Feature 表单 Schema       | `features/<name>/schemas/`                 |
| 单 Feature 领域工具          | `features/<name>/utils/`                   |
| 无业务语义纯工具             | `lib/`                                     |
| Axios 与 API 生成基础设施    | `integrations/api/`                        |
| QueryClient 与 Provider      | `integrations/query/`                      |
| i18n 初始化、Context、资源   | `integrations/i18n/`                       |
| 主题 Context、Provider、Hook | `integrations/theme/`                      |
| 应用级 Provider 组合         | `app/providers/`                           |

## 5. API DTO 与领域类型

- OpenAPI / Orval 生成的 DTO、请求参数和响应类型由生成器维护。
- 禁止为了“代码看起来更整齐”而在 Feature 中复制一份与生成 DTO 完全相同的接口类型。
- 若业务模型与后端传输模型不同，可以定义领域类型或 UI View Model，并通过明确的映射函数转换。
- UI 临时类型若只在一个组件或页面使用，应就近定义。
- 生成类型不能被当作领域规则的唯一载体；业务规则应由 Feature 自己表达。

## 6. Alias 规范

项目应收敛为一个主要源码别名，建议统一使用 `#/` 指向 `src/`，例如：

```ts
import { ProjectListPage } from '#/features/projects'
```

实施时必须同步核对：

- `tsconfig.json` 的 `paths`。
- Vite 的 resolve alias。
- `components.json` 的 Shadcn aliases。
- TanStack Router 文件生成与类型解析配置。
- Vitest、ESLint、脚本及编辑器相关解析配置。

禁止 `@/` 与 `#/` 在新代码中混用。删除旧别名前必须先检索全仓库并确认所有工具链均已迁移，避免只改 TypeScript 而导致测试或构建失败。

## 7. 不允许的目录演化

- 不允许把业务组件放入 `components/ui/` 以规避 Feature 边界。
- 不允许把无法确定归属的业务能力放进 `components/shared/`、`hooks/` 或 `lib/`。
- 不允许创建 `common/`、`misc/`、`helpers/` 等无明确职责的兜底目录。
- 不允许建立跨 Feature 的万能 `services/` 并把各业务 API 和规则集中到其中。
- 不允许把路由文件、API DTO、表单 Schema 和页面组件全部放在同一平铺目录中，导致职责无法辨识。
- 不允许仅为满足目录示意图而创建空目录。

## 8. 新建文件前的归属判断

按顺序回答：

1. 这个文件是否定义 URL 或路由生命周期？是则放 `routes/`。
2. 是否包含某个业务域的概念或规则？是则放对应 Feature。
3. 是否为基础 UI 原语？是则放 `components/ui/`。
4. 是否无业务语义且被多个业务复用？组件放 `components/shared/`，Hook 放 `hooks/`，纯工具放 `lib/`。
5. 是否属于技术基础设施？放 `integrations/`。
6. 若仍无法判断，不要先塞入全局目录，应先明确业务边界和责任归属。

## 9. 官方参考

- [TanStack Router — File-Based Routing](https://tanstack.com/router/latest/docs/routing/file-based-routing)
- [Shadcn UI — Components](https://ui.shadcn.com/docs/components)
