# Console 业务独立路由、认证布局与侧边栏导航绑定实施计划

> **文档状态：** 已实施（2026-12-13），认证父路由缓存与测试已同步
> **计划版本：** 1.9
> **目标项目：** E:\full-stack\console
> **目标路由目录：** E:\full-stack\console\src\routes
> **参考项目（只读）：** E:\full-stack\shadcn-admin
> **计划日期：** 2026-12-13
> **本阶段范围：** 认证父路由、ConsoleShell 内容插槽、业务空白占位路由、侧边栏导航绑定及验证

---

## 1. 目标与实施原则

### 1.1 本阶段目标

为 Console 现有业务入口建立独立、可直接访问的 URL，并让侧边栏导航真正使用 TanStack Router 进行路由跳转。

本阶段包含以下四个业务入口：

| 业务模块             | URL               | 本阶段页面内容                      |
| -------------------- | ----------------- | ----------------------------------- |
| Console 首页         | /                 | 保留现有 Console 外壳，页面内容为空 |
| 用户管理（Users）    | /users            | 空白占位                            |
| 个人资料（Profile）  | /account/profile  | 空白占位                            |
| 会话管理（Sessions） | /account/sessions | 空白占位                            |

同时完成：

1. 将认证守卫提升为 _authenticated 路由分组的统一父级守卫。
2. 让认证父路由统一挂载现有 ConsoleShell。
3. 通过 children 插槽和 TanStack Router 的 Outlet 承载各个子路由。
4. 将侧边栏 Users、Profile、Sessions 绑定到上述 URL。
5. 根据当前 URL 显示正确的导航活动状态。
6. 支持直接打开业务 URL、刷新、浏览器前进/后退和移动端导航。

### 1.2 页面占位的定义

本阶段的业务页面只注册路由，不开发业务页面。

遵守“路由文件只引用页面组件，不在路由配置中内联定义组件”的个人规则。首页索引路由和三个业务子路由统一引用共享空页面组件：

```tsx
import { EmptyRoutePage } from '#/routes/-empty-route-page'

export const Route = createFileRoute('/...')({
  component: EmptyRoutePage,
})
```

共享组件文件为 src/routes/-empty-route-page.tsx，只导出一个返回 null 的 EmptyRoutePage。四个路由文件都通过 component: EmptyRoutePage 引用它，不允许写 component: () => null，也不允许在路由文件中声明临时页面组件。

允许存在的内容仅限路由配置，例如 createFileRoute、对共享页面组件的引用和必要的路由级配置。

不允许在三个业务占位页面中添加：

- 标题、卡片、表格、表单、按钮等业务 UI
- API 请求或 Query Hook
- 业务状态和交互
- 页面专属布局
- 临时演示内容

### 1.3 实施边界

- 参考项目 E:\full-stack\shadcn-admin 全程只读，绝不修改。
- 仅修改目标项目 E:\full-stack\console 中本计划列出的文件。
- 不安装新依赖。
- 不创建 Git 分支。
- 不提交 Git Commit。
- 不擅自暂存文件。
- 不回退或覆盖用户现有修改。
- 不手工编辑自动生成的 src/routeTree.gen.ts。
- 不修改后端项目和 OpenAPI 契约。

---

## 2. 已检查的项目现状

### 2.1 目标项目技术与规范

目标项目采用：

- TanStack Start，SPA 模式
- TanStack Router 文件路由
- React、TypeScript、Vite
- Axios、Orval、TanStack Query
- Tailwind CSS 4、Shadcn UI

项目规范文件：

- AGENTS.md
- docs/standards/routing-conventions.md

必须遵守的现有规则：

1. src/routes/ 是路由定义的唯一目录。
2. 采用目录式文件路由与 Pathless Layout。
3. 公开区域使用 _public/，认证区域使用 _authenticated/。
4. route.tsx 表示父路由节点，index.tsx 表示该节点的索引页。
5. 路由文件只负责路由配置和页面组件引用；禁止在路由定义中内联创建页面组件。
6. routeTree.gen.ts 必须由 TanStack Router 自动生成，禁止手工修改。
7. 代码路径别名使用 #/，不使用 @/。
8. 改动完成前执行 pnpm check。

### 2.2 当前路由结构

检查时目标项目已有：

```text
src/routes/
├── __root.tsx
├── index.tsx
├── -console-page.tsx
├── -console-page.test.tsx
├── -index.test.tsx
├── -public-route.test.tsx
├── _authenticated/
│   └── account/
└── _public/
    ├── route.tsx
    ├── login.tsx
    └── register.tsx
```

当前 _authenticated/ 目录尚无 route.tsx，因此目前并未形成真正的认证父路由。

当前 index.tsx 直接执行 requireAuthenticatedRoute(context.queryClient)，然后挂载 ConsolePage。

### 2.3 当前 ConsolePage 与 ConsoleShell

src/routes/-console-page.tsx 中的 ConsolePage 当前负责：

- 读取当前用户 Query。
- 解析作者昵称和头像 URL。
- 发起退出登录 Mutation。
- 管理退出确认弹窗。
- 显示退出成功或失败反馈。
- 挂载 ConsoleShell。

以上已有功能必须保留，不在本阶段重构其业务行为。

src/app/layouts/console-shell.tsx 当前负责：

- SidebarProvider
- 侧边栏主体
- 顶部区域
- 作者信息与退出登录区域
- SidebarInset 内容区域

但当前内容区域最后是一个空的 flex-1 div，没有子路由内容插槽。

### 2.4 当前侧边栏数据

src/app/layouts/console-sidebar/console-sidebar-data.ts 当前配置：

```text
Account
├── Profile
└── Sessions

Users
```

当前交互：

- Account 当前点击只切换到本地二级菜单面板，尚未更新 URL；本阶段将其改为默认导航到第一个子页面 Profile（/account/profile），并同时打开二级菜单面板。
- 二级菜单有返回按钮。
- Profile 和 Sessions 当前是普通按钮，没有路由目标。
- Users 当前是普通按钮，没有导航行为。
- 当前二级面板已有 220ms 动画、动画清理逻辑、移动端和折叠状态处理。

本阶段应在保留既有面板交互的基础上增加路由导航，不重做侧边栏视觉与动画。

### 2.5 参考项目结论

参考项目 E:\full-stack\shadcn-admin 使用：

- src/routes/_authenticated/route.tsx 统一认证守卫和认证布局。
- src/routes/_authenticated/index.tsx 作为认证区首页。
- src/routes/_authenticated/account/profile.tsx 作为个人资料页面。
- src/routes/_authenticated/account/sessions.tsx 作为会话页面。
- src/routes/_authenticated/users/index.tsx 作为用户页面。
- 页面路由通过 component 挂载页面或占位组件。

参考项目的具体认证服务、布局组件、业务 Feature 和 API 不复制到 Console；仅参考其文件路由组织方式。

---

## 3. 最终路由结构

实施后目标结构：

```text
src/routes/
├── __root.tsx
│
├── _public/
│   ├── route.tsx
│   ├── login.tsx
│   └── register.tsx
│
├── _authenticated/
│   ├── route.tsx
│   ├── index.tsx
│   │
│   ├── users/
│   │   └── index.tsx
│   │
│   └── account/
│       ├── profile.tsx
│       └── sessions.tsx
│
├── -empty-route-page.tsx
│
├── -console-page.tsx
├── -console-page.test.tsx
├── -authenticated-route.test.tsx
├── -placeholder-routes.test.tsx
└── -public-route.test.tsx
```

说明：

- 删除旧的 src/routes/index.tsx，将根路径页面迁移到 _authenticated/index.tsx。
- 将原 src/routes/-index.test.tsx 重命名为 src/routes/-authenticated-route.test.tsx；不保留旧文件，也不新增重复的父守卫测试。
- _authenticated/route.tsx 是 Pathless Layout，不会产生额外 URL 段。
- users/index.tsx 映射为 /users。
- account/profile.tsx 映射为 /account/profile。
- account/sessions.tsx 映射为 /account/sessions。
- account/ 仅用于组织账户子路由，不单独创建 /account 页面。
- 不为 Users 或 Account 额外创建没有共享布局需求的 route.tsx。

### 3.1 URL 与路由映射

| 文件                                | 路由 ID / 匹配路径               | 对外 URL            |
| ----------------------------------- | -------------------------------- | ------------------- |
| _authenticated/route.tsx            | /_authenticated                  | Pathless，无 URL 段 |
| _authenticated/index.tsx            | /_authenticated/                 | /                   |
| _authenticated/users/index.tsx      | /_authenticated/users/           | /users              |
| _authenticated/account/profile.tsx  | /_authenticated/account/profile  | /account/profile    |
| _authenticated/account/sessions.tsx | /_authenticated/account/sessions | /account/sessions   |

最终路径类型以 TanStack Router 自动生成的类型为准，不手工猜测或修改生成文件。

---

## 4. 认证父路由设计

### 4.1 新增文件

src/routes/_authenticated/route.tsx

使用 createFileRoute('/_authenticated') 注册认证父路由。

### 4.2 统一认证守卫

父路由的 beforeLoad 调用现有：

```ts
requireAuthenticatedRoute(context.queryClient)
```

要求：

1. 保留当前认证行为。
2. 未认证用户继续按当前规则重定向至 /login。
3. 认证校验失败的处理语义保持现状，不擅自将服务不可用等错误伪装为已认证。
4. 已认证用户可以继续访问该父路由下的所有业务子路由。
5. 所有业务子路由不再各自重复实现认证检查。
6. 不新建认证 API，不重复实现会话恢复、CSRF 或权限判断。
7. 不改变 _public/route.tsx 的登录态检查和重定向逻辑。

### 4.3 认证父布局组件

认证父路由继续复用当前 ConsolePage 作为布局承载组件。

路由职责结构示意：

```tsx
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    await requireAuthenticatedRoute(context.queryClient)
  },
  component: ConsolePage,
})
```

以上为结构示意，实际导入路径、错误处理和类型以当前代码为准。

本阶段不新增一套重复的认证布局组件，也不为了命名统一进行无关重命名。

### 4.4 现有根首页认证逻辑迁移

现有 src/routes/index.tsx 的认证守卫上移至 _authenticated/route.tsx。

要求：

- 根路径仍然为 /。
- 认证守卫只由父路由承担。
- 不在首页索引路由重复请求或重复判断。
- 更新原有守卫测试，确保父路由行为与迁移前一致。

---

## 5. ConsolePage 与 ConsoleShell 内容插槽

### 5.1 设计决定

**已由用户明确同意：通过 ConsoleShell 的 children 插槽承载当前子路由。**

保留当前 ConsolePage 的用户信息和退出登录逻辑，让它成为认证父路由的布局组件。

### 5.2 修改 ConsolePage

文件：src/routes/-console-page.tsx

新增使用 TanStack Router 的 Outlet：

```tsx
import { Outlet } from '@tanstack/react-router'
```

将当前 ConsoleShell 调用调整为由子路由内容填充：

```tsx
<ConsoleShell
  authorName={authorName}
  authorAvatarUrl={authorAvatarUrl}
  onLogout={handleLogoutRequest}
  logoutPending={logoutMutation.isPending}
>
  <Outlet />
</ConsoleShell>
```

不得删除或绕过当前用户数据查询、头像 URL 处理、退出确认、Mutation 防重入及通知逻辑。

### 5.3 修改 ConsoleShell Props

文件：src/app/layouts/console-shell.tsx

增加 children 属性：

```ts
type ConsoleShellProps = {
  // 保留已有 Props
  children: ReactNode
}
```

实际实现需要从 React 类型入口导入 ReactNode，遵守当前项目 import 规范。

将原本空的内容占位：

```tsx
<div className="flex-1" />
```

替换为：

```tsx
<div className="flex-1">{children}</div>
```

如现有布局的高度、滚动或语义需要调整，必须以保持当前外观和布局行为为前提，不额外设计新 UI。

### 5.4 布局验收

- 每次进入认证区域只挂载一份 ConsoleShell。
- 子路由通过 Outlet 显示在相同内容区域。
- 在 Users、Profile、Sessions 间切换不重复创建认证外壳。
- 侧边栏、顶部区域、作者信息和退出操作持续存在。
- 当前页面内容为空，不渲染额外占位文本或卡片。

---

## 6. 新增空白业务路由

### 6.1 首页索引路由

新增 src/routes/_authenticated/index.tsx，URL 为 /。

首页索引路由通过 component: EmptyRoutePage 引用共享空页面组件；ConsoleShell 由认证父路由统一提供。

### 6.2 用户管理路由

新增 src/routes/_authenticated/users/index.tsx，URL 为 /users。

路由配置通过 component: EmptyRoutePage 引用共享组件；不在路由文件中内联声明页面组件。

### 6.3 个人资料路由

新增 src/routes/_authenticated/account/profile.tsx，URL 为 /account/profile。

路由配置通过 component: EmptyRoutePage 引用共享组件；不在路由文件中内联声明页面组件。

### 6.4 会话管理路由

新增 src/routes/_authenticated/account/sessions.tsx，URL 为 /account/sessions。

路由配置通过 component: EmptyRoutePage 引用共享组件；不在路由文件中内联声明页面组件。

### 6.5 占位页面统一约束

新增 src/routes/-empty-route-page.tsx，导出共享页面组件 EmptyRoutePage。该组件只返回 null，不包含任何 UI、状态、Hook 或副作用。首页索引、Users、Profile、Sessions 四个路由必须统一通过 component: EmptyRoutePage 引用共享组件；禁止在各路由文件内联定义页面组件或重复定义空组件。

上述路由：

- 不导入 Feature 页面。
- 不请求 API。
- 不使用 Query Hook。
- 不新增表单、列表或标题。
- 不新增页面级状态。
- 不自行挂载 ConsoleShell。
- 不重复执行认证守卫。
- 保持严格的 TypeScript 路由路径类型。

---

## 7. 侧边栏路由绑定设计

> **本阶段纳入实施范围。** 不再把侧边栏路由绑定留到下一阶段。

### 7.1 当前数据结构调整

文件：src/app/layouts/console-sidebar/console-sidebar-data.ts

当前配置中的 Account、Profile、Sessions、Users 需要明确区分：

- Account：带有默认落点的二级菜单入口。点击 Account 时，导航到第一个子页面 Profile（`/account/profile`），并打开 Account 二级面板。
- Users：直接导航到 /users。
- Profile：直接导航到 /account/profile。
- Sessions：直接导航到 /account/sessions。

建议在导航数据中为导航入口增加明确的 to 路由目标：Account 父项的默认目标指向第一个子项 Profile；Profile 和 Sessions 各自保留独立目标。

路由目标应使用 TanStack Router 生成路径能够验证的类型或明确的路径联合类型，避免把普通任意字符串当作路由路径。

数据语义示意：

```ts
Account: {
  id: 'account',
  to: '/account/profile', // 默认落点：第一个子页面 Profile
  children: [
    { id: 'profile', to: '/account/profile' },
    { id: 'sessions', to: '/account/sessions' },
  ],
}

Users: {
  id: 'users',
  to: '/users',
}
```

以上为结构示意，不要求照搬为实际对象语法；保留现有 label、icon 和类型组织方式。

### 7.2 使用 TanStack Router Link

文件：src/app/layouts/console-sidebar/console-sidebar-nav.tsx

将真正需要导航的菜单项改为 TanStack Router 的 Link。

当前项目的 SidebarMenuButton 已支持 asChild 和 isActive。

建议采用：

```tsx
<SidebarMenuButton asChild isActive={isActive}>
  <Link to="/users">...</Link>
</SidebarMenuButton>
```

Account 父项以及二级菜单中的 Profile、Sessions 均使用 TanStack Router Link。Account 父项的 Link 目标是第一个子页面 `/account/profile`，而不是仅打开本地二级面板的普通按钮。

要求：

1. Users 点击后导航到 `/users`。
2. Account 点击后默认导航到第一个子页面 `/account/profile`，并显示 Account 二级面板。
3. Profile 点击后导航到 `/account/profile`。
4. Sessions 点击后导航到 `/account/sessions`。
5. Account 父项是一个具有默认子页面目标的导航入口，不是单纯的展开按钮。
6. 使用语义化链接，不继续使用无导航行为的普通 button 伪装页面链接。
7. 不创建独立的 `/account` 页面或 URL；Account 的默认落点直接使用 `/account/profile`。
8. Account 二级面板中的返回按钮继续是本地面板控制按钮，不变成 URL 导航；点击返回只收起二级面板，不改变当前页面 URL。
9. 不改变现有菜单 label、图标及二级面板层级。

### 7.3 当前路由活动状态

通过 TanStack Router 当前路由状态读取当前 pathname，并驱动菜单活动状态。

活动规则：

| 当前 URL          | 应处于活动状态                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------- |
| /users            | Users                                                                                         |
| /account/profile  | Account（逻辑分组）；Profile（Account 二级面板可见时的活动项；手动返回主面板后显示 Account）  |
| /account/sessions | Account（逻辑分组）；Sessions（Account 二级面板可见时的活动项；手动返回主面板后显示 Account） |
| /                 | 不选中上述业务子项                                                                            |

活动状态使用现有 Sidebar 组件的 isActive 能力，不新建自定义高亮组件或视觉系统。二级面板打开时主面板的 Account 父项不可见，因此只对当前可见的 Profile 或 Sessions 叶子项呈现视觉 active；Account 的逻辑分组归属由当前路径表达。当用户手动收起二级面板返回主面板时，Account 父项根据 /account/* 路径呈现 active。测试分别验证逻辑分组归属和可见活动项，不要求隐藏的父项同时处于可见/active DOM 状态。

进入 Account 二级面板的 primary → secondary 动画期间，正在退出的主面板不得把 Account 父项渲染为 active；只有面板稳定在 primary（手动返回后）或折叠态主面板中才显示 Account active。否则会先高亮 Account、再切换到 Profile，产生视觉闪烁。

反向的 secondary → primary 动画允许进入的主面板 Account 与退出的二级面板 Profile 在 220ms 动画期间同时 active，作为两侧反向滑动的交接观感；动画结束后仅 Account active。这是有意的视觉例外，不属于闪烁 bug。

### 7.4 Account 二级面板与路由状态同步

必须考虑直接访问 URL，而不只是点击菜单的情况。

Account 的交互规则：点击主菜单中的 Account，等同于进入其默认子页面 Profile：URL 导航到 `/account/profile`，Account 二级面板同时打开，Profile 成为当前活动项。不能只打开菜单却停留在原 URL，也不能只改变 URL 却没有显示对应二级面板。

例如用户直接打开 /account/profile，侧边栏应自动显示 Account 二级面板，并将 Profile 标记为当前项。

同理，/account/sessions 应显示 Account 二级面板，并将 Sessions 标记为当前项。

当路由从账户区域切换至 /users 或 / 时，侧边栏应恢复到主菜单面板。

当浏览器执行前进/后退时，活动项和面板状态也应与当前 URL 保持一致：进入任一 Account 子路由时显示 Account 二级面板；离开 Account 路由时恢复主菜单。用户主动点击二级面板返回按钮属于本地面板收起操作，不改变 URL；此时主菜单中的 Account 仍可标记为所属分组活动项。再次点击 Account 时，应再次打开二级面板并导航到默认页面 Profile。

实现时应复用现有面板状态与动画流程，避免：

- 路由状态和本地 panel 状态长期不一致。
- 快速导航时动画清理定时器泄漏。
- 已经进入账户子路由却只显示主菜单。
- 浏览器返回后仍然高亮旧菜单。
- 切换路由时创建额外的 SidebarProvider。

**路由与本地面板状态同步算法（必须落实）：**

1. 首次挂载时读取 pathname：/account/profile 或 /account/sessions 打开 Account 二级面板并激活对应叶子项；/users 或 / 显示主面板。
2. 只在 pathname 实际变化时运行路由同步。非账户区域进入 /account/* 时打开二级面板；账户子路由之间切换时确保二级面板打开；离开账户区域到 /users 或 / 时回到主面板。
3. 用户点击返回按钮时只收起二级面板，不导航、不改变 URL，并记录当前 pathname 为手动收起路径。同一路径的普通重渲染或重复 effect 不得自动重开。此时主面板中的 Account 父项仍按 /account/* 显示 active。
4. 再次点击 Account 时清除当前路径的手动收起标记，立即请求打开二级面板，并通过 Link 导航到默认页面 /account/profile。即使当前已经位于 /account/profile、pathname 不变化，也必须打开面板。
5. 浏览器前进/后退只要导致 pathname 实际改变，就根据新路径重置手动收起标记并同步面板；若 pathname 未变，不覆盖用户对当前路径的手动收起操作。
6. 动画期间不能因 isTransitioningRef.current 而静默丢弃面板请求。使用单一面板状态协调器记录最新目标状态，当前动画清理完成后应用队列中的最新目标。Account Link 的导航可以发生，但 pathname 触发的面板请求必须进入同一队列，确保动画最终结束时 URL 和面板一致。

可使用 lastObservedPathnameRef 跟踪上次处理的 pathname，使用 manuallyDismissedPathRef 记录手动收起所处路径。手动收起标记只在 pathname 真正改变或用户再次点击 Account 时清除，不得因同路径重渲染清除。

### 7.5 移动端导航

当前侧边栏基于 SidebarProvider，并区分移动端与桌面端。`setOpen` 控制桌面折叠，不是移动端 Sheet 开关。

本阶段移动端导航保持 Sheet 打开，不主动关闭：

- 移动端选择 Users/Profile/Sessions 后，Link 导航正常完成，活动项在侧边栏内部更新，Sheet 保持打开。
- Account 父项点击后导航到默认 Profile 并打开二级面板；无论 pathname 是否变化，Sheet 都保持打开。
- 不调用 `setOpenMobile(false)`；移动端 Sheet 只在用户主动操作（遮罩、关闭按钮、触发器）时收起。
- 不因 pathname 变化自动关闭移动端 Sheet。
- 桌面端不因导航而改变折叠/展开状态。
- Account 二级面板返回按钮只收起面板、不改变当前 URL；主菜单中的 Account 作为分组活动项保留当前账户路由状态。
- 不破坏当前 reduced-motion 行为和 220ms 面板动画。
- 不新增动画库。

### 7.6 侧边栏交互边界

本阶段只为现有三个页面入口接入路由。

不增加新导航模块、新的 Account 页面、新的页面布局、新的导航权限体系、新的菜单管理服务或复杂的动态菜单配置系统。

### 7.7 Footer“个人资料”快捷入口

Footer 账号菜单中的“个人资料”从占位项改为返回 `/account/profile` 的快捷入口：

- `ConsolePage` 通过 `onProfile` 回调传入 `ConsoleShell`，再由 Footer 的“个人资料” DropdownMenuItem 调用；`src/app` 不导入 Router。
- 当前不在 `/account/*`（例如 `/` 或 `/users`）时，导航到 `/account/profile`，复用现有 pathname 同步逻辑从主面板动画进入 Account 二级面板，并激活 Profile。
- 当前已在账户子路由（例如 `/account/sessions`）时，直接切换到 `/account/profile`；二级面板已经打开，不重复播放进入 Account 面板的动画。
- 当前已经在 `/account/profile` 且二级面板被手动收起时，按用户决策只确认当前路由，保持二级面板收起，不重新播放进入动画。
- 移动端沿用 Sheet 保持打开的行为，导航与面板切换在侧边栏内部完成。
- 快捷入口不改变现有的活动态、手动收起标记和动画排队规则。

---

## 8. 具体修改文件清单

### 8.1 新增文件

| 文件                                           | 目的                                                                                                                                          |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| src/routes/_authenticated/route.tsx            | 认证父路由与共享布局                                                                                                                          |
| src/routes/_authenticated/index.tsx            | 根路径首页占位                                                                                                                                |
| src/routes/_authenticated/users/index.tsx      | 用户管理占位                                                                                                                                  |
| src/routes/_authenticated/account/profile.tsx  | 个人资料占位                                                                                                                                  |
| src/routes/_authenticated/account/sessions.tsx | 会话管理占位                                                                                                                                  |
| src/routes/-placeholder-routes.test.tsx        | 占位页面和路由映射测试                                                                                                                        |
| src/routes/-console-page.integration.test.tsx  | 独立的真实 Router / ConsoleShell / Outlet 集成测试；用测试标记组件验证 Outlet 确实挂载子路由                                                  |
| src/routes/-empty-route-page.tsx               | 首页索引和三个业务路由共用的空页面组件                                                                                                        |
| src/test/router-test-utils.tsx                 | 隔离 RootDocument 文档 shell，并用同一 test QueryClient、真实 ThemeProvider/LocaleProvider 和 DOM API stub 运行真实 Router 的共享测试 Harness |

### 8.2 修改文件

| 文件                                                                  | 修改内容                                                                                                                                        |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| src/routes/-console-page.tsx                                          | 保留用户/退出逻辑，使用 Outlet 填充 ConsoleShell；提供 onProfile 快捷导航回调                                                                   |
| src/routes/-console-page.test.tsx                                     | 保留 ConsoleShell、features/auth、useRouter 文件级 mock；为新增的 Outlet import 提供 Outlet: () => null 单测替身，继续作为 ConsolePage 单元测试 |
| src/routes/-index.test.tsx → src/routes/-authenticated-route.test.tsx | 将现有首页认证守卫测试文件重命名并扩展为父路由守卫测试；只保留重命名后的文件，不新增/保留重复守卫测试                                           |
| src/app/layouts/console-shell.tsx                                     | 增加 children 插槽，并向 Footer 透传 onProfile                                                                                                  |
| src/app/layouts/console-sidebar/console-sidebar-footer.tsx            | “个人资料”菜单项接入 onProfile 快捷回调                                                                                                         |
| src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx       | 覆盖“个人资料”菜单项触发回调与菜单关闭                                                                                                          |
| src/app/layouts/console-sidebar/console-sidebar-data.ts               | 为叶子导航项增加路由目标和类型                                                                                                                  |
| src/app/layouts/console-sidebar/console-sidebar-nav.tsx               | 接入 Link、活动状态、深链接面板同步和移动端保持 Sheet 打开                                                                                      |
| src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx          | 更新并增加路由导航、活动项和面板同步测试                                                                                                        |

### 8.3 删除文件

| 文件                 | 原因                                |
| -------------------- | ----------------------------------- |
| src/routes/index.tsx | 首页迁移至 _authenticated/index.tsx |

删除前必须检查文件引用和现有测试依赖，确认没有未迁移逻辑。

### 8.4 自动生成文件

| 文件                 | 处理                                          |
| -------------------- | --------------------------------------------- |
| src/routeTree.gen.ts | 由 TanStack Router 自动重新生成，禁止手工编辑 |

不修改：

- src/routes/__root.tsx，除非自动生成/类型验证揭示必须修正的直接问题，并先说明原因。
- src/routes/_public/route.tsx
- src/routes/_public/login.tsx
- src/routes/_public/register.tsx
- 后端 API、Orval 配置和生成 API 文件。

---

## 9. 实施任务拆分

### Task 0：实施前基线确认

1. 确认当前 Git 分支与工作区状态。
2. 确认实施目标文件没有新的用户改动。
3. 重新读取将要修改的源文件。
4. 确认当前路由生成配置与依赖版本。
5. 不清理、不覆盖、不回退现有文件。

**验收：** 修改前有清晰的基线，用户已有改动得到保护。

### Task 1：建立认证父路由

1. 新增 _authenticated/route.tsx。
2. 将 requireAuthenticatedRoute 从根索引路由迁移到认证父路由。
3. 使用现有 ConsolePage 作为父布局组件。
4. 保留 _public 当前认证状态处理。
5. 将 src/routes/-index.test.tsx 重命名为 src/routes/-authenticated-route.test.tsx，在原有测试基础上覆盖未认证、已认证、服务验证失败等场景；不保留旧文件，也不新增重复测试。
6. 使用真实 Router Harness 验证 /account/profile 切换到 /account/sessions 时父路由 beforeLoad 不会重复执行，并按请求计数确认 /api/v1/user/me 不会因账户子路由切换而重复请求。
7. 删除旧 routes/index.tsx 前先确认迁移完成。

**验收：** 认证守卫只定义一次，认证子页面均继承该守卫；账户子路由之间切换时父路由保持匹配，不重复执行认证校验请求。

### Task 2：实现 ConsoleShell Outlet 插槽

1. 在 -console-page.tsx 中引入 Outlet。
2. 将 Outlet 作为 children 传入 ConsoleShell。
3. 在 ConsoleShell Props 增加 children。
4. 用 children 替换当前空内容区域。
5. 保留 src/routes/-console-page.test.tsx 作为现有隔离单元测试，继续验证作者信息、头像、退出确认、Mutation 与通知；保留 ConsoleShell/features/auth/useRouter 文件级 mock，并在该文件的 @tanstack/react-router mock 中额外提供 Outlet: () => null，避免新增 Outlet import 缺失。
6. 新增 src/routes/-console-page.integration.test.tsx，使用真实 Router、真实 ConsoleShell 和真实 Outlet 验证认证父布局与子路由内容；该文件不继承原单元测试的文件级 mock。
7. 验证作者信息和退出登录逻辑没有变化。

**验收：** 子路由通过同一个 ConsoleShell 内容区域渲染，不重复挂载外壳。

### Task 3：新增业务占位路由

1. 新增 src/routes/-empty-route-page.tsx，导出只返回 null 的 EmptyRoutePage。
2. 新增认证区首页索引路由，并通过 component: EmptyRoutePage 引用共享组件。
3. 新增 Users 索引路由，并通过 component: EmptyRoutePage 引用共享组件。
4. 新增 Profile 路由，并通过 component: EmptyRoutePage 引用共享组件。
5. 新增 Sessions 路由，并通过 component: EmptyRoutePage 引用共享组件。
6. 四个路由文件禁止内联 component: () => null 或本地重复定义页面组件。
7. 不接入 API、Query 或业务组件。
8. 通过生成后的路由树检查最终 URL。

**验收：** 四个认证区域 URL 均有明确路由；三个业务子页面内容为空。

### Task 4：接入侧边栏导航

1. 为 Users 配置 /users 路由目标。
2. 为 Profile 配置 /account/profile 路由目标。
3. 为 Sessions 配置 /account/sessions 路由目标。
4. Account 父项设置默认目标 `/account/profile`，点击时导航到 Profile。
5. 使用 TanStack Link + SidebarMenuButton asChild。
6. 使用 Router 当前 pathname 控制 isActive。
7. 点击 Account 或直接打开账户子路由时，自动进入 Account 二级面板；默认落点为 Profile。
8. 路由变化、浏览器前进/后退时同步面板与活动状态；手动返回只在当前 pathname 收起面板，同路径重渲染不得自动重开。
9. 动画进行中发生新的面板请求时排队最新目标，不能因 transition 锁丢弃请求。
10. 二级面板返回按钮只收起面板，不改变当前路由。
11. 移动端点击 Users/Profile/Sessions 或 Account 后，导航/面板切换在侧边栏内完成，Sheet 保持打开；不调用 setOpenMobile(false)，用户主动关闭时才收起。桌面端 setOpen 行为不变。
12. 保留现有面板动画、返回按钮、折叠状态和无障碍标签。
13. Footer“个人资料”菜单项通过 onProfile 回调导航到 `/account/profile`；复用现有 pathname 面板同步，不在 src/app 导入 Router；同路径且面板手动收起时保持收起。

**验收：** 侧边栏三个页面入口均能真正导航，活动状态和当前 URL 一致。

### Task 5：测试与路由生成

1. 新增 src/test/router-test-utils.tsx，封装真实 Router 内存测试环境；routeTree 必须由该 Harness 负责导入，测试文件不得绕过 Harness 直接提前导入 src/routeTree.gen。
2. 在 Harness 模块中对 #/app/shell/root-document 声明 Vitest mock，将 RootDocument 替换为只渲染 children 的 passthrough shell（Fragment 即可），不渲染 html/head/body/Scripts/Devtools。该 mock 必须在 routeTree 被导入前生效；Harness 内部通过动态 import('#/routeTree.gen') 获取 routeTree。
3. 专门的 ConsolePage 集成测试文件在调用 Harness 前声明 EmptyRoutePage mock，将 #/routes/-empty-route-page 的导出替换为带 data-testid="outlet-route-marker" 的标记组件。该 mock 必须在动态导入 routeTree 之前生效；标记只存在于测试模块，不修改生产 EmptyRoutePage，也不改变业务路由的空白要求。
4. RootDocument 被替换后，不得使用 AppProviders 或项目 QueryProvider，因为它们会引入全局单例 queryClient。Harness 创建唯一的 test QueryClient，并将同一实例同时传给 createRouter({ context: { queryClient } }) 和 QueryClientProvider。
5. RouterProvider 外层必须提供真实的 ThemeProvider 与 LocaleProvider，导入路径分别为 #/integrations/theme/theme-provider 和 #/integrations/i18n/locale-provider。不得 mock useTheme/useLocale。
6. 在 Harness 渲染前安装 jsdom 浏览器 API stub：window.matchMedia（覆盖移动端、prefers-color-scheme 和 reduced-motion 查询）及 ResizeObserver（提供 observe、unobserve、disconnect）。
7. 认证 mock 使用真实 axiosInstance.defaults.adapter 或等效的 Axios API 边界拦截，必须同时处理 /api/v1/user/me 和 /api/v1/user/auth/csrf；不得只 mock currentUserQueryOptions 或 getSessionStatus。
8. 已认证场景中，/api/v1/user/me 返回用户数据，随后 /api/v1/user/auth/csrf 返回 csrfToken；分别记录两个 endpoint 的请求次数。未认证场景中 /api/v1/user/me 返回 AUTH_REQUIRED；用户接口 5xx、CSRF endpoint 5xx 均需覆盖并确认保留 verification-failed/重定向语义。
9. 使用同一个 test QueryClient 验证认证父路由、ConsolePage 的当前用户 Query 和子路由切换；断言账户子路由切换时 /api/v1/user/me 与 CSRF 同步请求均不会因父路由重复执行而额外发生。
10. 新增占位路由映射测试。
11. 保留 src/routes/-console-page.test.tsx 作为现有隔离单元测试：不删除其 ConsoleShell、features/auth、useRouter 文件级 mock，不把真实 Router 集成用例放入此文件。
12. 新增 src/routes/-console-page.integration.test.tsx，独立运行真实 Router、真实 ConsolePage、真实 ConsoleShell 和真实 Outlet。该文件不 mock ConsoleShell、ConsolePage、features/auth、useRouter 或 Link。
13. 在该集成测试文件中将 EmptyRoutePage mock 为 data-testid 标记组件；访问 /users 或任一账户子路由后，同时断言真实 router.state.location.pathname 与屏幕上的 outlet-route-marker，证明匹配到的子路由组件确实经 Outlet 渲染进 ConsoleShell 内容区。
14. 使用真实 Router 更新侧边栏导航测试，断言 router.state.location.pathname 实际变化，而不是只断言 mock click 回调被调用。
15. 测试 Account 深链接、真实路径变化、手动返回、同路径重渲染、Account 同路径再次点击、动画期间点击、浏览器前进/后退，以及移动端导航后 Sheet 保持打开的行为。
16. 每个 Harness 实例返回明确的 async cleanup；测试结束时先 unmount/Testing Library cleanup，再清理 queryClient、Axios adapter、CSRF/session notice 状态、DOM stub、存储和根 DOM/i18n 副作用。
17. 触发 TanStack Router 自动生成 routeTree。
18. 检查生成路由树中的父子关系及路径类型。

**验收：** 测试覆盖真实 Router 认证继承、父守卫及 CSRF 双 endpoint 请求次数、RootDocument passthrough shell、统一 QueryClient、真实 Theme/Locale Provider、DOM API stubs 与副作用恢复、测试标记证明 Outlet 子路由渲染、ConsolePage 单元/集成测试隔离、真实 pathname 导航、活动状态、深链接、手动收起、动画期间请求排队、浏览器历史和移动端导航保持 Sheet 打开行为。

### Task 6：质量检查与最终验收

按第 11 节执行测试、检查和构建。

**验收：** 全部检查通过，且无范围外修改。

---

## 10. 测试设计

### 10.1 认证父路由

| 测试场景                                                        | 预期结果                                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 未认证用户访问 /                                                | 按现有认证逻辑跳转登录                                                                    |
| 未认证用户访问 /users                                           | 同样被认证父路由拦截                                                                      |
| 未认证用户访问 Profile                                          | 同样被认证父路由拦截                                                                      |
| 未认证用户访问 Sessions                                         | 同样被认证父路由拦截                                                                      |
| 已认证用户访问上述页面                                          | 正常放行                                                                                  |
| /api/v1/user/me 返回 AUTH_REQUIRED                              | 按现有逻辑判定未认证并重定向 /login；若已有 established session，保留 expired notice 语义 |
| /api/v1/user/me 返回 5xx/网络失败                               | getSessionStatus 返回 verification-failed；requireAuthenticatedRoute 按现有失败语义处理   |
| /api/v1/user/me 成功后 /api/v1/user/auth/csrf 返回成功          | csrfSyncQueryOptions 成功，用户会话判定为 authenticated                                   |
| /api/v1/user/me 成功后 /api/v1/user/auth/csrf 返回 5xx/网络失败 | getSessionStatus 返回 verification-failed；不得误判为 authenticated                       |
| 认证接口任一 endpoint 服务失败                                  | 保留现有失败语义，不伪装成已认证                                                          |
| 已认证后从 /account/profile 切换到 /account/sessions            | 父路由保持匹配时不重复执行认证 beforeLoad；/api/v1/user/me 不因子路由切换再次请求         |

### 10.2 ConsoleShell 插槽

- 父路由只渲染一份真实 ConsoleShell。
- 生产环境的 EmptyRoutePage 返回 null，因此不能用真实空页面的 DOM 是否存在作为 Outlet 断言；“没有内容”无法区分“正确渲染了 null 子路由”和“完全没有挂载 Outlet”。
- 在独立的 -console-page.integration.test.tsx 中，测试文件将 #/routes/-empty-route-page mock 为带 data-testid="outlet-route-marker" 的标记组件，并通过 Harness 的动态 routeTree 导入生效。
- 从 /users 或 /account/profile 加载真实路由后，断言 router.state.location.pathname 为目标路径，并断言 outlet-route-marker 可见且位于真实 ConsoleShell 的 SidebarInset 内容区域。标记组件是测试替身，不写入生产代码、不改变空白页面要求。
- children 为空时内容区域仍为空。
- 路由切换不重复渲染侧边栏和作者区域。
- 用户信息展示、头像解析和退出登录行为由现有 -console-page.test.tsx 单元测试继续覆盖。

### 10.3 占位路由

- / 存在且不显示业务 UI。
- /users 存在且不显示业务 UI。
- /account/profile 存在且不显示业务 UI。
- /account/sessions 存在且不显示业务 UI。
- 三个业务路由均是认证父路由的后代。
- 生成的 To 路径类型能够匹配侧边栏目标。

### 10.4 侧边栏导航

真实 Router Harness 必须隔离 RootDocument 的文档 shell。当前 src/routes/__root.tsx 将 RootDocument 配置为 shellComponent；RootDocument 会输出 html/head/body/Scripts/Devtools，并在内部挂载 AppProviders。测试不能直接把这个文档 shell 渲染到 Testing Library 的 div 容器，也不能让 AppProviders 使用全局单例 QueryClient。

共享辅助器位于 src/test/router-test-utils.tsx。它在导入生成路由树前 mock #/app/shell/root-document，将 RootDocument 替换成只返回 children 的 passthrough shell。建议在 Harness 模块内声明 mock，并仅在 Harness 函数调用时动态导入 routeTree，确保 mock 已生效：

```tsx
import { vi } from 'vitest'
import type { ReactNode } from 'react'

vi.mock('#/app/shell/root-document', () => ({
  RootDocument: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

export async function renderRouterTestApp(initialPath = '/account/profile') {
  const { routeTree } = await import('#/routeTree.gen')
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const history = createMemoryHistory({ initialEntries: [initialPath] })
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
  })
  const environmentSnapshot = captureRouterTestEnvironment()

  installMatchMediaStub()
  installResizeObserverStub()

  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LocaleProvider>
          <RouterProvider router={router} />
        </LocaleProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )

  const cleanupHarness = async () => {
    // Unmount first, then restore the snapshots described below.
    rendered.unmount()
    await cleanupRouterTestEnvironment({ queryClient, environmentSnapshot })
  }

  return { ...rendered, history, queryClient, router, cleanup: cleanupHarness }
}
```

以上为结构示意，实际 Harness 应按项目测试工具完善参数、Provider 顺序及 cleanup。关键约束如下：

- RootDocument mock 必须先于 routeTree 导入生效；测试文件只从 Harness 获取 router，不得自己直接导入 src/routeTree.gen。
- RootDocument passthrough 只绕过文档标签和 AppProviders，不 mock ThemeProvider/LocaleProvider，也不 mock useTheme/useLocale。
- 使用真实 ThemeProvider（#/integrations/theme/theme-provider）和 LocaleProvider（#/integrations/i18n/locale-provider）包裹 RouterProvider，确保 ConsoleSidebarFooter 的 useTheme/useLocale 拥有真实 Context。
- AppProviders 和 #/integrations/query/query-provider 不用于此 Harness，因为它们会使用项目级单例 queryClient。Harness 中创建的唯一 test QueryClient 必须同时用于 Router context 和 QueryClientProvider；认证守卫与 ConsolePage 的所有 Query 都通过同一个 client。
- 在渲染前通过 vi.stubGlobal 或等效方式提供 jsdom 的 matchMedia 和 ResizeObserver。matchMedia 需要覆盖移动端 max-width、prefers-color-scheme 和 reduced-motion 查询；ResizeObserver 至少实现 observe、unobserve、disconnect。
- 每个 Harness 实例必须返回可 await 的 cleanup 函数。cleanup 顺序为：先 unmount/Testing Library cleanup；清空该实例 queryClient；恢复 axiosInstance.defaults.adapter/baseURL；清理/恢复 CSRF token、session established/expired notice 内存状态；恢复 localStorage 中 console-theme 与 console-locale 的原始值；恢复 document.documentElement 的原 className/lang，并恢复已存在的 meta[name="theme-color"] content；将 i18n 单例语言恢复为测试前的语言（再恢复 documentElement.lang，避免 initI18n 的副作用覆盖快照）；最后调用 vi.unstubAllGlobals()。
- 不得使用 localStorage.clear() 清除与测试无关的其他键；只保存和恢复本 Harness 涉及的两个键。
- 认证 mock 使用真实 axiosInstance.defaults.adapter 或等效 Axios API 边界处理两个 endpoint：/api/v1/user/me 与 /api/v1/user/auth/csrf。成功用户响应后必须继续模拟 CSRF token 响应；未认证用 401 + AUTH_REQUIRED；分别覆盖用户 endpoint 5xx 与 CSRF endpoint 5xx。不得 mock getSessionStatus、requireAuthenticatedRoute 或 csrfSyncQueryOptions。
- 对两个 endpoint 分别设置请求计数器；先等待首次认证和页面 Query 稳定，再从 /account/profile 导航到 /account/sessions，断言不会因为认证父路由重复执行而再次请求 /api/v1/user/me 或 CSRF endpoint。
- 测试不得 mock Link、useRouter、pathname 或导航回调；真实导航断言必须等待 router.state.location.pathname 更新。

**ConsolePage 测试文件必须拆分，不能在同一文件混用两套模块 mock 环境：**

- 现有 src/routes/-console-page.test.tsx 保持为单元测试。它当前在文件级 mock #/app/layouts/console-shell、#/features/auth 和 @tanstack/react-router 的 useRouter；这些 mock 与真实 Router/ConsoleShell 集成测试冲突，不在该文件追加集成测试，也不移除现有单测的 mock。由于 ConsolePage 新增从 @tanstack/react-router 导入 Outlet，该单测文件的模块 mock 还必须显式提供 `Outlet: () => null`（或等价的 null Outlet test double）；真实 Outlet 行为只在新集成测试中验证。
- 新增 src/routes/-console-page.integration.test.tsx，专门挂载真实 ConsolePage、真实 ConsoleShell、真实认证路由树和真实 Outlet。该文件不 mock ConsoleShell、ConsolePage、features/auth、useRouter 或 Link。
- 集成测试文件在顶部声明 `vi.mock('#/routes/-empty-route-page', ...)`，将 EmptyRoutePage 替换为 `<div data-testid="outlet-route-marker" />`；Vitest 会提升该 mock，Harness 再通过动态 import routeTree，使标记 mock 在路由模块求值前生效。
- 示例：

```tsx
vi.mock('#/routes/-empty-route-page', () => ({
  EmptyRoutePage: () => <div data-testid="outlet-route-marker" />,
}))
```

随后执行 `await renderRouterTestApp('/users')`，断言 `router.state.location.pathname === '/users'`、`outlet-route-marker` 可见，并断言该 marker 位于 SidebarInset 的真实内容区域。生产 EmptyRoutePage 仍然返回 null。

- 两类测试文件由 Vitest 隔离模块缓存；不得将 ConsolePage 单元测试中的文件级 mock 抽到共享 setup，也不得从集成文件导入该单测文件。

| 测试场景                                           | 预期结果                                                                                 |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 点击 Users                                         | URL 变为 /users                                                                          |
| 点击 Account                                       | 导航到 `/account/profile`，并打开 Account 二级面板，Profile 激活                         |
| 点击 Profile                                       | URL 变为 /account/profile                                                                |
| 点击 Sessions                                      | URL 变为 /account/sessions                                                               |
| 直接打开 Profile URL                               | Account 面板自动打开，Profile 激活                                                       |
| 直接打开 Sessions URL                              | Account 面板自动打开，Sessions 激活                                                      |
| 当前 URL 为 Users                                  | Users 激活                                                                               |
| Account 二级面板点击返回                           | 收起二级面板，不改变当前页面 URL；当前页面仍为 Profile 或 Sessions                       |
| Account 页面切换至 Users                           | 回到主菜单，Users 激活                                                                   |
| 浏览器前进/后退                                    | 活动项及面板和 URL 同步                                                                  |
| 二级面板打开时的活动状态                           | 只对可见的 Profile/Sessions 叶子项呈现视觉 active；Account 作为逻辑分组由当前路径表达    |
| 返回主面板后                                       | 当前 URL 属于 /account/* 时 Account 父项显示 active                                      |
| 手动收起后同路径重渲染                             | 二级面板保持收起，不因同路径 effect/render 自动重开                                      |
| 手动收起后切换到另一个账户子路由                   | pathname 实际变化后重新打开 Account 二级面板并激活新叶子项                               |
| Account 动画期间再次点击 Account                   | 导航意图进入队列；动画结束后面板打开，URL/面板状态一致                                   |
| Account 进入动画期间                               | 退出的主面板中 Account 父项不呈现 active，避免先高亮 Account 再切到 Profile 的闪烁       |
| Account 返回动画期间                               | 进入的主面板 Account 与退出的二级面板 Profile 可同时 active；动画结束后仅 Account active |
| 移动端点击会改变 pathname 的路由链接               | 导航完成后 Sheet 保持打开，活动项在侧边栏内更新                                          |
| 移动端点击 Account 且 pathname 未变化              | 打开 Account 二级菜单，Sheet 保持打开                                                    |
| 移动端点击 Account 且 pathname 变化                | 导航到 `/account/profile` 并打开 Account 二级菜单，Sheet 保持打开                        |
| 移动端点击当前已激活的 Users                       | pathname 仍为 /users，Sheet 保持打开                                                     |
| 移动端点击当前已激活的 Profile                     | pathname 仍为 /account/profile，Sheet 保持打开                                           |
| 移动端点击当前已激活的 Sessions                    | pathname 仍为 /account/sessions，Sheet 保持打开                                          |
| Footer 个人资料快捷入口（非账户区）                | 导航到 /account/profile，侧边栏动画进入 Account 二级面板并激活 Profile                   |
| Footer 个人资料快捷入口（账户子路由）              | 直接切换到 /account/profile，已打开的二级面板切换活动项，不重复播放进入动画              |
| Footer 个人资料快捷入口（当前 Profile 且面板收起） | pathname 不变，二级面板保持收起                                                          |
| 桌面折叠侧栏点击 Users                             | 正常导航且保留折叠状态                                                                   |
| reduced motion 环境                                | 无动画依赖错误，路由仍正常                                                               |

本节所列集成测试必须通过上面的真实 Router Harness 验收；mock click 回调只能用于补充单元测试，不得替代对真实 URL 变化的验证。

---

## 11. 验证命令与验收顺序

在目标项目根目录 E:\full-stack\console 执行。

### 11.1 定向测试

```bash
pnpm exec vitest run src/routes src/app/layouts/console-sidebar
```

如当前 Vitest 配置需要不同参数，按项目现有脚本调整，不新增测试依赖。

### 11.2 自动生成与构建

```bash
pnpm build
```

检查：

- 新增路由已被发现。
- routeTree.gen.ts 自动生成。
- 父子关系正确。
- 路由类型正确。
- 构建无错误。

### 11.3 项目完整检查

```bash
pnpm check
```

该脚本当前包括：

- Prettier 格式检查
- ESLint
- TypeScript 类型检查
- Vitest 测试
- API 生成文件检查

### 11.4 最终构建复核

```bash
pnpm build
```

必要时再次确认生成文件没有未预期差异。

### 11.5 手工浏览器验收

在本地开发环境逐项访问：

- /
- /users
- /account/profile
- /account/sessions
- /login
- /register

验证：

1. 认证状态正确。
2. 认证区域共用同一个 ConsoleShell。
3. 各业务页面内容保持空白。
4. 侧边栏点击能切换 URL。
5. 刷新和直接访问子路由不丢失页面。
6. 浏览器前进/后退状态正确。
7. 移动端侧栏行为正确。
8. 登录和注册页面行为没有回归。

---

## 12. 预期最终行为

| URL               | 页面外壳          | 内容         | 导航活动状态                                                                      |
| ----------------- | ----------------- | ------------ | --------------------------------------------------------------------------------- |
| /                 | ConsoleShell      | 空           | 无业务子项                                                                        |
| /users            | ConsoleShell      | 空           | Users                                                                             |
| /account/profile  | ConsoleShell      | 空           | Account 逻辑分组；二级面板可见时 Profile active，手动返回主面板后 Account active  |
| /account/sessions | ConsoleShell      | 空           | Account 逻辑分组；二级面板可见时 Sessions active，手动返回主面板后 Account active |
| /login            | 现有 PublicLayout | 现有登录页面 | 不适用                                                                            |
| /register         | 现有 PublicLayout | 现有注册页面 | 不适用                                                                            |

所有认证区 URL 均通过 _authenticated/route.tsx 继承认证守卫和 ConsoleShell。

---

## 13. 本阶段明确不做的事项

| 内容                                  | 本阶段 |
| ------------------------------------- | ------ |
| 独立业务路由                          | 实施   |
| 空白占位页面                          | 实施   |
| 认证父路由                            | 实施   |
| ConsoleShell children / Outlet 插槽   | 实施   |
| Users/Profile/Sessions 侧边栏路由绑定 | 实施   |
| 当前 URL 活动状态                     | 实施   |
| Account 二级面板与 URL 同步           | 实施   |
| 移动端导航保持 Sheet 打开             | 实施   |
| 侧边栏视觉重新设计                    | 不做   |
| 侧边栏动画重新设计                    | 不做   |
| 用户管理 UI                           | 不做   |
| 个人资料 UI                           | 不做   |
| 会话管理 UI                           | 不做   |
| 业务 API 接入                         | 不做   |
| 新增 Service / Feature 业务逻辑       | 不做   |
| 登录/注册重构                         | 不做   |
| 后端变更                              | 不做   |
| 新依赖安装                            | 不做   |

---

## 14. 风险与防护

### 14.1 认证守卫迁移

**风险：** 原本只有首页执行的认证守卫，迁移后影响所有认证子路由。

**防护：**

- 复用同一个 requireAuthenticatedRoute。
- 不复制认证判断。
- 保留现有 QueryClient。
- 补充所有子路由未认证访问测试。
- 检查已有 _public 登录态重定向是否仍然正确。
- 使用真实 Router 测试确认父路由在账户子路由之间切换时保持匹配，不会每次重新执行 beforeLoad 并重复请求 /api/v1/user/me；若测试发现重复请求，先定位 Router 匹配/重验证原因，再制定最小调整，不得未经验证擅自改变 requireAuthenticatedRoute 的认证和错误语义。
- 实测当前 TanStack Router 在账户子路由切换时会再次执行父路由 beforeLoad；`shouldReload` 只参与 loader 重载判定，不能阻止 beforeLoad，因此不作为该问题的替代方案。
- 认证父路由采用按 QueryClient + session generation 的 `WeakMap` 缓存：同一代次复用已完成的 `requireAuthenticatedRoute` Promise；登录（beginSession）、登出/`AUTH_REQUIRED` 清理、CSRF 失效或刷新失败（clearCsrfToken）会使 generation 变化并强制重新校验；失败不缓存。
- 该缓存的语义取舍：服务端在没有任何 API 请求时撤销会话，SPA 子导航不会发现，需等下一次真实 API 返回 401 后由 AuthSessionBridge 处理；客户端守卫不是后端授权边界。

### 14.2 ConsoleShell Outlet 插槽

**风险：** 将空内容容器替换成 children，可能影响原内容区域尺寸或布局。

**防护：**

- 保留现有 ConsoleShell DOM 层级和 className。
- 仅替换内容节点。
- 使用现有测试验证作者栏、侧边栏和退出功能。
- 不在各个页面重复挂载 ConsoleShell。

### 14.3 侧边栏状态与路由状态

**风险：** 现有二级面板由本地状态控制，新增路由后可能出现 URL 已变但面板未同步的问题。

**防护：**

- 以 TanStack Router 当前 pathname 作为活动项事实来源。
- 对 Account 路由支持深链接初始化。
- 仅对 pathname 实际变化执行路由面板同步；用手动收起路径标记避免同路径重渲染自动打开二级面板。
- 动画期间的面板目标采用排队协调，不因 transition 锁直接丢弃导航意图。
- Account 父项只在主面板可见时呈现视觉 active；二级面板内只突出当前叶子项。
- 移动端 Users/Profile/Sessions 导航以及 Account 同路径/路径变化均不主动调用 setOpenMobile(false)；Sheet 保持打开，只在用户主动关闭时收起。
- 保留原有动画结束清理与定时器清理逻辑。
- 增加浏览器前进/后退及快速切换测试。

### 14.4 真实 Router Harness 的根 Shell 与 Provider 隔离

**风险：** 真实 routeTree 的根路由通过 shellComponent 渲染 RootDocument；RootDocument 会输出 html 文档节点并挂载 AppProviders，其中 QueryProvider 使用全局单例 queryClient。若在测试容器内直接渲染，会产生非法 DOM，并导致 Router context 与 React Query hooks 使用不同的 QueryClient；若 mock 掉 RootDocument 但不补 Provider，SidebarFooter 的 useTheme/useLocale 会因缺少 Context 而报错。

**防护：**

- 在 router-test-utils.tsx 中先 mock #/app/shell/root-document 为只返回 children 的 passthrough shell，再动态导入 routeTree。
- 不直接渲染 RootDocument 的 html/head/body/Scripts/Devtools。
- 不在该 Harness 使用 AppProviders 或项目 QueryProvider；只创建一个 test QueryClient，并同时传入 Router context 与 QueryClientProvider。
- 使用真实 ThemeProvider 和 LocaleProvider 包裹 RouterProvider，确保 useTheme/useLocale 具有真实 Context。
- 在渲染前提供 matchMedia 和 ResizeObserver jsdom stub，并在测试结束后清理 stub、组件和 QueryClient 缓存。
- 测试文件不得绕过 Harness 直接提前导入 routeTree.gen。

### 14.5 自动生成路由树

**风险：** 路由文件迁移后，生成类型与实际文件路径不一致。

**防护：**

- 由 Vite / TanStack Router 生成。
- 不手改生成文件。
- 运行 build 和 typecheck。
- 以生成后的 routeTree 和 To 类型为准。

### 14.6 EmptyRoutePage 为 null 导致 Outlet 集成断言失效

**风险：** 生产 EmptyRoutePage 必须返回 null；真实子路由匹配成功时不会在 DOM 中产生任何内容。因此仅检查页面是否为空，无法证明 Outlet 已实际渲染子路由。

**防护：**

- 仅在 src/routes/-console-page.integration.test.tsx 中 mock #/routes/-empty-route-page 为带 data-testid="outlet-route-marker" 的测试标记组件。
- 确保该 mock 在 Harness 动态导入 routeTree 之前生效。
- 保持真实 Router、真实 ConsolePage、真实 ConsoleShell 和真实 Outlet，不 mock 布局或导航。
- 同时断言 pathname、marker 可见，以及 marker 位于 SidebarInset 内容区。
- 不修改生产 EmptyRoutePage，不把标记 UI 带入正式构建。

### 14.7 ConsolePage 单测与真实 Router 集成测试隔离

**风险：** 现有 -console-page.test.tsx 使用文件级 vi.mock 替换 ConsoleShell、features/auth 和 useRouter；Vitest 文件级 mock 会影响该文件内所有测试，无法在同一文件安全混用真实 Router/ConsoleShell。

**防护：**

- 保留现有 -console-page.test.tsx 作为隔离单元测试，继续使用既有 mocks。
- 新增 -console-page.integration.test.tsx 承担真实 Router/Outlet 集成验证。
- 不把集成测试写入原单测文件，不将其 file-level mocks 抽到公共 setup。
- 两个测试文件分别执行，Vitest 模块隔离边界保持清楚。

### 14.8 Harness 全局副作用和 CSRF 双 endpoint

**风险：** 真实 ThemeProvider/LocaleProvider 会读取/修改 localStorage、documentElement class/lang、theme-color meta 和 i18n 单例语言；只清理 QueryClient 无法阻止跨测试污染。认证守卫也不只请求 /api/v1/user/me：拿到用户后还会执行 csrfSyncQueryOptions 并请求 /api/v1/user/auth/csrf。

**防护：**

- 每个 Harness 实例保存并恢复 console-theme、console-locale 两个 localStorage 键，不调用 localStorage.clear()。
- 保存并恢复 document.documentElement className/lang、已存在的 meta[name="theme-color"] content，以及测试前的 i18n 单例语言。
- cleanup 时先 unmount Provider，再恢复 i18n 与 DOM 快照；initI18n 可能再次更新 lang，因此最后恢复 lang 属性。
- axiosInstance.defaults.adapter/baseURL、CSRF token、session established/expired notice 均应在测试结束时恢复。
- Axios adapter 必须按真实请求 URL 同时响应 /api/v1/user/me 和 /api/v1/user/auth/csrf，并覆盖 AUTH_REQUIRED、用户端 5xx、CSRF 端 5xx 和两端成功路径。
- 分别计数两个 endpoint，确保认证父路由在账户子路由间切换不会意外重复发起请求。

---

## 15. Git 与修改纪律

开始实施前：

1. 检查当前分支。
2. 检查工作区状态。
3. 检查计划中的每个文件是否有用户未提交修改。
4. 不创建分支。
5. 不暂存文件。
6. 不提交 Commit。
7. 不回退用户修改。
8. 不修改参考项目。

实施过程中：

- 每次编辑前读取目标文件。
- 仅按任务清单修改。
- 若发现必须扩大范围，先停止并报告原因。
- 若测试暴露与本次目标无关的旧问题，记录问题，不擅自扩展修复。
- 自动生成文件只通过项目工具生成。

实施结束时：

- 汇报新增、修改、删除文件。
- 汇报实际 URL 和路由树结果。
- 汇报测试、类型检查和构建结果。
- 汇报 Git 状态。
- 不进行提交。

---

## 16. 最终验收清单

### 路由与认证

- [x] 已新增 _authenticated/route.tsx。
- [x] 认证守卫已从根首页迁移到父路由。
- [x] 根首页已迁移为 _authenticated/index.tsx。
- [x] /users、/account/profile、/account/sessions 均已注册。
- [x] 三个业务页面均为空白占位。
- [x] 首页索引和三个业务页面统一引用 src/routes/-empty-route-page.tsx 的 EmptyRoutePage。
- [x] 路由文件没有内联 component: () => null。
- [x] 所有认证页面继承同一个认证守卫。

### 布局

- [x] ConsolePage 继续保留原用户信息与退出登录逻辑。
- [x] ConsoleShell 已增加 children 插槽。
- [x] Outlet 在 ConsoleShell 内容区域渲染。
- [x] 子路由切换不重复挂载 ConsoleShell。
- [x] 现有 -console-page.test.tsx 保留为文件级 mock 的 ConsolePage 单元测试，且 router mock 为新增 Outlet import 提供 null test double。
- [x] 新增 -console-page.integration.test.tsx 负责真实 Router、ConsoleShell 与 Outlet 集成验收。
- [x] 集成测试通过测试专用 EmptyRoutePage marker 断言 Outlet 子组件实际挂载于 SidebarInset 内容区域。

### 侧边栏

- [x] Users 已绑定 /users。
- [x] Profile 已绑定 /account/profile。
- [x] Sessions 已绑定 /account/sessions。
- [x] 点击 Account 默认导航到 `/account/profile`，并打开二级菜单；Account 不拥有独立 URL。
- [x] 当前 URL 能正确标记活动项。
- [x] Account 分组逻辑归属与当前可见面板的视觉活动项定义一致。
- [x] 手动收起二级面板后，同路径重渲染不自动重开；真实 pathname 变化按规则同步。
- [x] 动画进行中产生的导航/面板意图不会被 transition 锁丢弃。
- [x] 进入 Account 二级面板的动画期间，退出的主面板 Account 父项不呈现 active，避免闪烁。
- [x] 返回主面板的反向动画允许 Account 与 Profile 在交接期间同时 active，动画结束后仅 Account active。
- [x] 直接访问账户子路由能打开正确的二级面板。
- [x] 浏览器前进/后退与面板状态同步。
- [x] 移动端实际路由导航后 Sheet 保持打开，导航/活动项在侧边栏内更新；桌面端状态不受影响。
- [x] Account 点击无论 pathname 是否变化，都保持移动端 Sheet 打开并打开二级面板。
- [x] 移动端点击当前已激活的 Users/Profile/Sessions 叶子链接时，Sheet 保持打开，即使 pathname 不变。
- [x] Footer“个人资料”快捷入口从非账户区导航到 /account/profile 并打开 Account 二级面板。
- [x] Footer“个人资料”快捷入口在账户子路由内直接切换 Profile；当前已是 Profile 且面板手动收起时保持收起。
- [x] 真实 Router Harness 覆盖 pathname、Outlet、深链接、前进/后退和移动端导航。
- [x] Harness 在 routeTree 导入前将 RootDocument mock 为 passthrough shell，不渲染 html 文档结构。
- [x] Router context 和 QueryClientProvider 使用同一个 test QueryClient。
- [x] ThemeProvider 和 LocaleProvider 使用真实实现并包裹 RouterProvider。
- [x] Harness 安装并清理 matchMedia、ResizeObserver jsdom stub。
- [x] Harness cleanup 恢复 console-theme/console-locale、documentElement className/lang、theme-color meta 和 i18n 原语言。
- [x] Axios auth mock 同时覆盖 /api/v1/user/me 与 /api/v1/user/auth/csrf，并测试 CSRF 同步失败分支。
- [x] 用户已认证但 CSRF 同步失败时，测试覆盖 verification-failed 与现有重定向语义。
- [x] 账户子路由切换不会重复触发认证父路由校验请求。
- [x] 原有动画、返回按钮和折叠行为没有回归。

### 质量与范围

- [x] routeTree.gen.ts 由工具自动生成。
- [x] 定向测试通过。
- [x] pnpm check 通过。
- [x] pnpm build 通过。
- [x] 登录/注册现有行为保持正常。
- [x] 参考项目没有任何修改。
- [x] 没有安装依赖。
- [x] 没有 Git Commit。
- [x] 没有擅自暂存或回退文件。

---

## 17. 待用户审查的最终决策

本计划已纳入用户在本次讨论中明确同意的事项：

1. **认证布局上移：同意。** 将认证守卫统一放在 _authenticated/route.tsx。
2. **ConsoleShell 插槽：同意。** 通过 children + Outlet 渲染子路由。
3. **侧边栏路由绑定：本阶段实施。** Users、Profile、Sessions 均接入真实导航，并同步活动状态。
4. **页面 UI：不做。** 三个业务页面保持空白占位。
5. **参考项目：只读。** 不修改 E:\full-stack\shadcn-admin。
6. **Account 默认落点：已确认。** 点击 Account 父项导航到第一个子页面 Profile（`/account/profile`），并显示二级面板；Account 不创建独立 URL。

7. **空白占位组件：** 四个认证区路由统一引用 EmptyRoutePage；路由文件不内联定义组件，不使用 component: () => null。
8. **面板与 URL 同步：** 首次挂载/深链接及真实 pathname 变化按路由同步；手动返回只收起面板并记录当前路径，同路径重渲染不得自动重开；动画期间请求必须排队，不得丢弃。
9. **Account 活动态：** 二级面板打开时只对可见叶子项呈现视觉 active；Account 分组归属由路径表达，返回主面板后 Account 父项 active。
10. **移动端导航：** Users/Profile/Sessions 叶子链接和 Account 父项在移动端点击后，导航/面板切换在侧边栏内完成，Sheet 保持打开；只有用户主动关闭时才收起。
11. **Router 测试：** 使用项目真实生成 routeTree、createMemoryHistory、createRouter、RouterProvider 和 QueryClientProvider；认证状态在现有用户查询边界 mock。
12. **认证请求次数：** 通过真实 Router 测试确认账户子路由切换不会重复执行父路由守卫并重复请求 /api/v1/user/me。
13. **测试文件迁移：** 将 -index.test.tsx 重命名为 -authenticated-route.test.tsx，不保留两份重复的父守卫测试。
14. **RootDocument 测试隔离：** Harness 在导入 routeTree 前将 RootDocument mock 为 passthrough shell，避免把 html 文档节点渲染进 Testing Library 容器。
15. **测试 Provider 统一：** 同一个 test QueryClient 同时供 Router context 和 QueryClientProvider 使用；真实 ThemeProvider、LocaleProvider 在 RouterProvider 外层，不使用 AppProviders/全局 QueryProvider。
16. **jsdom API：** Harness 安装 matchMedia 与 ResizeObserver stub，并在测试结束时清理全局 stub。
17. **移动端同路径点击：** Users/Profile/Sessions 叶子链接和 Account 父项在移动端点击后均保持 Sheet 打开；导航和面板切换在侧边栏内部完成，用户主动关闭时才收起。
18. **Outlet 可验证性：** -console-page.integration.test.tsx 在 routeTree 动态导入前将 EmptyRoutePage mock 为带 data-testid 的标记组件，并断言 router pathname、marker 可见及 marker 位于真实 ConsoleShell 内容区；生产占位组件仍返回 null。
19. **ConsolePage 测试拆分：** 保留 -console-page.test.tsx 现有 mock 单元测试，新增 -console-page.integration.test.tsx 单独负责真实 Router/Outlet 集成，不在同一文件混用 file-level vi.mock。
20. **Harness 全局清理：** 恢复 Theme/Locale Provider 修改的 localStorage、documentElement、theme-color 和 i18n 语言状态，同时恢复 Axios adapter/baseURL、CSRF token/session 状态与 Query cache。
21. **CSRF 认证依赖：** Axios mock 必须同时模拟 /api/v1/user/me 和 /api/v1/user/auth/csrf，覆盖 CSRF endpoint 成功及失败。
22. **ConsolePage 单测的 Outlet 兼容：** 保留 -console-page.test.tsx 的文件级 mocks，并为 `@tanstack/react-router` mock 显式提供 `Outlet: () => null`；真实 Outlet 只由独立集成测试验证。
23. **认证父路由缓存：** 实测父路由 beforeLoad 会在子路由切换时重跑，`shouldReload` 不阻止 beforeLoad；采用 `WeakMap<QueryClient, { generation, promise }>` 按会话代次缓存，登录/登出/AUTH_REQUIRED/CSRF 失效时失效，失败不缓存；语义取舍记录于 §14.1。
24. **Footer 个人资料快捷入口：** 账号菜单“个人资料”通过 onProfile 回调导航到 `/account/profile`；非账户区复用现有面板动画，账户子路由内直接切换，当前 Profile 且面板手动收起时保持收起；移动端 Sheet 保持打开。
25. **Account 动画活动态：** primary → secondary 动画期间，退出的主面板不将 Account 父项渲染为 active，避免先高亮 Account 再切到 Profile 的闪烁；secondary → primary 反向动画允许进入的 Account 与退出的 Profile 同时 active，作为交接观感，动画结束后仅 Account active。

**本文件记录已实施的业务路由、认证布局与侧边栏导航改动；后续新增改动仍需重新取得实施授权。**
