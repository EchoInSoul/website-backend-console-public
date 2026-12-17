# Zustand 跨页面客户端状态管理接入与迁移实施计划

> 文档类型：实施计划（已实施）
>
> 目标项目：E:\full-stack\console
>
> 基线分支：development
>
> 基线提交：9d543ff
>
> 基线说明：`9d543ff` 为计划创建时 HEAD；2026-12-17 复查时工作区存在与本次无关的未提交/未跟踪改动。实施阶段 0 必须重新确认实际基线，避免混入其他计划的变更。
>
> 基线日期：2026-12-16
>
> 计划版本：v1.1（2026-12-17 审查修订）
>
> 实施状态：已实施（2026-12-17）；`pnpm typecheck`、`pnpm test`（85 个测试文件 / 604 个测试）、`pnpm api:check`、`pnpm build` 及改动文件 lint / Prettier 检查通过；全量 `pnpm check` / `pnpm check:full` 的 format 与 lint 步骤受工作区无关临时目录影响未能完整执行。
>
> 规范基线：[状态管理规范](../standards/state-management.md)、[前端总体架构](../architecture/frontend-architecture.md)、[代码组织与测试规范](../standards/code-organization.md)、[测试规范](../standards/testing.md)

---

## 1. 背景、目标与规范准入

### 1.1 当前跨页面客户端状态的实现方式

当前项目已经形成较清晰的状态分层：

- 服务端数据由 TanStack Query 管理。
- 路径参数、分页、筛选、排序由 TanStack Router Search Params 管理。
- 表单由 `react-hook-form` + `zod` 管理。
- 页面弹窗、表格选择、组件交互等由 React 本地 state 管理。
- 跨页面客户端状态目前分散在以下实现中：

| 状态                 | 当前实现                                                                                                     | 主要消费者                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 主题                 | `ThemeProvider` + `ThemeContext` + `useState` + `localStorage` + `matchMedia`                                | `app-providers.tsx`、`theme-toggle.tsx`、`console-sidebar-footer.tsx`                                  |
| 语言 / Locale        | `LocaleProvider` + `LocaleContext` + `useState` + `localStorage` + 异步加载 i18n 资源                        | `locale-toggle.tsx`、`console-sidebar-footer.tsx`、账户与用户管理页面/组件                             |
| Session 提示与登出态 | `session-notice.ts` 中模块变量 + 手写监听器集合 + `sessionStorage`；提示组件使用 `useSyncExternalStore` 订阅 | `auth-session-bridge.tsx`、`auth-route-guards.ts`、`auth-api.ts`、路由文件、公开提示组件及多个测试文件 |

此外，项目还包含以下不应改变归属的状态：

- `SidebarProvider` 使用 `SidebarContext` + 本地 state 管理侧边栏展开状态和移动端抽屉状态。
- `PublicApiStatusProvider` 使用 Context 传递由 `healthQuery` 派生的可用性布尔值。
- `form.tsx`、`settings-card.tsx`、`settings-row.tsx` 中的 Context 用于组件组合和局部状态共享。
- `TanStackDataTable` 内部维护列显隐和当前页行选择等纯展示状态。
- `useProfileWriteLock`、`useSettingsCollapsible`、`ConsoleSidebarNav` 的面板切换与动画状态属于局部生命周期状态。
- `csrf-token.ts` 的 CSRF Token / Session generation 与 `auth-events.ts` 的事件总线属于底层协议与通信基础设施。

### 1.2 引入 Zustand 的具体理由（对应状态管理规范 §7）

`docs/standards/state-management.md` 要求：确有跨页面、非服务端共享需求时才引入全局客户端状态；引入状态库前说明现有 Context / Query 无法满足的具体问题。

本计划的答案如下：

1. **Context 没有按字段订阅的隔离能力**：主题和 Locale 当前以整个 Context 值驱动消费者更新；值对象重建时相关消费者统一重渲染，后续新增消费者也难以只订阅自己关心的字段。
2. **Session 提示已经是手写的外部 Store**：`session-notice.ts` 使用模块变量、监听器 `Set`、手动 `notify` 与 `useSyncExternalStore` 实现 React 订阅，同时需要在 React 外部由 Axios、路由守卫和认证流程同步读取和更新。继续扩展会重复维护一套外部 Store 基础设施。
3. **需要一个统一、轻量的跨页面客户端状态模式**：Zustand 支持按 selector 订阅、在 React 外通过 `getState()` / actions 读写、按需持久化，适合承接获批的应用级客户端状态。
4. **不引入第二套数据请求或缓存体系**：Zustand 只管理明确的客户端状态，不承接任何 TanStack Query 数据、Router Search Params、表单状态或页面局部交互状态。

需要说明的是：主题与 Locale 当前 Context 实现功能上可用，本次迁移并非因为已经发生性能故障，而是用户确认的技术选型与统一跨页面客户端状态模式。因此迁移范围严格限定在已列出的三处，不扩散到其他 Context 或局部状态；这一决策与准入理由应在规范文档中记录。

以下理由**不成立**，本计划明确拒绝：

- 为了减少页面中的 `useState` 数量而把弹窗、目标对象、锁状态搬进全局 Store。
- 为了“统一”把所有 Context 替换成 Zustand。
- 把服务端数据、筛选条件或表格选择状态复制到全局 Store。

### 1.3 本次目标

1. 新增 `zustand` 作为项目生产依赖，并更新 `pnpm-lock.yaml`。
2. 将主题状态迁移到 `integrations/theme` 的 Zustand Store；保持 `useTheme()` 返回结构与所有现有行为不变。
3. 将 Locale 状态迁移到 `integrations/i18n` 的 Zustand Store；保持 `useLocale()`、`LocaleProvider` 的 ready 门控、按需加载语言资源与 `setLocale` 异步语义不变。
4. 将 Session 通知状态迁移到 `integrations/auth` 的 Zustand Store；移除手写监听器集合与 `useSyncExternalStore` 订阅方式，保留现有外部函数的行为与调用方。
5. 删除迁移后不再使用的主题/Locale Context 文件；不改变其他 Context 与局部状态。
6. 同步修订状态管理、前端架构、Hooks、项目结构、测试规范及文档索引。
7. 确保现有功能测试、新增测试、类型检查、Lint、格式检查、API 生成检查和构建全部通过。

---

## 2. 范围与明确不做

### 2.1 本次范围

| 类别   | 内容                                                                                   |
| ------ | -------------------------------------------------------------------------------------- |
| 依赖   | 新增 `zustand` 生产依赖                                                                |
| 主题   | `src/integrations/theme/` 的 Store、Provider 初始化/副作用与 `useTheme` 兼容 Hook      |
| Locale | `src/integrations/i18n/` 的 Store、Provider 启动门控与 `useLocale` 兼容 Hook           |
| 通知   | `src/integrations/auth/session-notice.ts` 及两个公开提示组件的 Store 订阅              |
| 测试   | 现有相关测试适配、Store 行为与隔离测试补充                                             |
| 文档   | 状态管理规范、前端架构、Hooks、项目结构、测试规范、`docs/README.md` 索引与修订记录同步 |

### 2.2 明确不做

- 不迁移服务端数据；当前用户、用户列表、会话列表、健康检查等继续由 TanStack Query 管理。
- 不迁移用户列表与会话列表的分页、搜索、筛选、排序等 Router Search Params。
- 不迁移登录、注册、资料编辑、用户管理等表单状态。
- 不迁移页面弹窗、目标对象、提交错误、写锁等组件局部状态。
- 不迁移 `TanStackDataTable` 内部列显隐与行选择状态。
- 不迁移 `SidebarProvider` / `SidebarContext`；如未来有跨页面控制侧边栏的真实需求，另行评审。
- 不迁移 `PublicApiStatusProvider`；其值是 `healthQuery` 的派生结果，不得复制到全局 Store。
- 不迁移 `form.tsx`、`settings-card.tsx`、`settings-row.tsx` 中的局部组合 Context。
- 不迁移 `useIsMobile`、`useProfileWriteLock`、`useSettingsCollapsible`、`ConsoleSidebarNav` 的面板/动画状态。
- 不迁移 `csrf-token.ts`、`auth-events.ts`、`AuthSessionBridge`、i18n 运行时初始化标记与 Promise 缓存。
- 不修改 API 契约、Orval 生成文件、`src/routeTree.gen.ts`、Axios 行为或认证协议。
- 不引入 SSR、BFF、Server Functions、Server Routes 或 Nitro。
- 不引入第二套状态管理库、不可变工具库或数据请求库。
- 不重构侧边栏、表格、弹窗或页面 UI。

---

## 3. 现状盘点与迁移判定

### 3.1 本次迁移对象

| 对象         | 当前文件                                                                                                                  | 现状问题                                                                              | 目标归属                                                                      | 影响测试（至少）                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 主题         | `src/integrations/theme/theme-provider.tsx`、`theme-context.ts`、`use-theme.ts`                                           | Provider 嵌套与 Context 全量订阅；状态、持久化、媒体查询、DOM 同步集中在 Provider     | `theme-store.ts` 持有状态与动作；`ThemeProvider` 保留初始化和副作用           | `theme-provider.test.tsx`、`console-sidebar-footer.test.tsx`、`console-sidebar-nav.test.tsx`、路由集成测试      |
| Locale       | `src/integrations/i18n/locale-provider.tsx`、`locale-context.ts`、`use-locale.ts`                                         | Provider 嵌套与 Context 全量订阅；全局 Locale 与启动加载逻辑混合                      | `locale-store.ts` 持有 `locale` 与 `setLocale`；`LocaleProvider` 保留加载门控 | `locale-provider.test.tsx`、用户/账户页面测试、`router-test-utils.tsx` 相关路由测试                             |
| Session 提示 | `src/integrations/auth/session-notice.ts`、`public-session-expired-notice.tsx`、`public-console-access-denied-notice.tsx` | 模块变量 + 手写监听器 Set + `notify` + `useSyncExternalStore`，React 内外读写路径分离 | `session-notice.ts` 内部使用 Zustand Store，保留既有外部函数兼容包装          | `session-notice.test.ts`、两个 `public-*-notice.test.tsx`、`auth-session-bridge.integration.test.tsx`、路由测试 |

### 3.2 明确保持现状的状态

| 状态 / 文件                                                                                     | 保留原因                                                                             |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/integrations/query/**`、各 Feature 的 Query/Mutation                                       | 服务端状态唯一缓存来源，规范禁止复制到 Zustand                                       |
| `routes/_authenticated/users/index.tsx`、`routes/_authenticated/account/sessions.tsx` 的 search | 页码、搜索、筛选、排序属于 URL 状态，MUST 由 TanStack Router 管理                    |
| `features/**` 内 `react-hook-form` 与表单局部状态                                               | 表单生命周期与组件绑定，不跨页面共享                                                 |
| `users-page.tsx`、`users-table.tsx`、`account-security-page.tsx` 等弹窗与目标对象状态           | 组件局部交互状态；如认为零散可后续单独用局部 reducer 整理，不放入全局 Store          |
| `tanstack-data-table.tsx` 的 `visibilityState` 与 `selectionStore`                              | 规范明确 MUST 由 `TanStackDataTable` 内部维护，不得放进全局 Store                    |
| `features/account/profile/hooks/use-profile-write-lock.ts`、`use-settings-collapsible.ts`       | 局部 Hook 生命周期状态                                                               |
| `components/ui/sidebar.tsx` 的 `SidebarProvider` / `SidebarContext`                             | Shadcn 基础 UI 原语；当前没有跨页面共享痛点，迁移需另行评估                          |
| `integrations/auth/public-api-status.tsx`                                                       | 值由 `healthQuery` 派生，属于服务端状态派生；保留 Context/Props，不复制到 Store      |
| `components/ui/form.tsx`、`settings-card.tsx`、`settings-row.tsx` 内部 Context                  | 组件组合用的局部上下文，非应用级状态                                                 |
| `integrations/auth/csrf-token.ts`                                                               | CSRF Token 唯一事实来源与 Session generation，MUST 保持模块单例                      |
| `integrations/auth/auth-events.ts`                                                              | 事件总线，不是状态容器                                                               |
| `app/providers/auth-session-bridge.tsx`                                                         | Query / Router 生命周期订阅协调器，含副作用与 ref，不迁移                            |
| `integrations/i18n/i18n.ts`、`i18n-loader.ts`、`i18n-runtime.ts`                                | 运行时资源加载与初始化标记，不是 UI 状态                                             |
| `hooks/use-mobile.ts`                                                                           | 媒体查询外部订阅 Hook，保持现状                                                      |
| `app/shell/root-document.tsx` 内联初始化脚本                                                    | SPA 首屏读取 `console-theme` / `console-locale` 原始字符串，必须保持存储键和格式兼容 |

---

## 4. 总体设计

### 4.1 边界与原则

- MUST：Zustand 只承接跨页面、非服务端、非 URL、非表单的应用级客户端状态。
- MUST NOT：把 TanStack Query 的服务端数据复制到任何 Store；不得建立第二套业务缓存。
- MUST NOT：把页面弹窗、表格选择、表单草稿、筛选条件或仅单个组件使用的状态提升到 Store。
- MUST：Store 归属对应基础设施目录，不新建 `src/stores/` 全局目录，不在 `features` 中建立跨模块共享 Store。
- MUST：继续遵守 Feature / Integrations / UI 依赖边界；`features` 仍只能通过允许的 `integrations/i18n/use-locale.ts` 等公开入口访问基础设施。
- MUST：保持现有对外 Hook 与函数的可观察行为；优先保留 `useTheme`、`useLocale` 返回结构，避免无关业务组件改动。
- MUST：所有 Store 只在客户端运行，读写 `window` / `document` / 浏览器存储前提供安全保护；SPA 构建或测试环境无 `window` 时不得抛错。
- MUST：保持现有持久化键名和值的原始字符串格式，不引入 Zustand `persist` 默认 JSON 包装格式。
- MUST：测试之间不共享可变 Store 状态；每个测试文件显式重置 Store 与浏览器存储。

### 4.2 依赖与版本

- 使用项目现有包管理器安装生产依赖：

```bash
pnpm add zustand
```

- 安装时核对 npm registry 当前稳定版本、React 19 peer 依赖兼容性与解析结果，不手工固定过旧版本；实际版本进入 `package.json` 与 `pnpm-lock.yaml`。
- 不额外安装状态管理相关库、不可变工具库或持久化中间件包。
- 不使用 `@/` 别名；新增源码继续使用 `#/` 别名与 kebab-case 文件名。

### 4.3 持久化与初始化契约

项目当前存在多处直接读取原始存储值的位置，因此持久化格式是兼容契约而不是实现细节：

| 存储             | 键                                  | 值格式                                 | 读取方                                                             |
| ---------------- | ----------------------------------- | -------------------------------------- | ------------------------------------------------------------------ |
| `localStorage`   | `console-theme`                     | 原始字符串 `light` / `dark` / `system` | 主题 Provider/Store、`app/shell/root-document.tsx`、测试环境快照   |
| `localStorage`   | `console-locale`                    | 原始字符串 `zh-CN` / `en`              | Locale Provider/Store、`app/shell/root-document.tsx`、测试环境快照 |
| `sessionStorage` | `auth:session-established`          | 原始字符串 `true`                      | Session 通知、路由守卫、认证流程                                   |
| `sessionStorage` | `auth:session-expired-notice`       | 原始字符串 `pending`                   | Session 过期提示、路由测试                                         |
| `sessionStorage` | `auth:console-access-denied-notice` | 原始字符串 `pending`                   | Console 访问拒绝提示、路由测试                                     |

具体要求：

- MUST：保留上表所有键名和原始字符串格式；不得把 `console-theme` / `console-locale` 改成 JSON 对象或改变首屏脚本可读取的值。
- MUST：主题与 Locale Provider 挂载时按现有行为在 children 首次读取 Store 之前同步完成 `localStorage` 初始值读取与校验（包括 Theme 的初始 `matchMedia` 结果），不得只放在延迟的 `useEffect` 中导致首帧使用默认/旧状态；同时兼容测试中“先写 storage 再 render Provider”的场景，不依赖模块首次导入时的一次性读取。
- MUST：Session 通知 Store 安全读写 `sessionStorage`，存储不可用时不得抛错，保留现有 try/catch 语义。
- SHOULD：优先使用 `create` + 显式安全存储读写；如使用 `persist` 中间件，必须通过自定义 `PersistStorage` 精确保持原键名与原始字符串格式，并补充兼容测试。

### 4.4 Store 通用约定

- 文件命名使用 kebab-case，例如 `theme-store.ts`、`locale-store.ts`；Store Hook 使用 `useXxxStore`，动作使用清晰的领域动词。
- Store 只保存最小状态与动作；可由状态直接计算的值（如 `resolvedTheme`）在 selector 或兼容 Hook 中派生，不重复存储。
- `useTheme` / `useLocale` 等 React Hook 按字段选择状态；选择器必须返回稳定引用或原始值。若需返回组合对象，使用 `useShallow` 或分别选择字段后在 Hook 内组装，避免每次返回新对象导致 `useSyncExternalStore` 快照不稳定或无限重渲染。
- Store 动作在 React 外必须可直接调用；副作用（DOM 同步、媒体查询订阅、异步语言加载）留在 Provider/Hook 的生命周期或明确的动作中，不在模块导入时操作 DOM。
- 保持现有 Provider 作为应用层初始化、副作用同步与启动门控边界；移除的是 Context 依赖，不是应用级初始化职责。
- Store 不引用 Feature 模块；测试通过共置的 `*.test.ts(x)` 覆盖行为，并显式重置 Store 状态。
- 测试重置约定：测试通过 Store 公开的 `setState` 重置状态字段（或调用显式重置动作），并清理浏览器存储、DOM class 与 `vi` stub；不得在生产代码中加入仅服务于测试的分支，Provider 挂载时的 storage hydration 也不能作为测试间隔离的唯一手段。

### 4.5 主题状态设计

目标文件：

- 新增 `src/integrations/theme/theme-store.ts`
- 修改 `src/integrations/theme/theme-provider.tsx`
- 修改 `src/integrations/theme/use-theme.ts`
- 删除 `src/integrations/theme/theme-context.ts`

状态与行为契约：

- 类型：`Theme = 'light' | 'dark' | 'system'`、`ResolvedTheme = Exclude<Theme, 'system'>`；默认主题保持 `'system'`。
- Store 状态至少包含 `theme`、`systemTheme`；`resolvedTheme` 由两者派生：`theme === 'system' ? systemTheme : theme`。
- 动作：`setTheme(next)` 更新状态并写入原始 `console-theme`；`resetTheme()` 移除存储并恢复默认主题；系统主题变化时更新 `systemTheme`。
- `ThemeProvider` 不再提供 Context；保留为应用级初始化与副作用同步组件：
  - 挂载时按现有规则同步读取 `console-theme` 与初始 `matchMedia` 并初始化 Store（兼容测试先写 storage 再 render 的方式，避免首帧使用旧状态）。
  - 监听 `matchMedia('(prefers-color-scheme: dark)')`，变化时更新 Store，卸载时清理监听器。
  - 在 `resolvedTheme` 变化时同步 `document.documentElement` 的 `light` / `dark` class 与 `meta[name='theme-color']`（`#18171d` / `#fff`）。
  - 继续渲染 `children`，不引入新的 Provider 嵌套要求。
- `useTheme()` 保持原返回结构：`defaultTheme`、`theme`、`resolvedTheme`、`setTheme`、`resetTheme`；继续从 `use-theme.ts` 导出 `Theme`、`ResolvedTheme`、`ThemeProviderState` 类型，调用方（`app-providers.tsx`、`theme-toggle.tsx`、`console-sidebar-footer.tsx`）无需修改。Context 移除后 Hook 不再校验 Provider 上下文，但应用入口与测试包装仍保持包裹 `ThemeProvider`。
- 保留 `<ThemeProvider>` 无参用法与现有可选 Props 的默认语义；`console-theme` 存储键/格式与 `app/shell/root-document.tsx` 内联脚本兼容性必须保持。

### 4.6 Locale 状态设计

目标文件：

- 新增 `src/integrations/i18n/locale-store.ts`
- 修改 `src/integrations/i18n/locale-provider.tsx`
- 修改 `src/integrations/i18n/use-locale.ts`
- 删除 `src/integrations/i18n/locale-context.ts`
- 保持 `i18n.ts`、`i18n-loader.ts`、`i18n-runtime.ts`、`locale-config.ts` 的运行时初始化与资源加载职责不变

状态与行为契约：

- Store 持有 `locale: Locale` 与异步动作 `setLocale(next: Locale): Promise<void>`；初始值为 `DEFAULT_LOCALE`，并校验 `SUPPORTED_LOCALES`。
- `LocaleProvider` 继续承担启动门控职责：
  - 首次挂载时在 children 首次读取 Store 之前同步读取并校验 `console-locale`，无效或缺失时回退 `DEFAULT_LOCALE`，保证先写 storage 再 render 的测试场景与首屏初始化行为。
  - 保持现有逻辑：i18n 模块已注册且已初始化时同步调用初始化；否则在 Effect 中调用 `loadI18n(locale)` 并在完成后标记 ready；ready 之前返回 `null`。
  - 处理异步取消/卸载，不让卸载后的状态更新产生未处理更新。
- `setLocale` 语义保持不变：
  - 先 `await loadI18n(next)` 完成资源加载与语言切换。
  - 仅在加载成功后写入原始 `console-locale` 并更新 Store 中的 `locale`。
  - 加载失败时 Promise reject，且不修改 `locale` 与 `localStorage`；调用方现有错误处理（如侧边栏 Footer 的 catch toast）继续生效。
- `useLocale()` 保持返回结构 `{ locale, setLocale }`；`LocaleToggle`、`ConsoleSidebarFooter`、账户/用户页面及组件无需修改调用方式。
- 保持现有 `useTranslation` 使用方式；不新增只包装 `useTranslation` 的 Hook。

### 4.7 Session 通知状态设计

目标文件：

- 重构 `src/integrations/auth/session-notice.ts`，内部改为 Zustand Store
- 修改 `src/integrations/auth/public-session-expired-notice.tsx`
- 修改 `src/integrations/auth/public-console-access-denied-notice.tsx`
- 不修改 `csrf-token.ts`、`auth-events.ts`、`auth-route-guards.ts`、`auth-api.ts`、`auth-session-bridge.tsx` 的行为与调用方式

状态与行为契约：

- Store 管理：`isLogoutInProgress`（仅内存）与从 `sessionStorage` 初始化的持久化标记（是否已建立 Session、是否有过期提示、是否有 Console 访问拒绝提示）。
- 保留现有非 React 导出函数的名称、参数与行为，作为调用 Store 动作/状态的兼容入口，覆盖当前所有调用方与测试：
  - `markSessionEstablished`、`hasEstablishedSession`、`clearSessionEstablished`
  - `markSessionExpiredNotice`、`hasSessionExpiredNotice`、`consumeSessionExpiredNotice`、`clearSessionExpiredNotice`
  - `markConsoleAccessDeniedNotice`、`hasConsoleAccessDeniedNotice`、`consumeConsoleAccessDeniedNotice`、`clearConsoleAccessDeniedNotice`
  - `beginLogout`、`isLogoutInProgress`、`finishLogout`、`cancelLogout`
- 语义 MUST 保持不变：
  - 未建立 Session 或登出进行中时，`markSessionExpiredNotice()` 不创建过期提示。
  - `consumeSessionExpiredNotice()` / `consumeConsoleAccessDeniedNotice()` 只能成功消费一次，消费后移除对应存储标记。
  - `finishLogout()` 结束登出并清理已建立 Session 标记与过期提示；`cancelLogout()` 仅结束登出，保留已有标记。
  - `markSessionExpiredNotice()` 和 `markConsoleAccessDeniedNotice()` 在有状态变化时触发 React 订阅更新；两个提示组件通过 store selector 订阅各自关心的布尔值。
  - `sessionStorage` 读写失败不抛错；`auth:*` 键名和 `'true'` / `'pending'` 值格式保持不变。
- 移除 `subscribeSessionNotice` 手写监听器集合及两个提示组件中的 `useSyncExternalStore`；组件保持现有延迟消费、toast id、禁用时不消费、StrictMode 下仅提示一次的行为。
- Store 在初始化时安全读取 `sessionStorage`（不可用时使用初始值）；所有读取/写入/删除通过安全存储辅助函数完成，避免替换存储后抛错。

---

## 5. 分阶段实施任务

> 实施时先确认当前分支为 `development`；不创建新分支，不改写已推送历史，不触碰工作区中与本计划无关的未跟踪文件。建议每个阶段保持独立、可审查、可回退的改动集合。

### 阶段 0：基线与依赖准备

- 确认当前位于 `development`，记录工作区已有未提交/未跟踪内容；若存在其他计划的未提交改动，先确认其落地/提交状态并以此重新确认本计划基线，不将无关文件纳入本次改动。
- 执行基线检查：`pnpm check`（如已有失败，先记录原始失败，不在本计划中顺手修复无关问题）。
- 安装依赖：`pnpm add zustand`，检查 `package.json` 中位于 `dependencies`，确认 `pnpm-lock.yaml` 更新且无多余依赖。
- 核对安装版本的 React 19 兼容性、TypeScript 类型导出与 lint 结果；不引入自动生成的额外文件。
- 对照 Section 4.1 确认所有后续改动边界。

阶段验收：

- 依赖安装成功，锁定版本明确。
- 基线检查结果已记录；未修改无关文件。

### 阶段 1：主题状态迁移

- 新增 `src/integrations/theme/theme-store.ts`，实现主题状态、动作、原始格式持久化与安全读取。
- 重构 `src/integrations/theme/theme-provider.tsx` 为初始化与副作用同步边界；移除 ThemeContext 依赖。
- 更新 `src/integrations/theme/use-theme.ts` 为基于 selector 的兼容 Hook，保持类型与返回字段稳定。
- 删除 `src/integrations/theme/theme-context.ts`。
- 更新 `src/integrations/theme/theme-provider.test.tsx`，覆盖初始系统主题、系统主题变化、固定主题忽略系统变化、持久化读取、`setTheme` / `resetTheme` 原始格式；测试中重置 Store 与 `localStorage`。
- 视需要新增 `src/integrations/theme/theme-store.test.ts` 覆盖动作与存储异常路径。
- 确认 `app/providers/app-providers.tsx`、`theme-toggle.tsx`、`console-sidebar-footer.tsx` 调用无需改动。
- 运行主题相关测试与 `pnpm typecheck`。

阶段验收：

- 主题行为与迁移前一致，`console-theme` 仍为原始字符串；`root-document.tsx` 首屏脚本兼容。
- 无残留 ThemeContext 引用，相关测试通过。

### 阶段 2：Locale 状态迁移

- 新增 `src/integrations/i18n/locale-store.ts`，实现 `locale`、`setLocale` 及持久化读写。
- 重构 `src/integrations/i18n/locale-provider.tsx`，保留初始化、按需加载、ready 门控与卸载清理职责；不依赖 LocaleContext。
- 更新 `src/integrations/i18n/use-locale.ts` 为基于 selector 的兼容 Hook，保持 `{ locale, setLocale }` 返回结构。
- 删除 `src/integrations/i18n/locale-context.ts`。
- 更新 `src/integrations/i18n/locale-provider.test.tsx`，覆盖默认 `zh-CN`、按需加载 `en`、先写 `console-locale` 再 render、无效存储值回退、加载失败不更新状态/存储、Provider 重启时从当前 storage 初始化；测试显式重置 Store。
- 视需要新增 `src/integrations/i18n/locale-store.test.ts`。
- 确认 `LocaleToggle`、`ConsoleSidebarFooter` 与账户/用户页面、`src/test/router-test-utils.tsx` 无需改变调用方式且既有测试通过。
- 运行 Locale 相关测试、账户/用户页面测试、相关路由集成测试与 `pnpm typecheck`。

阶段验收：

- 语言切换、刷新保持、按需加载与错误分支行为不变；`console-locale` 仍为原始字符串。
- 无残留 LocaleContext 引用；多 Provider 挂载测试之间无 Store 状态泄漏。

### 阶段 3：Session 通知状态迁移

- 在 `src/integrations/auth/session-notice.ts` 内部引入 Zustand Store，保留现有导出函数作为兼容入口；安全读写 `sessionStorage`，保留所有登出与提示语义。
- 提供/使用 Store selector 供 `public-session-expired-notice.tsx` 和 `public-console-access-denied-notice.tsx` 订阅；保留 `public-session-expired-notice.tsx` 导出的 `useSessionExpiredNotice` Hook 供 `app/layouts/public-layout.tsx` 使用；移除 `subscribeSessionNotice` 与 `useSyncExternalStore` 手写订阅逻辑。
- 更新 `src/integrations/auth/session-notice.test.ts`：保留语义测试，将“通知订阅次数”测试调整为 Store 状态变化与提示组件订阅行为验证；覆盖存储不可用不抛错、消费一次、登出进行中抑制提示、取消/完成登出标记变化。
- 确认 `public-session-expired-notice.test.tsx`、`public-console-access-denied-notice.test.tsx` 继续覆盖 StrictMode 仅一次提示、挂载后新提示、禁用不消费。
- 确认 `auth-session-bridge.integration.test.tsx`、`auth-api.test.ts`、`_public-route.test.tsx`、`-authenticated-route.test.tsx`、`profile-settings-page.test.tsx` 等调用方测试通过。
- 运行认证相关测试与 `pnpm typecheck`。

阶段验收：

- 现有非 React 导出函数行为保持；`auth:*` 键名与存储值格式保持；`csrf-token.ts`、`auth-events.ts`、`AuthSessionBridge` 无行为变化。
- 两个提示组件不再使用 `useSyncExternalStore`；StrictMode 与存储不可用测试通过。

### 阶段 4：规范与文档同步

- 更新 `docs/standards/state-management.md`：
  - 在状态分类表与 §5 中明确跨页面客户端状态使用已批准的 Zustand Store（主题、Locale、Session 通知为当前实例）。
  - 新增/扩展 Zustand 使用规则：归属基础设施目录、只承接跨页面非服务端状态、selector 返回稳定引用/使用 `useShallow`、保持持久化格式、测试重置 Store、禁止复制 Query 数据与页面局部状态。
  - 在 §7 全局状态准入中记录本计划的准入理由与持续约束。
- 更新 `docs/architecture/frontend-architecture.md`：
  - 状态归属表与依赖说明中明确 Zustand 是获批的跨页面客户端状态实现；更新 Provider/Context 相关描述。
- 更新 `docs/standards/hooks.md`：
  - §7 当前基础设施 Hooks 中 `useTheme` / `useLocale` 改为订阅 Zustand Store 的兼容 Hook 说明。
- 更新 `docs/standards/project-structure.md`：
  - 更新 `integrations/i18n/`、`integrations/theme/`、`integrations/auth/` 以及目标结构中 Context/Provider 的表述，说明 Store 与初始化/副作用 Provider 的职责。
- 更新 `docs/standards/testing.md`：
  - 在测试隔离/状态测试部分补充模块单例 Zustand Store 必须在测试间重置、不得依赖执行顺序的要求。
- 按需更新 `docs/standards/code-organization.md` §5 的状态管理措辞，保持与其他规范一致。
- 更新 `docs/README.md`：
  - 确认 3.2 阶段计划与记录中的本计划索引存在（计划创建时已加入）。
  - 在修订记录中保留计划新增记录，并在实施完成后更新为已实施、补充验证结果。
- 检查是否仍有过时描述（如称主题/Locale 使用 Context、称 Zustand 未接入等）。

阶段验收：

- 规范文档与最终代码实现一致，新增规则可执行、无相互冲突；文档索引链接正确。

### 阶段 5：完整验证与收尾

- 运行 `pnpm check`，确认 `format:check`、`lint`（`--max-warnings 0`）、`typecheck`、`test`、`api:check` 全部通过。
- 运行 `pnpm check:full`（包含 `pnpm build`），确认 SPA 构建成功且无新增错误/警告。
- 运行 `git diff --check`，检查无空白错误、无无关文件改动、无手动修改生成文件。
- 手工核对：
  - `src/integrations/theme/theme-context.ts` 与 `src/integrations/i18n/locale-context.ts` 已删除，无残留导入。
  - `grep` 确认主题/Locale/Session 通知路径中不再使用手写 `subscribeSessionNotice` / `useSyncExternalStore`（`use-mobile.ts` 允许保留）。
  - `src/integrations/auth/csrf-token.ts`、`auth-events.ts`、`auth-session-bridge.tsx`、`src/components/ui/sidebar.tsx`、`src/integrations/auth/public-api-status.tsx` 未被修改。
  - `src/app/shell/root-document.tsx` 首屏脚本读取的存储键和原始值格式保持一致。
  - 本地启动 `pnpm dev` 时（可选人工冒烟）：切换主题与语言后刷新保持；主题首屏无明显闪烁；侧边栏 Footer 的主题/语言切换和退出提示正常。
- 在实施记录或 `docs/README.md` 修订记录中写入完成状态、最终测试数量和 `pnpm check:full` 结果。

阶段验收：

- 所有质量门禁通过；变更清单与计划一致；无遗留临时代码或调试输出。

---

## 6. 测试与验收清单

### 6.1 测试矩阵

| 测试文件 / 范围                                                                                                                                                                                                                                                             | 必须验证                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/integrations/theme/theme-provider.test.tsx`                                                                                                                                                                                                                            | 系统主题初始解析、系统主题变化、固定主题忽略系统变化、DOM class 与 `theme-color`、storage 读取与格式    |
| `src/integrations/theme/theme-store.test.ts`（新增，如拆分动作测试）                                                                                                                                                                                                        | `setTheme` / `resetTheme`、无效存储值回退默认、存储异常安全、Store 重置隔离                             |
| `src/integrations/i18n/locale-provider.test.tsx`                                                                                                                                                                                                                            | 默认 `zh-CN`、按需加载英文、先写 storage 后 render、无效值回退、加载失败不写 storage 与状态、ready 门控 |
| `src/integrations/i18n/locale-store.test.ts`（新增，如拆分动作测试）                                                                                                                                                                                                        | `setLocale` 成功/失败、原始存储格式、存储异常安全、Store 重置隔离                                       |
| `src/features/admin/users/pages/users-page.test.tsx`、`account/profile/pages/profile-settings-page.test.tsx`、`account/security/pages/account-security-page.test.tsx`、`account/sessions/pages/account-sessions-page.test.tsx`、`routes/-console-page.integration.test.tsx` | Provider 挂载 hydration 与多次测试/重渲染时语言正确、无 Store 状态泄漏                                  |
| `src/test/router-test-utils.tsx` 相关测试与 `src/test/architecture.test.ts`                                                                                                                                                                                                 | 存储环境快照恢复、路由渲染正常、Architecture Guard 无新增违规                                           |
| `src/integrations/auth/session-notice.test.ts`                                                                                                                                                                                                                              | 未建立 Session/登出中不生成过期提示、消费一次、订阅/状态变化、登出取消与完成、存储不可用不抛错          |
| `src/integrations/auth/public-session-expired-notice.test.tsx`、`public-console-access-denied-notice.test.tsx`                                                                                                                                                              | StrictMode 仅提示一次、挂载后新提示可响应、禁用时不消费、toast id 保持                                  |
| `src/app/providers/auth-session-bridge.integration.test.tsx`、`src/features/auth/api/auth-api.test.ts`、`routes/-public-route.test.tsx`、`routes/-authenticated-route.test.tsx`、`features/account/profile/pages/profile-settings-page.test.tsx`                            | 认证流程、Session 失效、角色拒绝、路由守卫与现有调用方行为不回归                                        |

### 6.2 最终验收标准

- [ ] `zustand` 位于 `dependencies`，`pnpm-lock.yaml` 已更新，无额外状态管理依赖。
- [ ] 主题、Locale、Session 通知 Store 位于各自 `integrations/` 目录，未新增全局 `src/stores/` 目录。
- [ ] `src/integrations/theme/theme-context.ts` 与 `src/integrations/i18n/locale-context.ts` 已删除，无残留 Context 导入。
- [ ] `useTheme()` 与 `useLocale()` 返回结构、调用方行为保持不变。
- [ ] `console-theme`、`console-locale` 保持原始字符串格式，`root-document.tsx` 首屏脚本兼容；`auth:*` 存储键名与值格式保持。
- [ ] 两个公开提示组件不再使用 `useSyncExternalStore`，`subscribeSessionNotice` 手写订阅逻辑已移除。
- [ ] 未将 Query 服务端数据、Search Params、表单状态、弹窗状态、表格状态或侧边栏状态迁移到 Store。
- [ ] 未修改 `csrf-token.ts`、`auth-events.ts`、`auth-session-bridge.tsx`、`sidebar.tsx`、`public-api-status.tsx` 的行为。
- [ ] 所有 Store 测试显式重置状态与浏览器存储，无测试间共享可变全局状态。
- [ ] 规范与架构文档、`docs/README.md` 索引和修订记录已同步。
- [x] 改动文件 lint / Prettier、`pnpm typecheck`、`pnpm test`、`pnpm api:check`、`pnpm build` 全部通过；`git diff --check` 无异常；生成文件与 `routeTree.gen.ts` 未被手工修改。全量 `pnpm check` / `pnpm check:full` 受工作区无关临时目录影响未能完整执行。

---

## 7. 风险与缓解

| 风险                                                  | 影响                                                      | 缓解措施                                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 模块单例 Store 在测试间残留状态                       | 某个测试切换主题/语言后污染后续测试，出现顺序依赖         | 每个相关测试 `beforeEach`/`afterEach` 重置 Store 与 storage；Provider 挂载时按 storage 初始化；新增隔离测试验证 |
| 内存态初始化与旧读取 storage 行为不一致               | 先写 storage 再 render 的测试失败，或刷新后偏好丢失       | 保持 Provider 挂载时读取 storage；主题/Locale 以原始字符串格式读写；保留 `root-document.tsx` 首屏脚本兼容性核对 |
| Zustand selector 每次返回新对象                       | React 19 下快照不稳定，出现重复渲染或无限渲染警告         | 选择器返回原始值/稳定动作引用；组合对象使用 `useShallow` 或分字段选择后再组装；代码审查检查                     |
| Locale 异步加载与 ready 门控回归                      | 首屏空白时间变化、并发切换或加载失败导致状态错乱          | 保留 Provider 初始化/加载/清理语义；覆盖加载失败不写 storage 与状态；测试严格等待 ready 与资源加载              |
| StrictMode 或组件卸载导致提示重复/缺失                | Session 过期与访问拒绝提示重复弹 toast 或丢失             | 保持提示组件现有延迟消费与清理逻辑；现有 StrictMode 测试必须继续通过；Store 消费动作保持幂等                    |
| 存储不可用环境（隐私模式/受限上下文）抛错             | 认证流程或主题/Locale 初始化中断                          | 对 `localStorage`/`sessionStorage` 访问使用安全包装与 try/catch；保留现有 `sessionStorage` 不可用测试           |
| Zustand 与 React 19 / TypeScript 严格模式兼容问题     | 类型检查或构建失败                                        | 阶段 0 先核对安装版本；使用项目严格 TypeScript 配置；最终执行 `pnpm check:full`                                 |
| 范围蔓延到侧边栏、PublicApiStatus、表格或页面局部状态 | 改动面扩大、引入不必要复杂度，违反规范准入要求            | 按 Section 2.2 非目标清单执行；代码审查确认 Store 只承接三类获批状态                                            |
| 文档与代码实现漂移                                    | 后续开发者误以为仍使用 Context 或随意把局部状态放进 Store | 在阶段 4 同步更新规范、架构、Hooks、项目结构、测试文档与 README 索引；最终验收逐项核对                          |

---

## 8. 交付物清单

### 8.1 新增文件

- `docs/plans/zustand-client-state-management-plan.md`（本计划）
- `src/integrations/theme/theme-store.ts`
- `src/integrations/i18n/locale-store.ts`
- 视实现补充：`src/integrations/theme/theme-store.test.ts`、`src/integrations/i18n/locale-store.test.ts`

### 8.2 修改文件

- `package.json`、`pnpm-lock.yaml`
- `src/integrations/theme/theme-provider.tsx`、`src/integrations/theme/use-theme.ts`
- `src/integrations/i18n/locale-provider.tsx`、`src/integrations/i18n/use-locale.ts`
- `src/integrations/auth/session-notice.ts`
- `src/integrations/auth/public-session-expired-notice.tsx`、`src/integrations/auth/public-console-access-denied-notice.tsx`
- 相关测试文件（主题、Locale、Session 通知与受 Provider 行为影响的测试）
- `docs/standards/state-management.md`、`docs/architecture/frontend-architecture.md`、`docs/standards/hooks.md`、`docs/standards/project-structure.md`、`docs/standards/testing.md`、`docs/standards/code-organization.md`（按需）、`docs/README.md`

### 8.3 删除文件

- `src/integrations/theme/theme-context.ts`
- `src/integrations/i18n/locale-context.ts`

---

## 9. 参考

- [Zustand 官方文档](https://zustand.docs.pmnd.rs/)
- [Zustand GitHub](https://github.com/pmndrs/zustand)
- [React `useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)
- [状态管理规范](../standards/state-management.md)
- [前端总体架构](../architecture/frontend-architecture.md)
- [测试规范](../standards/testing.md)

> 官方文档链接用于参考当前 API 方向；实际实施时必须对照安装时锁定的 Zustand 版本与项目锁定的 React / TypeScript 版本验证，不直接复制未验证的大版本示例。
