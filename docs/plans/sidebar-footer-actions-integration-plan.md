# Console Sidebar Footer — 功能接入实施计划

> 项目：Console
> 阶段：Sidebar Footer Actions Integration
> 日期：2026-12-13
> 状态：实施计划（未修改源码）
> 实施范围：语言切换、主题切换、退出登录
> 实施基准：当前 `E:\\full-stack\\console` 源码只读检查结果

---

## 1. 目标与背景

Console 已经完成登录后侧边栏的底部 UI 接入。目前 `ConsoleSidebarFooter` 已展示用户菜单、主题子菜单、语言子菜单和退出登录入口，但其中三个入口尚未连接真实功能。

本阶段目标是在**不重新设计 Sidebar、不重写现有基础设施**的前提下，让以下三个入口真正可用：

1. **语言切换**：切换简体中文和 English，并由现有 i18n Provider 更新整个应用。
2. **主题切换**：切换 Light、Dark、System，并由现有 Theme Provider 更新整个应用。
3. **退出登录**：调用现有认证 Logout Mutation；成功后清理认证状态并跳转登录页；失败时保留当前页面和会话状态。

本计划只规定接入方案，不授权同时重构其他 Sidebar、Auth、i18n 或 Theme 功能。

## 2. 当前源码基线

以下现状已经通过本地项目源码确认。

### 2.1 Sidebar 入口

文件：

- `src/app/layouts/console-sidebar/console-sidebar-footer.tsx`
- `src/app/layouts/console-shell.tsx`

`ConsoleSidebarFooter` 已经包含：

- 管理员头像与账号菜单。
- Theme 子菜单及 Light / Dark / System 三个选项。
- Language 子菜单及 zh-CN / en 两个选项。
- Profile 菜单项。
- Logout 菜单项。
- SidebarTrigger。

当前三个目标功能尚未接入：

- 主题 RadioGroup 的 `value` 固定为 `system`，没有 `onValueChange`。
- 语言 RadioGroup 的 `value` 固定为 `zh-CN`，没有 `onValueChange`。
- Logout DropdownMenuItem 没有执行回调。

### 2.2 i18n 已存在

相关文件：

- `src/integrations/i18n/i18n.ts`
- `src/integrations/i18n/locale-context.ts`
- `src/integrations/i18n/locale-provider.tsx`
- `src/integrations/i18n/use-locale.ts`
- `src/integrations/i18n/locales/zh-CN.json`
- `src/integrations/i18n/locales/en.json`

当前已支持：

- `zh-CN` 和 `en` 两种语言。
- `useLocale()` 获取当前语言和 `setLocale()`。
- 使用 `console-locale` 持久化语言。
- 切换时调用 i18next 的 `changeLanguage`。
- 更新根节点的 `lang` 属性。

### 2.3 Theme 已存在

相关文件：

- `src/integrations/theme/theme-context.ts`
- `src/integrations/theme/theme-provider.tsx`
- `src/integrations/theme/use-theme.ts`

当前已支持：

- `light`、`dark`、`system` 三种主题。
- `useTheme()` 获取当前主题和 `setTheme()`。
- 使用 `console-theme` 持久化主题。
- 更新 HTML 根节点的 `light` / `dark` class。
- System 模式下监听操作系统颜色偏好变化。

### 2.4 Provider 已在全局挂载

文件：

- `src/app/providers/app-providers.tsx`
- `src/app/shell/root-document.tsx`

`AppProviders` 已经挂载 `ThemeProvider`、`LocaleProvider` 和 `QueryProvider`。登录后的 `ConsoleShell` 位于这些 Provider 之内。

因此 Sidebar Footer 可以直接调用现有 Integration Hook `useLocale()`、`useTheme()`，不需要再次创建 Provider，也不需要修改 Provider 层级。Query Provider 同样已全局挂载，但 Logout Feature Mutation 只由路由层组装组件消费，不得从 `src/app` 调用。

### 2.5 认证 Logout 已存在

相关文件：

- `src/features/auth/api/auth-api.ts`
- `src/features/auth/api/auth-mutations.ts`
- `src/features/auth/api/auth-queries.ts`
- `src/features/auth/api/auth-route-guards.ts`
- `src/features/auth/index.ts`
- `src/integrations/auth/session-notice.ts`
- `src/integrations/auth/csrf-token.ts`
- `src/app/providers/auth-session-bridge.tsx`

当前实现已经覆盖：

- 调用生成的 `logoutUser()`，对应 `POST /api/v1/user/auth/logout`。
- 防止并发重复 Logout 请求。
- 进入 Logout 流程时设置状态标记。
- 成功后清除 CSRF Token、已建立会话标记和过期提示。
- 如果服务端返回 `401 AUTH_REQUIRED`，按已经完成退出处理。
- 网络错误或其他服务端错误时取消 Logout 标记并保留当前会话状态。
- `useLogoutMutation()` 成功后移除 `authKeys.all` 对应的认证 Query。

重要区别：`useLogoutMutation` 当前没有负责路由跳转；`AuthSessionBridge` 也会特意抑制主动 Logout 的自动导航。因此，**必须由路由层组装组件在 Mutation 成功后主动导航到登录页**，不能把导航逻辑放进 `src/app` 的 Sidebar / Shell。

## 3. 设计原则与范围约束

### 3.1 设计原则

- 复用现有 Provider、Hook、Mutation 和 API。
- 由现有状态作为菜单的真实选中值，不再硬编码默认选中项。
- 语言和主题切换不刷新页面。
- Logout 复用现有认证流程，不直接调用生成 API。
- 退出失败不得假装退出成功，不得清理仍有效的认证状态。
- 保持现有 Sidebar Footer 的视觉布局、菜单层级、图标、圆角、间距及折叠行为。
- 语言和主题由 Footer 直接连接 Integration Hook；Logout 由路由层组装 Feature Mutation 与导航，再通过 props 传给 App Shell / Footer。
- 遵守 Architecture Guard：`src/app` 不得直接或间接导入 `src/features`，即使是 Feature 的公共 `index.ts` 也不例外。

### 3.2 本阶段明确不做

- 不重新设计 Sidebar 或账号菜单。
- 不调整 Sidebar 导航动画和布局。
- 默认不重构 `LocaleProvider`、`ThemeProvider`；但若 System 模式验收确认现有 `resolvedTheme` 不会随操作系统变化而更新，则允许对 `ThemeProvider` 做最小范围修正，并补充针对性测试。
- 不重写 `auth-api.ts`、CSRF 拦截器或会话管理。
- 不修改路由守卫和 `AuthSessionBridge` 的行为。
- 不新增依赖。
- 不增加全局 Dialog / Confirm Dialog。
- 不处理 Profile 菜单项的业务功能；该入口继续保持当前状态，后续单独规划。
- 不实现头像上传、个人资料、账号设置等其他功能。
- 不创建分支、不提交 Git、不改写历史。

## 4. 功能一：语言切换

### 4.1 目标行为

语言菜单的选中状态必须始终反映当前真实语言：

| 选项     | 值      |
| -------- | ------- |
| 简体中文 | `zh-CN` |
| English  | `en`    |

选择某个语言后：

1. 调用 `setLocale(nextLocale)`。
2. i18next 切换语言。
3. LocaleProvider 更新 React 状态。
4. 写入 `console-locale`。
5. 所有使用 `useTranslation()` 的界面同步更新。
6. 根节点 `lang` 属性同步更新。
7. 使用全局 i18n 实例生成切换成功的 Toast，保证提示使用切换后的语言。

### 4.2 实现要求

在 `console-sidebar-footer.tsx` 中：

- 引入并使用 `useLocale()`。
- 从 Hook 读取 `locale` 和 `setLocale`。
- 将 RadioGroup 的固定 `value="zh-CN"` 改为当前 `locale`。
- 增加 `onValueChange`，选择时调用独立的异步处理函数。
- 只允许提交项目已支持的 `zh-CN`、`en` 值，避免把任意字符串传入 Locale API。
- 保留当前语言菜单项、图标、翻译 Key 和菜单外观。
- 必须 `await setLocale(nextLocale)`，成功后使用导入的全局 `i18n.t(...)` 生成 `common.language.switchedTo` Toast；不要使用切换前闭包中的 `useTranslation().t` 生成成功提示，因为该 `t` 可能仍绑定旧语言。
- 事件回调不得直接遗留未处理 Promise：使用 `void handleLocaleChange(nextLocale)` 启动处理，并在异步函数内部用 `try/catch` 处理 `setLocale` 失败。失败提示也使用全局 `i18n.t(...)`；如缺少对应文案，在中英文资源中增加 `common.language.switchFailed`。

现有 `src/app/layouts/locale-toggle.tsx` 是登录页面使用的独立按钮组件，不应为了 Sidebar 菜单强行复用其按钮 UI；两处应共享同一个 LocaleProvider 和状态来源。

### 4.3 菜单行为

- 保留现有 `keepMenuOpen` 设计，让用户选择语言后仍可继续使用当前菜单。
- 切换后 RadioGroup 选中项立即反映新语言。
- DropdownMenu 的打开、关闭和子菜单导航行为不应被破坏。

### 4.4 验收标准

- 初次进入时显示 Provider 当前语言。
- 选择 English 后整个 Console 界面更新为英文。
- 选择简体中文后整个 Console 界面更新为中文。
- 当前语言的 Radio 项正确选中。
- 刷新后仍保留最后一次选择。
- `document.documentElement.lang` 与当前语言一致。
- 切换过程中不发生页面刷新。
- Toast 文案正确。
- 无未处理的 Promise Rejection。

## 5. 功能二：主题切换

### 5.1 目标行为

主题菜单的选中状态由 ThemeProvider 的真实状态决定：

| 选项     | 值       |
| -------- | -------- |
| 浅色     | `light`  |
| 深色     | `dark`   |
| 跟随系统 | `system` |

用户选择后：

1. 调用 `setTheme(nextTheme)`。
2. ThemeProvider 更新主题状态。
3. 写入 `console-theme`。
4. 更新根节点 `light` / `dark` class。
5. System 模式继续遵循操作系统的颜色偏好。
6. Toaster 根据 `resolvedTheme` 更新主题。
7. 显示主题切换 Toast。

### 5.2 实现要求

在 `console-sidebar-footer.tsx` 中：

- 引入并使用 `useTheme()`。
- 从 Hook 读取 `theme` 和 `setTheme`。
- 将 RadioGroup 的固定 `value="system"` 改为当前 `theme`。
- 增加 `onValueChange`，选择时调用 `setTheme()`。
- 对 RadioGroup 输出值做合法性约束，只接受 `light`、`dark`、`system`。
- 保留现有 Sun、Moon、Laptop 图标和菜单布局。
- 复用现有 `common.theme.switchedTo`、`common.theme.light`、`common.theme.dark`、`common.theme.system` 文案。

现有 `src/app/layouts/theme-toggle.tsx` 是登录页面使用的循环切换按钮。Sidebar 当前是单独的三选一菜单，不需要改成循环切换，也不需要复制一套 Theme Provider。

### 5.3 验收标准

- 初次进入时选中真实的当前主题。
- 选择 Light 后根节点使用浅色主题。
- 选择 Dark 后根节点使用深色主题。
- 选择 System 后跟随操作系统主题。
- System 模式下系统偏好变化时 UI 自动更新。
- 刷新后仍保留用户选择。
- System 模式下操作系统偏好变化后，页面根节点和 Toaster 都与当前实际主题同步。当前 `ThemeProvider` 只在媒体查询监听器中更新 DOM class，没有更新 React 状态，`resolvedTheme` 的 `useMemo` 仅依赖 `theme`，因此现有 Toaster 可能保留旧主题；实施时按下文的条件性 Provider 修正方案处理。
- 不刷新页面、不破坏 Sidebar 菜单状态。
- Toast 文案正确。

### 5.4 ThemeProvider 条件性修正方案

若按当前代码复现 System 模式下 Toaster 未同步的问题，允许在本阶段对
`src/integrations/theme/theme-provider.tsx` 做最小修正：

1. 新增 React state 跟踪系统当前偏好（`light` / `dark`）。
2. 初始化时通过 `matchMedia('(prefers-color-scheme: dark)')` 读取当前偏好。
3. 在 effect 中订阅 `MediaQueryList` 的 `change` 事件，并在事件发生时更新该 state；清理时移除监听器。
4. 由 `theme === 'system' ? systemPreference : theme` 推导 `resolvedTheme`。
5. 根节点 class、`theme-color` meta 和 `AppToaster` 都使用同一个响应式 `resolvedTheme`。
6. 不改变 `setTheme` / `resetTheme` 的持久化语义，不引入新的主题模式或依赖。

配套新增 `src/integrations/theme/theme-provider.test.tsx`：使用 jsdom stub `matchMedia`，覆盖初始系统偏好、System 模式媒体查询变化、显式 Light / Dark 不受系统变化影响，以及 `resolvedTheme` 更新。可参考 `console-sidebar-nav.test.tsx` 的 `vi.stubGlobal('matchMedia', ...)` 清理方式，但测试必须能主动触发已注册的 change listener。

## 6. 功能三：退出登录

### 6.1 目标行为

点击 Logout 后：

1. App Footer 接收到路由层传入的 `onLogout` 和 `logoutPending` props。
2. 用户选择 Logout 后，Footer 通过 `onLogout` 通知路由层。
3. 路由层调用 Feature 提供的 `useLogoutMutation()`；Mutation 内部调用现有 `logout()`。
4. 由现有 Auth API 负责后端 Logout、CSRF 清理和 Session 标记清理。
5. Mutation 成功后清理认证 Query。
6. 路由层在 Mutation 成功后使用 TanStack Router 导航到 `/login`，并使用 `replace: true`。
7. 如果退出失败，路由层使用 `toast.info` 提示，停留在当前页面并保留现有会话状态。

### 6.2 实现要求

**禁止在 `src/app` 的 Sidebar / Shell 中导入 Feature。** Logout Mutation 与路由导航统一在 `src/routes` 的路由组装组件中处理。

#### 路由层组装

新增：

`src/routes/-console-page.tsx`

该文件使用 `-` 前缀，按项目 `docs/standards/routing-conventions.md` §3.5 约定作为路由目录内的非路由辅助文件，不进入生成路由树。它负责：

- 从 `#/features/auth` 的公共入口导入 `useLogoutMutation`。
- 调用 TanStack Router 的 `useRouter()`。
- 调用 `useLogoutMutation()`，读取 `mutateAsync` 和 `isPending`。
- 定义 Logout handler：Mutation 失败时执行 `toast.info(t('auth.logout.failed'))` 并立即返回；Mutation 成功后才执行登录页导航。
- 渲染 `<ConsoleShell onLogout={...} logoutPending={...} />`。

成功分支执行：

```tsx
await router.navigate({
  to: '/login',
  replace: true,
})
```

失败分支使用 `toast.info(t('auth.logout.failed'))`，与现有认证交互的提示级别保持一致；不要直接将原始服务端异常或内部错误对象展示给用户。Mutation 失败时不得执行导航。

#### 路由与 App props 透传

- `src/routes/index.tsx` 保留原有认证 `beforeLoad`，将 `component` 改为引用 `ConsolePage`（来自 `./-console-page`）；路由文件继续只负责路由配置与页面入口组合。
- `src/app/layouts/console-shell.tsx` 增加必需的 `onLogout: () => void` 与 `logoutPending: boolean` props，并传给 `ConsoleSidebarFooter`。
- `src/app/layouts/console-sidebar/console-sidebar-footer.tsx` 增加同样的 props；Footer 只负责触发回调、禁用菜单项和呈现 pending 文案，不导入 Mutation、Feature 或 Router。
- `src/features/auth/index.ts` 导出 `useLogoutMutation`，供路由组装组件通过 Feature 公共入口使用。
- 不允许为了绕过规则而让 `src/app` 直接导入 `#/features/auth`，即使导入的是公共 `index.ts` 也不允许。

#### Pending 菜单行为

本计划选择**请求期间保持 DropdownMenu 打开**，使“正在退出登录…”状态真实可见：

- Logout 的 `onSelect` 先调用 `event.preventDefault()`，再调用 `onLogout()`，阻止 Radix 默认关闭菜单。
- `logoutPending` 为 true 时禁用 Logout 菜单项，并把文案替换为本地化 pending 文案。
- Mutation 成功后路由切换卸载 Console 页面；失败后 `logoutPending` 恢复 false，菜单保持打开并恢复 Logout 文案，用户可以重试。
- 不在 Footer 内创建第二份 pending state；pending 状态由路由层 Mutation 传入。

Footer 不负责清理 CSRF Token、Session Storage 或 Query Cache；这些职责已经由 Auth API 和 Mutation 处理。

### 6.3 导出方式

当前 `useLogoutMutation` 定义在：

`src/features/auth/api/auth-mutations.ts`

但当前 `src/features/auth/index.ts` 尚未导出它。

实施时优先从 Feature 公共入口导出：

```ts
export { useLogoutMutation } from './api/auth-mutations'
```

然后仅由 `src/routes/-console-page.tsx` 从 `#/features/auth` 导入。路由层访问 Feature 公共接口符合 Architecture Guard；`src/app` 不得导入 Feature 公共入口或 Feature 内部文件。

若实施前 Feature 导出结构已发生变化，应以实际源码为准，不重复创建同名导出。

### 6.4 Logout 文案

当前语言资源中已有：

- `layout.author.logout`
- `common.cancel`

但没有专门的 Logout pending / failed 文案。

按实际 UI 需要，在两个语言文件中增加对应翻译，建议放在 `auth.logout` 下：

| Key                   | 简体中文示例               | English 示例                          |
| --------------------- | -------------------------- | ------------------------------------- |
| `auth.logout.pending` | 正在退出登录…              | Signing out…                          |
| `auth.logout.failed`  | 退出登录失败，请稍后重试。 | Failed to sign out. Please try again. |

失败提示必须使用 `toast.info`，与现有认证表单错误提示保持一致；不强制增加成功 Toast：成功后会立即跳转到登录页，避免短暂 Toast 与页面切换产生重复反馈。

### 6.5 错误与边界行为

| 情况                         | 预期行为                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| Logout API 成功              | 清理认证状态并导航到 `/login`                                                         |
| 后端返回 `401 AUTH_REQUIRED` | 现有 Auth API 将其视为已完成退出，随后正常导航                                        |
| 网络错误                     | 不导航；现有 Auth API 恢复 Logout 标记；显示失败反馈                                  |
| 后端返回其他错误             | 不导航；保留会话状态；显示失败反馈                                                    |
| 请求进行中再次点击           | 禁止重复触发                                                                          |
| Logout 后进入公开登录路由    | 由现有 `_public` 路由守卫重新检查会话；退出成功后的 `/login` 导航使用 `replace: true` |

注意：

- 不允许在请求发出前就清除认证状态。
- 不允许在请求失败时强制跳转登录页。
- 不允许捕获错误后仍执行登录页导航。
- 不绕过后端 Logout API。

### 6.6 验收标准

- 点击 Logout 会触发真实的 Logout Mutation。
- 网络面板能看到 `POST /api/v1/user/auth/logout`。
- 成功后 CSRF Token 和会话标记清理。
- 成功后认证 Query 被移除。
- 成功后导航至 `/login`，并替换当前历史记录。
- Logout 的 `401 AUTH_REQUIRED` 能正常完成本地退出流程。
- 网络错误和服务端错误时页面不跳转。
- 请求失败时用户仍可继续操作当前会话。
- Pending 时不能重复点击触发请求。
- 错误反馈使用当前界面语言。
- 不产生未处理 Promise Rejection。

## 7. 文件变更清单

预计实施范围如下：

| 文件                                                              | 变更类型   | 目的                                                                                    |
| ----------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| `src/app/layouts/console-sidebar/console-sidebar-footer.tsx`      | 修改       | 接入 Locale / Theme；接收 `onLogout` 与 `logoutPending` props；不导入 Feature 或 Router |
| `src/app/layouts/console-shell.tsx`                               | 修改       | 增加并向 Footer 透传 Logout props                                                       |
| `src/features/auth/index.ts`                                      | 修改       | 通过 Feature 公共入口导出 `useLogoutMutation`                                           |
| `src/routes/-console-page.tsx`                                    | 新增       | 在路由层组合 Logout Mutation、Toast、导航和 ConsoleShell                                |
| `src/routes/index.tsx`                                            | 修改       | 保留 beforeLoad，组件入口改为 `ConsolePage`                                             |
| `src/integrations/i18n/locales/zh-CN.json`                        | 修改       | 增加必要的语言切换失败和 Logout pending / failed 翻译                                   |
| `src/integrations/i18n/locales/en.json`                           | 修改       | 增加对应英文翻译                                                                        |
| `src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx` | 新增       | 只测试 Footer props、菜单禁用/pending、回调触发与视觉结构                               |
| `src/routes/-console-page.test.tsx`                               | 新增       | 测试 Mutation 调用、成功后导航、失败不导航和 `replace: true`                            |
| `src/integrations/theme/theme-provider.tsx`                       | 条件性修改 | 仅当 System 模式下 `resolvedTheme` 不随操作系统变化更新时，按 §5.4 补齐最小响应式状态   |
| `src/integrations/theme/theme-provider.test.tsx`                  | 条件性新增 | 使用 matchMedia stub 验证系统偏好变化和 resolvedTheme                                   |

如果测试文件已在实施开始前新增，应先检查并复用，不要重复创建。

### 明确不需要修改的文件

- `src/integrations/i18n/locale-provider.tsx`
- `src/integrations/theme/theme-provider.tsx`（默认不修改；仅按 §5.4 验收结果决定是否进行最小修正）
- `src/features/auth/api/auth-api.ts`
- `src/features/auth/api/auth-mutations.ts`（除非实际审查发现接口需要修正）
- `src/features/auth/api/auth-route-guards.ts`
- `src/app/providers/auth-session-bridge.tsx`
- `src/app/providers/app-providers.tsx`
- Sidebar 导航及动画文件
- `src/routeTree.gen.ts`

Architecture Guard 约束：`src/app/**` 只接收路由层传入的 Logout props，不允许 import `src/features/**`；只有 `src/routes/-console-page.tsx` 可以从 Feature 公共 `index.ts` 导入 Logout Mutation。

## 8. 测试计划

测试按架构边界拆分：Footer 只验证 UI props 和回调；路由组装组件验证 Feature Mutation 与 Router 导航；ThemeProvider 单独验证系统媒体偏好同步。不得在 Footer 测试里直接 mock 或调用 Feature Mutation。

### 8.1 语言切换测试

- 当前语言为 zh-CN 时，中文 Radio Item 选中。
- 当前语言为 en 时，English Radio Item 选中。
- 选择另一语言后调用 `setLocale`。
- `setLocale` Promise 成功后使用全局 `i18n.t` 生成新语言 Toast，而不是使用切换前闭包里的 `t`。
- `setLocale` reject 时被 `try/catch` 捕获，不出现未处理 Promise Rejection，并显示本地化失败提示。
- RadioGroup handler 对异步函数调用使用 `void`，不触发 `no-floating-promises`。
- 菜单保持原有交互行为。
- 切换异常时不产生未处理 Promise Rejection。

### 8.2 主题切换测试

- 当前主题为 light 时，Light Radio Item 选中。
- 当前主题为 dark 时，Dark Radio Item 选中。
- 当前主题为 system 时，System Radio Item 选中。
- 选择每个主题时调用正确的 `setTheme`。
- 切换成功后显示正确 Toast。
- System 模式下操作系统切换深浅色时，根节点 class 和 `resolvedTheme` 都同步更新。
- System 模式下 Toaster 使用更新后的 `resolvedTheme`；如需修正 Provider，必须增加对应回归测试。
- 不影响原有菜单开合行为。

ThemeProvider 测试位于 `src/integrations/theme/theme-provider.test.tsx`，独立验证 `matchMedia` 的初值和 change 事件；当主题为 `system` 时更新 `resolvedTheme`，显式 `light` / `dark` 时不被系统变化覆盖。

### 8.3 Footer Logout props 测试

- Footer 点击 Logout 时调用传入的 `onLogout`。
- `logoutPending` 为 true 时菜单项被禁用且显示 pending 文案。
- `onSelect` 阻止默认关闭，确保 pending 文案在请求期间可见。
- `logoutPending` 为 false 时显示正常 Logout 文案。
- Footer 不导入 Feature Mutation、Router 或 auth API。

### 8.4 Route assembler 测试

文件：`src/routes/-console-page.test.tsx`

- 点击 Footer 触发的 `onLogout` 会调用 `mutateAsync`。
- 在 Mutation 尚未 resolve 时不发生导航。
- Mutation resolve 后导航至 `/login`，且 `replace: true`。
- Mutation reject 时不导航。
- Mutation reject 时使用 `toast.info` 显示本地化失败反馈。
- Mutation pending 状态透传到 ConsoleShell / Footer。
- 重复触发时由 Mutation 的 pending 状态和现有 logout single-flight 共同防止并发操作。

### 8.5 回归测试

- Sidebar Footer 仍显示原有用户头像、名称和 SidebarTrigger。
- Theme、Language 子菜单仍正常打开。
- `keepMenuOpen` 行为不被破坏。
- 折叠 Sidebar 时原有布局行为保持不变。
- 登录/注册页面原有的 LocaleToggle 和 ThemeToggle 继续工作。
- Profile 菜单项不因本次改动发生意外行为变化。

### 8.6 现有认证测试复用

以下已有测试继续作为底层行为保障，不应重复实现相同逻辑：

- `src/features/auth/api/auth-api.test.ts`
- `src/features/auth/api/auth-api.integration.test.ts`
- `src/features/auth/api/auth-queries.test.tsx`
- `src/app/providers/auth-session-bridge.integration.test.tsx`

### 8.7 Architecture Guard 回归

- 确认 `src/app/layouts/console-sidebar/console-sidebar-footer.tsx` 没有 Feature 导入。
- 确认 `src/app/layouts/console-shell.tsx` 没有 Feature 导入。
- 确认 `src/routes/-console-page.tsx` 只从 `#/features/auth` 公共入口导入，不使用 Feature deep import。
- 保留并通过现有 Architecture Guard fixture 测试，尤其是 `src/app/layouts/forbidden-feature.ts` 必须继续被拦截。

## 9. 实施步骤

### Step 0 — 实施前复核

- 重新读取 Sidebar Footer 和关联文件。
- 检查当前 Git 分支与工作区状态。
- 确认 Hook、Mutation、路由 API 未发生变化。
- 确认 `src/app` 与 `src/features` 的 Architecture Guard 规则与当前 lint 配置一致。
- 确认测试文件是否已存在。
- 保留所有既有未提交改动，不回滚或覆盖无关文件。

### Step 1 — 语言切换接入

- 引入 `useLocale`。
- 绑定真实当前语言。
- 实现 RadioGroup 选择回调。
- 复用 Toast 文案。
- 增加对应测试。

### Step 2 — 主题切换接入

- 引入 `useTheme`。
- 绑定真实当前主题。
- 实现 RadioGroup 选择回调。
- 复用 Toast 文案。
- 验证 System 模式下 `resolvedTheme` 与 Toaster 是否随系统偏好变化；若存在滞后，按 §5.4 最小修正 ThemeProvider。
- 增加 Sidebar 主题选择测试；如修改 Provider，同时增加 `theme-provider.test.tsx`。

### Step 3 — Logout 接入

- 通过 Feature 公共入口导出 Logout Mutation。
- 新增 `src/routes/-console-page.tsx`，在路由层组合 Mutation、Toast 与导航。
- 修改 `src/routes/index.tsx` 使用 `ConsolePage`，保留原有认证 beforeLoad。
- 修改 `ConsoleShell` 与 Footer，只通过 props 透传 `onLogout` / `logoutPending`。
- Footer 阻止 DropdownMenu 默认关闭，让 Pending 状态可见；pending 时禁用 Logout 项。
- 成功后由路由层 replace 导航至 `/login`；失败时用 `toast.info` 显示本地化反馈，不导航。
- 补齐必要的中英文文案。
- 分别增加 Footer props 测试和 Route assembler 测试。

### Step 4 — 统一回归

- 执行 Sidebar Footer、Route assembler 和（如已实施条件性修正）ThemeProvider 测试。
- 执行认证相关测试。
- 执行项目完整检查，包含 lint、typecheck、tests、API 生成一致性和 production build：

```bash
pnpm check:full
```

- 检查 Architecture Guard 未因 App / Feature 依赖方向而失败。
- 浏览器手动验证语言、主题、Logout 的真实交互。
- 检查 LocalStorage、根节点 class、Toast、网络请求与最终路由。

## 10. 风险与防护

| 风险                                            | 防护                                                                                     |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| RadioGroup 仍使用硬编码值                       | 选中值必须来自 Provider Hook                                                             |
| RadioGroup 输出类型是 string                    | 对输入值做白名单约束后再调用 Hook                                                        |
| 语言切换后只改变 Sidebar                        | 必须调用全局 LocaleProvider 的 setLocale                                                 |
| 主题菜单显示与实际主题不一致                    | 必须由 ThemeProvider 的 theme 驱动                                                       |
| System 模式下 Toaster 保留旧主题                | 验证 `resolvedTheme` 是否随操作系统变化更新；必要时只修正 ThemeProvider 的响应式状态同步 |
| Logout 成功但停留在旧页面                       | 成功后由路由层组装组件主动导航                                                           |
| Logout 失败却进入登录页                         | 导航必须位于 mutateAsync 成功分支                                                        |
| 失败时清除了有效凭据                            | 不手动清理；复用现有 Auth API 的失败恢复                                                 |
| 连续点击触发多个请求                            | 使用 isPending 禁用，并复用 logout 的请求去重                                            |
| 认证 Query 未清除                               | 复用现有 useLogoutMutation 的 onSuccess                                                  |
| Toast 文案固定为某种语言                        | 使用 i18next 翻译 Key                                                                    |
| 语言切换后 Toast 使用旧语言                     | await `setLocale` 后用全局 `i18n.t`，不使用切换前闭包的 `t`                              |
| setLocale Promise 未处理                        | 事件入口使用 `void` 调用，异步函数内部 `try/catch`                                       |
| src/app 导入 Feature 被 Architecture Guard 拦截 | Mutation 与 Router 只在 `src/routes/-console-page.tsx` 组装，App 层只接 props            |
| Logout pending 菜单关闭导致状态不可见           | Logout onSelect 调用 preventDefault，保持菜单打开并展示禁用的 pending item               |
| Logout 失败反馈与既有认证 UX 不一致             | 使用 `toast.info`，不使用 `toast.error`                                                  |
| 改动影响 Auth 页面顶部控件                      | 不修改 LocaleToggle / ThemeToggle 的现有职责                                             |
| 改动影响 Sidebar 外观                           | 保持原 DOM 层级和现有 Tailwind 视觉类，除必要 Pending 文案外不调整布局                   |

## 11. 最终验收清单

### 语言

- [ ] 当前语言与 RadioGroup 选中值一致。
- [ ] 中文和 English 可互相切换。
- [ ] 整个 Console 同步更新。
- [ ] 刷新后语言选择保留。
- [ ] HTML lang 属性正确。
- [ ] Toast 语言正确。
- [ ] 语言切换成功提示由全局 `i18n.t` 生成。
- [ ] `setLocale` 异步失败被显式捕获。

### 主题

- [ ] 当前主题与 RadioGroup 选中值一致。
- [ ] Light 可用。
- [ ] Dark 可用。
- [ ] System 可用。
- [ ] 操作系统主题变化能够同步。
- [ ] 刷新后主题选择保留。
- [ ] Toaster 同步主题。
- [ ] 如修改 ThemeProvider，`theme-provider.test.tsx` 的 matchMedia change 测试通过。

### 退出登录

- [ ] 点击后调用现有 Logout Mutation。
- [ ] Pending 期间禁止重复触发。
- [ ] 成功后清理认证状态。
- [ ] 成功后 replace 导航至 `/login`。
- [ ] 401 AUTH_REQUIRED 按已完成退出处理。
- [ ] 网络错误时不跳转。
- [ ] 服务端错误时不跳转。
- [ ] 错误提示本地化。
- [ ] 不绕过后端 Logout API。
- [ ] pending 期间菜单保持打开，pending 文案可见。
- [ ] App / Footer 不 import Feature；仅 Route assembler 从 Feature 公共入口导入 Mutation。

### 工程质量

- [ ] Sidebar Footer 视觉和原交互保持一致。
- [ ] 登录页面原有语言/主题控件不受影响。
- [ ] 没有新增重复 Provider 或全局 Store。
- [ ] 没有新增不必要依赖。
- [ ] `pnpm check:full` 通过。
- [ ] 浏览器手动验收通过。

## 12. 本阶段交付边界

本计划对应的实施交付仅包含：

- Sidebar 底部 Language 的真实语言切换。
- Sidebar 底部 Theme 的真实主题切换。
- Sidebar 底部 Logout 的真实认证退出和登录页导航。
- 路由层 Console 页面组装组件，以及 ConsoleShell / Footer 的 Logout props 透传。
- 必要的 Feature 公共导出、翻译文案、分层交互测试和条件性 ThemeProvider 修正。

本阶段完成后，Sidebar 底部三个入口从静态 UI 变成真正可用的应用功能。

**最终原则：复用已有实现、最小化改动、保留原有视觉、保证认证退出语义正确。**

本文件是实施计划，不代表实施授权；执行源码修改前仍需按本计划逐步实施和验证。
