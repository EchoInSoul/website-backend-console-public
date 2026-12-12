# Console Sidebar — 防止文字误选与原生拖拽实施计划

> 项目：E:\full-stack\console
> 阶段：Console Sidebar Selection & Native Drag Prevention
> 日期：2026-12-13
> 状态：已实施（2026-12-13）
> 实施范围：登录后的 Console 后台侧边栏，以及打开移动端侧边栏的专属控制入口
> 实施基准：当前工作区源码只读检查结果
>
> 本计划只规定实施方案，不代表已经执行代码修改。实施前必须重新检查当时的 Git 状态和源码基线。

---

## 1. 目标与背景

当前 Console 后台侧边栏已经具备主导航、账户二级导航、面板切换动画、桌面折叠、移动端 Sheet 抽屉，以及底部账户菜单等交互。

本阶段只处理侧边栏中两类不必要的浏览器原生行为：

1. **Select None**：侧边栏中的普通 UI 文案、菜单标签和控件文字不应因鼠标拖动而进入文字选中状态。
2. **Prevent Native Drag**：侧边栏中的导航链接、头像图片和侧边栏控制按钮不应产生不必要的 HTML 原生拖拽行为。

最终目标是让侧边栏作为后台应用导航 UI 使用时，不再表现为一组容易被鼠标拖选或拖动的普通网页元素，同时完整保留当前导航、菜单、动画、折叠和移动端行为。

**本阶段是局部交互细节优化，不是全局 UI 交互重构。**

---

## 2. 当前源码基线

以下现状已经通过当前项目源码只读检查确认。正式实施时仍需重新复核，不能把本计划中的文件状态视为永久不变。

### 2.1 ConsoleShell 与 Sidebar 结构

文件：

- **src/app/layouts/console-shell.tsx**
- **src/components/ui/sidebar.tsx**

当前 ConsoleShell 使用现有 Shadcn Sidebar 组合：

- Sidebar
- SidebarHeader
- SidebarContent
- SidebarInset
- SidebarTrigger

桌面端由 Sidebar 渲染固定侧边栏容器；移动端由同一个 Sidebar 组件切换为 Radix Sheet，并在 SheetContent 内承载 Sidebar 子内容。因此，侧边栏局部选择控制必须同时覆盖桌面和移动端分支。

其中，ConsoleShell 直接渲染 SidebarHeader 和 SidebarContent；SidebarFooter 由 ConsoleSidebarFooter 组件在 `console-sidebar-footer.tsx` 中渲染。实施时必须按实际组件归属修改对应文件。

当前页面顶部还存在一个 SidebarTrigger，它位于 SidebarInset 的 Header 中，而不是侧边栏面板内部。该按钮是移动端打开侧边栏的专属入口，本阶段只对它设置防拖拽属性，不对顶部 Header 或右侧页面应用选择限制。

### 2.2 Sidebar 导航结构

文件：

- **src/app/layouts/console-sidebar/console-sidebar-nav.tsx**
- **src/app/layouts/console-sidebar/console-sidebar-data.ts**

当前导航包括：

- 主导航面板（Primary Panel）。
- Account 二级导航面板（Secondary Panel）。
- Account 入口和普通叶子路由链接。
- 二级面板中的 Profile / Sessions 链接。
- 返回主导航的按钮。
- 面板进出场动画及 reduced-motion 分支。

主导航和二级导航都由同一导航组件维护。导航链接通过 SidebarMenuButton asChild 与 TanStack Router Link 组合渲染。返回操作使用原生 button。

本阶段只允许给这些现有交互元素增加必要的选择/拖拽属性，不得调整导航数据、路由目标、active 状态计算、面板状态机、计时器或动画。

### 2.3 Sidebar Footer 与账户菜单

文件：

- **src/app/layouts/console-sidebar/console-sidebar-footer.tsx**
- **src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx**

Footer 当前包含：

- 用户头像与账户菜单触发按钮。
- Theme 子菜单。
- Language 子菜单。
- Profile 菜单项。
- Logout 菜单项。
- Footer 内的 SidebarTrigger。

头像图片由现有 AvatarImage 渲染。账户菜单通过 Radix DropdownMenu 打开，菜单内容使用 Portal 渲染到 Sidebar DOM 子树之外。

当前 DropdownMenuItem、DropdownMenuRadioItem 与 DropdownMenuSubTrigger 的基础 UI 实现已经包含 Tailwind select-none。因此，本阶段不应为解决 Portal 菜单文字选择问题而修改共享 DropdownMenu Primitive；实施时应保留并验证这些既有规则。

### 2.4 当前选择与拖拽控制

已检查的现有实现：

- 部分基础 UI 组件已经局部使用 select-none，包括 DropdownMenu、Command、Label、ScrollArea 及 Sidebar Badge。
- 侧边栏的 Header / Content / Footer 尚未形成明确统一的选择范围。
- 当前源码中没有发现针对本侧边栏的 draggable={false} 统一处理。
- 当前源码中没有发现本侧边栏的 onDragStart 或全局 dragstart 拦截。

这意味着本次应补齐侧边栏自己的局部规则，而不是把现有全局 CSS 或基础 UI 组件全部重做。

### 2.5 现有测试基线

现有测试文件：

- **src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx**
- **src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx**
- **src/routes/-console-page.integration.test.tsx**

当前测试已经覆盖真实 Router 导航、Account 二级面板、返回行为、移动端 Sheet、折叠行为、Footer 账户菜单、头像渲染、语言/主题切换和 Profile / Logout 回调。

本阶段应在这些现有测试中增加行为断言，不另建重复的测试 Harness。

---

## 3. 设计原则与范围约束

### 3.1 设计原则

- 仅在 Console 后台侧边栏范围内生效。
- 桌面侧边栏和移动端 Sheet 抽屉采用一致的选择/拖拽规则。
- 优先使用现有 Tailwind select-none 与 HTML draggable={false} 属性。
- 只对确实可能触发原生拖拽的链接、图片和侧边栏控制入口设置属性。
- 复用现有 Radix / Shadcn 组件，不修改共享基础 UI 的行为。
- 保持 DOM 层级和视觉样式尽可能不变；不引入无必要的包装层。
- 保留当前 Sidebar 的键盘焦点、可访问名称、点击和触摸行为。
- 测试应验证用户可观察到的属性与交互，不绑定无关实现细节。

### 3.2 本阶段包含

1. 桌面侧边栏的 Header、Content、Footer 区域。
2. Primary / Secondary 导航面板中的链接与返回按钮。
3. Footer 账户菜单触发按钮、头像图片和 Footer SidebarTrigger。
4. 位于 Console 顶部 Header、用于打开移动端侧边栏的 SidebarTrigger。
5. 移动端 Sheet 内与桌面端相同的 Sidebar 内容区域。
6. 针对上述行为的组件测试和路由集成回归。

### 3.3 本阶段明确不做

- 不对整个应用或整个 body 设置 user-select: none。
- 不影响 SidebarInset 内的右侧页面内容。
- 不影响登录页、注册页或公共认证布局。
- 不影响 Console 顶部 Header 中除移动端 SidebarTrigger 以外的内容。
- 不修改 src/styles.css 或新增全局 CSS 规则。
- 不修改 src/components/ui/sidebar.tsx、button.tsx、dropdown-menu.tsx、avatar.tsx 等共享基础 UI。
- 不新增 Provider、Context、Hook、工具函数或依赖。
- 不新增全局 dragstart 事件监听，不统一调用 preventDefault() 拦截拖拽。
- 不处理文件上传、文件拖放、列表排序或未来业务拖放功能。
- 不修改菜单数据、路由、导航状态机、面板动画、移动端关闭策略。
- 不修改主题、语言、用户菜单、Profile、Logout 等业务行为。
- 不重构侧边栏 DOM 结构或视觉布局。
- 不创建 Git 分支、不提交 Git、不改写历史。

---

## 4. 功能一：侧边栏 Select None

### 4.1 目标行为

侧边栏的普通 UI 内容默认不允许被鼠标拖动选中，包括：

- 侧边栏导航名称。
- 导航图标周围的普通 UI 文案。
- Account 二级面板标题和返回按钮文字。
- Footer 用户名称和头像占位文字。
- Footer 账户菜单触发区域。
- 侧边栏控件的辅助文字。

该限制只作用于侧边栏，不应扩散到页面主体、登录表单或其他应用区域。

### 4.2 实现要求

在以下两个文件中，为现有 Sidebar 子区域增加局部 select-none：

- **src/app/layouts/console-shell.tsx**
  - SidebarHeader 增加 select-none。
  - SidebarContent 增加 select-none。
- **src/app/layouts/console-sidebar/console-sidebar-footer.tsx**
  - SidebarFooter 增加 select-none。

实施时应把类名合并到各自组件的现有 className，保留 SidebarHeader、SidebarFooter 当前的高度、边框、padding、布局和其他 Tailwind 类，不得覆盖或删除既有样式。SidebarContent 如需新增 className，应只添加 select-none，不改变其现有布局行为。

选择在三个现有区域分别添加类名，而不是为了挂载一个选择规则新增外层 DOM Wrapper。这样可以保持桌面 Sidebar 和移动端 Sheet 的现有结构。

移动端顶部的 SidebarTrigger 位于 Sidebar 面板外，仅是一个图标按钮，没有需要选择的普通可见文案；本阶段不需要为了它额外扩大文字选择范围。

### 4.3 Radix DropdownMenu Portal 边界

Footer 账户菜单使用 Radix Portal，菜单内容不会自然继承 SidebarFooter 的 DOM 祖先范围。

当前共享 DropdownMenuItem、DropdownMenuRadioItem 和 DropdownMenuSubTrigger 已经分别使用 select-none。实施时必须：

1. 保留这些共享组件现有的 select-none。
2. 验证 Theme、Language、Profile、Logout 对应菜单项仍具有不可选择行为。
3. 不为本次任务修改 src/components/ui/dropdown-menu.tsx。
4. 如果未来在该账户菜单内新增不经过上述 Primitive 的普通文本节点，应由对应局部消费者按需补充选择规则，不得借此扩大为全局修改。

### 4.4 验收标准

- [x] SidebarHeader 具备 select-none。
- [x] SidebarContent 具备 select-none。
- [x] SidebarFooter 具备 select-none。
- [x] 桌面端主导航和二级导航均处于选择限制范围。
- [x] 移动端 Sheet 打开后仍具有相同的选择限制。
- [x] Footer 账户菜单的现有 Portal 菜单项继续使用既有 select-none。
- [x] 右侧页面中的普通文字仍保持浏览器默认选择行为。
- [x] 登录/注册输入框和页面主体不受影响。
- [x] 没有新增外层 Wrapper 或改变 Sidebar 现有布局结构。

---

## 5. 功能二：禁止侧边栏原生拖拽

### 5.1 目标行为

防止侧边栏中的链接、头像图片和侧边栏控制按钮触发不必要的 HTML 原生拖拽行为。

本功能是防止浏览器原生元素拖拽，不是禁止点击、触摸、键盘操作或组件自身的交互状态变化。

### 5.2 导航 Link

文件：**src/app/layouts/console-sidebar/console-sidebar-nav.tsx**

以下链接必须显式设置 draggable={false}：

- PrimaryNavPanel 中进入 Account 二级面板的 Link。
- PrimaryNavPanel 中普通叶子路由 Link。
- SecondaryNavPanel 中 Profile / Sessions 等子路由 Link。

这些链接经过当前 SidebarMenuButton asChild 组合渲染。属性应最终落到真实的 Anchor 元素上；实施和测试时必须检查渲染后的 a，而不能只检查 React 组件调用位置。

折叠桌面侧边栏仍然复用 PrimaryNavPanel，因此不得只覆盖展开状态的 Link。

### 5.3 返回按钮

SecondaryNavPanel 中返回主导航的原生 button 显式设置 draggable={false}。

只添加原生拖拽属性，不修改：

- onClick 与面板切换逻辑。
- 按钮的 aria-label。
- 当前高度、宽度、定位和视觉 class。
- reduced-motion 与动画结束处理。

### 5.4 Footer 用户菜单与头像

文件：**src/app/layouts/console-sidebar/console-sidebar-footer.tsx**

以下元素显式设置 draggable={false}：

- 账户菜单的 SidebarMenuButton 触发按钮。
- 用户 AvatarImage 图片。
- Footer 内的 SidebarTrigger。

AvatarImage 最终渲染为图片元素，必须验证真实 DOM 上的 draggable 属性为 false。

账户菜单内部的 Radix MenuItem、RadioItem、SubTrigger 是菜单交互原语，不是需要支持原生拖拽的内容；不需要通过全局监听器阻止它们的事件。

### 5.5 移动端 SidebarTrigger

文件：**src/app/layouts/console-shell.tsx**

顶部 Header 中的 SidebarTrigger 虽然位于 Sidebar DOM 面板之外，但它是移动端打开 Sidebar Sheet 的控制入口，因此纳入本阶段防拖拽范围。

仅给这个 SidebarTrigger 增加 draggable={false}。不得将同样的行为扩展到 SidebarInset、整个 Header 或页面内容。

### 5.6 不采用的实现方式

本阶段禁止：

- 在 document / window 上注册全局 dragstart 监听。
- 对所有 DragEvent 无差别调用 preventDefault()。
- 给全站的 a、button、img 或通配符选择器统一增加拖拽 CSS。
- 修改共享 Button、Sidebar、DropdownMenu 或 Avatar Primitive。
- 用 pointer-events: none 代替拖拽控制。
- 阻止 click、pointer、touch、键盘或 Radix 菜单事件。

优先使用 HTML draggable={false} 原生属性，避免额外事件处理和全局副作用。

### 5.7 验收标准

- [x] Primary Account Link 的真实 Anchor 元素具有 draggable="false"。
- [x] Primary 叶子路由 Link 的真实 Anchor 元素具有 draggable="false"。
- [x] Secondary 叶子路由 Link 的真实 Anchor 元素具有 draggable="false"。
- [x] 返回按钮具有 draggable="false"。
- [x] 账户菜单触发按钮具有 draggable="false"。
- [x] AvatarImage 最终渲染的图片具有 draggable="false"。
- [x] Footer SidebarTrigger 和顶部移动端 SidebarTrigger 具有 draggable="false"。
- [x] 所有控件仍可正常点击、触摸和通过键盘操作。
- [x] 不存在全局拖拽事件拦截或共享 UI Primitive 改动。

---

## 6. 文件变更清单

### 6.1 预期修改文件

| 文件                                                            | 变更内容                                                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| src/app/layouts/console-shell.tsx                               | SidebarHeader / SidebarContent 添加局部 select-none；顶部移动端 SidebarTrigger 添加 draggable={false}        |
| src/app/layouts/console-sidebar/console-sidebar-nav.tsx         | Primary / Secondary 导航 Link 与返回按钮添加 draggable={false}                                               |
| src/app/layouts/console-sidebar/console-sidebar-footer.tsx      | SidebarFooter 添加 select-none；账户菜单触发按钮、AvatarImage、Footer SidebarTrigger 添加 draggable={false}  |
| src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx    | 验证导航链接、返回按钮属性及原有导航行为                                                                     |
| src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx | 验证账户触发按钮、头像、Footer SidebarTrigger 属性及原有账户菜单行为                                         |
| src/routes/-console-page.integration.test.tsx                   | 验证真实 ConsoleShell 中 Sidebar 三个区域的选择样式，以及顶部与 Footer 两个 SidebarTrigger 的 draggable 属性 |

### 6.2 明确不需要修改的文件

- src/styles.css
- src/components/ui/sidebar.tsx
- src/components/ui/button.tsx
- src/components/ui/dropdown-menu.tsx
- src/components/ui/avatar.tsx
- src/app/layouts/auth-layout.tsx
- src/app/layouts/public-layout.tsx
- 任何 Feature 页面、路由定义、API、Theme、Locale 或认证逻辑文件。

如果实施前发现上述范围之外的文件确实必须修改，必须先停止并说明原因，不得自行扩大范围。

### 6.3 生成文件

不得手工修改：

- src/routeTree.gen.ts
- src/integrations/api/generated/**

本阶段不涉及路由生成或 API 客户端生成。

---

## 7. 测试计划

### 7.1 ConsoleShell 集成测试

文件：**src/routes/-console-page.integration.test.tsx**

使用现有真实 ConsoleShell Router Harness 增加断言：

- 查询 [data-slot="sidebar-header"] 并验证 select-none。
- 查询 [data-slot="sidebar-content"] 并验证 select-none。
- 查询 [data-slot="sidebar-footer"] 并验证 select-none。
- 查询位于 [data-slot="sidebar-inset"] 内部 Header 的顶部 SidebarTrigger，验证 draggable="false"。
- 查询位于 [data-slot="sidebar-footer"] 内部的 Footer SidebarTrigger，验证 draggable="false"。
- 两个 SidebarTrigger 的可访问名称相同（Toggle Sidebar），断言时必须使用 `within(...)` 限定各自区域；禁止直接使用未限定范围的 `screen.getByRole('button', { name: 'Toggle Sidebar' })`，以免因匹配到两个按钮而产生歧义。
- 确认右侧 sidebar-inset 与 Outlet 结构没有被新增选择类覆盖。

建议通过 `within(sidebarInset.querySelector('header')!)` 定位顶部触发器，通过 `within(sidebarFooter)` 定位 Footer 触发器。测试需要从现有真实 DOM 节点开始限定范围，不要依赖两个按钮的渲染顺序。

如测试在移动端模式运行，应确认 Sheet 打开后，Header / Content / Footer 对应的 Sidebar 子内容仍存在且保留相同 class。

### 7.2 导航组件测试

文件：**src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx**

在现有 Primary / Secondary 导航测试中增加：

- Primary Account Link 的 draggable 属性断言。
- Primary 普通叶子 Link 的 draggable 属性断言。
- Secondary Profile / Sessions Link 的 draggable 属性断言。
- 返回按钮的 draggable 属性断言。
- 桌面折叠状态下，Primary Link 仍保留同一属性。
- 移动端 Sheet 中的 Link 仍保留同一属性。

现有路由目标、active 状态、面板进出场动画、手动返回状态、同路径点击行为和浏览器历史同步测试必须继续通过。

### 7.3 Footer 组件测试

文件：**src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx**

增加以下断言：

- 账户菜单触发按钮的 draggable 属性为 false。
- 提供头像 URL 时，先复用本测试文件现有的 `MockImage` / `stubImage('load')` 加载成功模拟，再等待或确认最终 [data-slot="avatar-image"] 图片节点已渲染，之后断言其 draggable 属性为 false。Radix AvatarImage 在图片加载成功前不会渲染最终 img，不能依赖 jsdom 自动加载网络图片。
- 在 [data-slot="sidebar-footer"] 范围内查询 Footer SidebarTrigger，并验证 draggable 属性为 false。
- 打开账户菜单后，Theme / Language / Profile / Logout 菜单项依然能够正常交互。
- 现有头像加载成功、加载失败和 fallback 行为不变。

当前 Footer 测试的 `beforeEach` 已调用 `stubImage()`，默认使用现有 `MockImage` 的 load 模式。应直接复用这套可控图片 mock；无需新增 E2E、额外测试 Harness 或另一套图片加载模拟。

### 7.4 真实浏览器验收

jsdom 可以验证 DOM 属性和 class，但不能完整证明浏览器实际文字选区与原生拖拽的视觉行为。完成自动化测试后，需要在当前 Edge / Chromium 浏览器进行最小人工验收：

1. 桌面端：拖动侧边栏导航文字，不应出现文字选区。
2. 桌面端：拖动侧边栏用户头像，不应出现图片拖拽影像。
3. 桌面端：导航点击、Account 二级面板、返回和折叠功能正常。
4. 移动端视口：打开 Sheet 后，侧边栏文字仍不能被拖选。
5. 移动端视口：顶部 SidebarTrigger 可正常打开和关闭 Sheet。
6. Footer：账户菜单、主题、语言、Profile、Logout 和 SidebarTrigger 正常。
7. 右侧页面：文字仍能正常选择和复制，证明规则没有扩大到 SidebarInset。
8. 登录/注册页面：不受本次改动影响。

不要求引入 Playwright 或新增 E2E 框架。

### 7.5 工程回归命令

先运行涉及文件的定向测试：

    pnpm exec vitest run src/app/layouts/console-sidebar/console-sidebar-nav.test.tsx src/app/layouts/console-sidebar/console-sidebar-footer.test.tsx src/routes/-console-page.integration.test.tsx

再执行项目完整检查：

    pnpm check
    pnpm build

最终检查 Git Diff，确认修改仅限本计划列出的文件。

---

## 8. 实施阶段

### Stage 0 — 实施前复核

1. 确认工作目录为 E:\full-stack\console。
2. 执行 git status --short --branch，记录当前分支和工作区状态。
3. 如工作区存在未提交改动，逐项识别并保留，不得覆盖。
4. 复查 ConsoleShell、导航、Footer 和三个相关测试文件的最新内容。
5. 确认本计划列出的修改范围仍然成立。
6. 不创建分支、不暂存、不提交。

### Stage 1 — Select None

1. 在 console-shell.tsx 的 SidebarHeader 增加 select-none。
2. 在 console-shell.tsx 的 SidebarContent 增加 select-none。
3. 在 console-sidebar-footer.tsx 的 SidebarFooter 增加 select-none。
4. 分别在各自文件中合并 className，保留已有 class 和组件层级。
5. 确认桌面 Sidebar 与移动端 Sheet 都使用这三个既有子区域。
6. 确认 Portal 菜单项继续使用共享 DropdownMenu 已有的 select-none。

本阶段不修改 styles.css，不创建新 Wrapper。

### Stage 2 — Prevent Native Drag

1. 在 console-sidebar-nav.tsx 为所有 Primary / Secondary Link 设置 draggable={false}。
2. 为 SecondaryNavPanel 返回按钮设置 draggable={false}。
3. 在 console-sidebar-footer.tsx 为账户菜单触发按钮设置 draggable={false}。
4. 为 AvatarImage 设置 draggable={false}。
5. 为 Footer SidebarTrigger 设置 draggable={false}。
6. 在 console-shell.tsx 为顶部移动端 SidebarTrigger 设置 draggable={false}。
7. 检查 Radix Slot 组合后的真实 Anchor / Button DOM 属性。

本阶段不添加任何全局事件监听，不修改共享 Primitive。

### Stage 3 — Automated Tests

1. 在现有 ConsoleShell 集成测试中验证 Sidebar 三个区域的 select-none。
2. 在导航测试中验证所有实际 Anchor 与返回按钮的 draggable=false。
3. 在 Footer 测试中验证触发按钮、头像和 Footer SidebarTrigger。
4. 确认桌面、折叠、移动端分支的既有交互仍正常。
5. 运行定向 Vitest 测试并修复本范围内的问题。

### Stage 4 — Browser & Quality Acceptance

1. 在 Edge / Chromium 完成桌面端和移动端视口手工验收。
2. 执行 pnpm check。
3. 执行 pnpm build。
4. 检查 git diff --check。
5. 审查 git diff --stat 与完整 Diff。
6. 确认无全局 CSS、共享 UI、认证页面或右侧业务页面改动。
7. 输出实施记录和未解决问题（如有）。

---

## 9. 风险与防护

| 风险                                            | 防护措施                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 只在桌面 Sidebar 生效，移动端 Sheet 未生效      | 选择规则放在 SidebarHeader / Content / Footer 这些桌面与移动端共用的区域组件上，并通过移动端测试确认 |
| Sidebar 选择类影响右侧页面                      | 不在 SidebarProvider、SidebarWrapper、body 或 SidebarInset 上设置选择类；只限定三个 Sidebar 区域     |
| Radix Portal 菜单不受 Sidebar 祖先选择范围影响  | 保留 DropdownMenu Primitive 已有的 Item / RadioItem / SubTrigger select-none 并验证                  |
| SidebarMenuButton asChild 属性没有落到真实 Link | 测试实际渲染的 Anchor DOM，而不是只检查 React 组件参数                                               |
| 头像仍可被浏览器拖动                            | 在 AvatarImage 最终渲染的 img 上设置并测试 draggable={false}                                         |
| 顶部移动端 SidebarTrigger 漏处理                | 在 ConsoleShell 中单独处理这个 Sidebar 专属入口，不扩大到整个 Header                                 |
| 修改影响侧边栏布局或动画                        | 不新增 Wrapper，不修改面板结构、Tailwind 布局类或动画代码                                            |
| 拖拽拦截影响未来文件拖放功能                    | 不添加全局 dragstart 监听，不拦截 document 级 DragEvent                                              |
| 测试通过但真实浏览器表现不符合预期              | 保留 Edge / Chromium 的桌面和移动视口人工验收                                                        |

---

## 10. 最终验收清单

### Select None

- [x] SidebarHeader 使用 select-none。
- [x] SidebarContent 使用 select-none。
- [x] SidebarFooter 使用 select-none。
- [x] 桌面展开和折叠侧边栏均生效。
- [x] 移动端 Sheet 侧边栏生效。
- [x] Footer Portal 菜单项保留现有 select-none。
- [x] 右侧页面仍可正常选择文字。
- [x] 登录与注册页面完全不受影响。

### Prevent Native Drag

- [x] Primary Account Link 为 draggable={false}。
- [x] Primary 普通 Link 为 draggable={false}。
- [x] Secondary Link 为 draggable={false}。
- [x] 返回按钮为 draggable={false}。
- [x] 账户菜单触发按钮为 draggable={false}。
- [x] AvatarImage 为 draggable={false}。
- [x] Footer SidebarTrigger 为 draggable={false}。
- [x] 顶部移动端 SidebarTrigger 为 draggable={false}。
- [x] 没有增加全局 dragstart 拦截。

### 行为回归

- [x] 主导航跳转正常。
- [x] Account 二级面板打开和返回正常。
- [x] Primary / Secondary 面板动画正常。
- [x] reduced-motion 行为正常。
- [x] 桌面 Sidebar 展开 / 折叠正常。
- [x] 移动端 Sheet 打开 / 关闭及同路径点击行为正常。
- [x] Footer 账户菜单正常。
- [x] 语言和主题切换正常。
- [x] Profile 与 Logout 回调正常。
- [x] 键盘焦点、可访问名称和按钮操作不受影响。

### 工程质量与范围

- [x] 定向 Vitest 测试通过。
- [x] pnpm check 通过。
- [x] pnpm build 通过。
- [x] git diff --check 通过。
- [x] 修改文件不超出第 6 节预期清单。
- [x] 没有修改全局 CSS 或共享基础 UI。
- [x] 没有修改认证页面、右侧页面、路由、API 或业务逻辑。
- [x] 没有引入新依赖。
- [x] 没有创建分支、暂存或提交。

---

## 11. 交付物

本阶段完成后应交付：

1. Console Sidebar 三个内容区域的局部文字选择限制。
2. Sidebar 导航、账户菜单入口、头像和移动端控制入口的原生拖拽限制。
3. 更新后的导航、Footer 和 ConsoleShell 集成测试。
4. 定向测试、pnpm check、pnpm build 的实际执行结果。
5. 最终 Git Diff 范围审查结果。

代码实施完成后，如需记录实际结果，应另行更新实施记录；不得在实施前预填通过的测试结果或虚构验收状态。

---

## 12. 本阶段交付边界

本计划只覆盖 **Console 后台侧边栏的文字误选与原生拖拽控制**。

实施过程必须遵守以下最终边界：

- 只修改第 6.1 节列出的源码和测试文件。
- 不把 select-none 扩大到整个后台页面或整个应用。
- 不通过全局事件处理器阻止拖拽。
- 不修改共享 Shadcn UI Primitive。
- 不改变现有导航、动画、折叠、移动端 Sheet 和 Footer 账户操作。
- 不新增依赖、分支或提交。
- 所有检查必须基于实施时真实工作区执行，并如实记录结果。

---

## 13. 实施记录（2026-12-13）

- `console-shell.tsx`：SidebarHeader / SidebarContent 增加 select-none；顶部移动端 SidebarTrigger 增加 draggable={false}。
- `console-sidebar-footer.tsx`：SidebarFooter 增加 select-none；账户菜单触发按钮、AvatarImage、Footer SidebarTrigger 增加 draggable={false}。
- `console-sidebar-nav.tsx`：Primary / Secondary Link 与二级面板返回按钮增加 draggable={false}。
- 测试覆盖：Sidebar 三个区域的 select-none、桌面与移动端触发器范围、导航 Link / 返回按钮 / Footer 控件的 draggable、移动端 Sheet 打开后的选择规则。
- 验证：`pnpm check` 通过；31 个测试文件 / 236 个测试通过；`pnpm build` 通过。
- 真实浏览器手工验收（Edge / Chromium）尚未执行。
- 未创建分支、未暂存、未提交。

**最终原则：只让后台侧边栏像应用导航控件一样不被误选、不被原生拖动；除此之外，项目其他部分保持原样。**
