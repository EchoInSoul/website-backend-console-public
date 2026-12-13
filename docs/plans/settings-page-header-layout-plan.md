# SettingsPageHeader 页面概览头部组件实施计划

> **计划版本：** v1.3
> **状态：** 基础 SettingsPageHeader 组件已实施；组件测试、公开导出与规范已完成。Profile 页面接入、ConsoleShell main landmark 改造和真实浏览器验收不属于本次基础组件交付。
> **目标项目：** E:\full-stack\console
> **组件目录：** src/components/ui/settings/
> **设计参考：** Windows 11 Settings 页面顶部的「左侧主体信息 + 右侧辅助状态」布局
> **v1.1 修订：** 明确页面 h1 归属与 main landmark；改用容器查询决定左右布局；移除右侧强制不收缩规则；将真实浏览器视觉验收延后至首个真实页面接入。
> **v1.2 修订：** 移除不存在的 Badge 组件依赖；明确 ReactNode 布尔值不应生成 Right 空容器；将 main landmark 测试范围限定为 ConsoleShell 渲染树。
> **v1.3 修订：** 明确当前只交付通用 UI 组件，不迁移 Profile 页面、不修改 ConsoleShell。最终外层 API 为 title / left / right；main landmark 与真实页面浏览器验收留待独立的后续工作。

---

## 1. 背景与建设目标

当前 Settings 组件体系已经包含：

- **SettingsGroup**：组织设置分组、标题和描述。
- **SettingsCard**：提供设置卡片表面、头部、内容和可选折叠能力。
- **SettingsRow**：提供单条设置项的媒体、文字、操作和可选整行折叠能力。

这些组件主要负责设置页面主体内容的组织，尚未定义统一的页面级概览头部。

本计划拟新增 **SettingsPageHeader**，为不同设置页面提供统一的顶部信息布局：

1. 页面标题独立放在最上方。
2. 标题下方采用左右分区布局。
3. 左侧展示当前页面的主体信息。
4. 右侧展示与主体有关的辅助状态、服务信息或快捷操作。
5. 根据 SettingsPageHeader 自身可用容器宽度决定左右或上下排列，避免 Console Sidebar 占宽导致 viewport 断点失真。
6. 左右内容均由调用页面通过 ReactNode 插槽完全控制。

### 1.1 核心设计原则

- 插槽优先：组件定义位置，不定义具体业务内容。
- 布局优先：只负责结构、间距、对齐和响应式。
- 低耦合：不依赖 Feature、API、业务类型或全局 Store。
- 复用现有基础 UI：Avatar、图标、Button 等由调用方按需组合；状态文本可直接使用原生元素和主题 Token。
- 克制扩展：第一版只提供必要 API，不提前建设状态项、操作项等子组件。
- 向后兼容：不修改现有 SettingsGroup、SettingsCard、SettingsRow 的公开 API 和行为。

---

## 2. 设计定位与组件边界

### 2.1 组件定位

SettingsPageHeader 是 **页面级布局组件**，用于组织设置页面顶部的概览信息。

它不是：

- 用户资料组件。
- 账户状态业务组件。
- 设备信息组件。
- 状态标记业务组件。
- 通用卡片组件。
- 新的 Settings 页面容器或路由布局。

### 2.2 与现有组件的关系

建议组件层次调整为：

```text
SettingsPageHeader       页面标题与顶部概览信息
SettingsGroup            页面内的设置分组
└── SettingsCard         设置内容卡片
    └── SettingsRow      单条设置项
```

SettingsPageHeader 与 SettingsGroup 是同一套 Settings UI 中的不同层级，但职责不同：

| 组件               | 负责什么                               | 不负责什么               |
| ------------------ | -------------------------------------- | ------------------------ |
| SettingsPageHeader | 页面标题、主体信息、辅助信息的左右布局 | 设置分组、卡片和表单内容 |
| SettingsGroup      | 一组设置的标题、描述和组间距           | 页面顶部主体信息         |
| SettingsCard       | 设置内容的卡片表面和折叠结构           | 页面概览布局             |
| SettingsRow        | 单条设置项的展示和交互                 | 页面级信息编排           |

SettingsPageHeader 不替代 SettingsGroup，也不应被嵌套在 SettingsCard 中作为常规用法。

---

## 3. 视觉结构与信息组织

### 3.1 页面整体结构

```text
┌──────────────────────────────────────────────────────────────┐
│ 页面标题                                                     │
│                                                              │
│ 左侧主体信息                         右侧辅助信息             │
│ ┌──────────────────────┐             ┌────────┐ ┌────────┐   │
│ │ 头像 / 图标           │             │ 状态 A │ │ 状态 B │   │
│ │ 主体名称              │             └────────┘ └────────┘   │
│ │ 邮箱 / 型号 / 描述    │             ┌────────┐              │
│ │ 身份 / 类别           │             │ 状态 C │              │
│ └──────────────────────┘             └────────┘              │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 左侧 Left：主体信息

Left 用于回答：

**当前这个设置页面主要围绕哪个对象或主题展开？**

适合展示：

- 用户头像、设备图标或其他主体媒体。
- 用户名、设备名称或主体名称。
- 邮箱、设备型号、辅助描述。
- 用户身份、设备类别或主体标签。
- 其他能够帮助用户确认当前主体的信息。

组件不规定具体内容结构。调用方可以组合 Avatar、图标、文本、原生状态标记或自定义组件；不依赖项目当前不存在的 Badge 基础组件。

### 3.3 右侧 Right：辅助信息

Right 用于回答：

**当前主体有哪些值得在页面顶部快速查看的相关状态或辅助信息？**

适合展示：

- 账户安全状态。
- 邮箱或手机号验证状态。
- 云端备份、同步状态。
- 订阅、授权或服务状态。
- 奖励、积分等辅助信息。
- 网络连接、更新状态。
- 与当前页面相关的快捷操作。

建议每个辅助信息组由调用方按需组织为：

```text
图标 + 信息名称 + 状态或描述
```

组件不自动生成这些内容，不负责判断状态，也不为状态强行指定颜色。

### 3.4 主次关系

- Left 是主要内容，应优先获得可用空间。
- Right 是辅助内容，按其实际内容自然占宽。
- 两侧属于同一个概览区域，不默认拆成两张卡片。
- 不要求左右内容数量相同。
- 不要求每个页面都提供 Right。
- Right 省略时，Left 自然占据可用宽度。
- ReactNode 允许 boolean；Right 为 null、undefined、false 或 true 时都视为未提供，不创建空的 Right wrapper。

---

## 4. 公开 API 方案

第一版确定采用 **具名 ReactNode 插槽**，不采用 Compound Components。

### 4.1 推荐类型

```tsx
import type { ComponentProps, ReactNode } from 'react'

type SettingsPageHeaderProps = Omit<
  ComponentProps<'header'>,
  'children' | 'title'
> & {
  /** 当前设置页面的可见标题，最终渲染为 h1。 */
  title: ReactNode

  /** 左侧主体信息。由页面自行组合内容。 */
  left: ReactNode

  /** 右侧辅助状态、服务信息或操作。可以省略。 */
  right?: ReactNode
}
```

### 4.2 API 定义

| 属性             | 类型         | 必填 | 说明                                                        |
| ---------------- | ------------ | ---: | ----------------------------------------------------------- |
| title            | ReactNode    |   是 | 页面标题，组件内部渲染 h1                                   |
| left             | ReactNode    |   是 | 左侧主体信息插槽                                            |
| right            | ReactNode    |   否 | 右侧辅助信息插槽；null、undefined 和 boolean 值均视为未提供 |
| className        | string       |   否 | 根 Header 的样式扩展                                        |
| 其他 Header 属性 | 对应原生属性 |   否 | 透传到根 header                                             |

Right 的存在性判断必须兼容 ReactNode 的布尔值：

```tsx
const hasRight =
  right !== null && right !== undefined && right !== false && right !== true
```

仅在 hasRight 为 true 时创建 Right wrapper。这样 right={condition && <RightContent />} 在条件为 false 时不会留下空容器。

### 4.3 为什么使用 Props 插槽

目前只有三个稳定且明确的区域：

- 标题。
- 左侧主体信息。
- 右侧辅助信息。

通过具名 Props 已经可以表达完整布局，不需要为插槽本身创建额外组件。

不建议第一版增加：

```text
SettingsPageHeaderTitle
SettingsPageHeaderLeft
SettingsPageHeaderRight
```

这些子组件没有独立行为、状态或复用职责，单独建立只会增加导出和维护成本。

### 4.4 使用示例

```tsx
import { SettingsPageHeader } from '#/components/ui/settings'

import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'

import { Cloud, ShieldCheck } from 'lucide-react'

function ProfileSettingsHeader() {
  return (
    <SettingsPageHeader
      title="个人资料"
      left={
        <div className="flex min-w-0 items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src="/avatar.png" alt="" />
            <AvatarFallback>ML</AvatarFallback>
          </Avatar>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-base font-semibold">
              MULTUS LOVE
            </span>
            <span className="break-all text-sm text-muted-foreground">
              multuslove@example.com
            </span>
            <span className="text-sm text-muted-foreground">管理员</span>
          </div>
        </div>
      }
      right={
        <>
          <div className="flex items-center gap-3">
            <ShieldCheck aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span>账户安全</span>
              <span className="inline-flex w-fit rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                保护正常
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Cloud aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span>云端同步</span>
              <span className="text-sm text-muted-foreground">同步正常</span>
            </div>
          </div>
        </>
      }
    />
  )
}
```

说明：

- 示例只用于展示插槽组合方式，不属于组件内部实现。
- 页面可以使用任意现有组件或原生 HTML。
- Right 也可以放置按钮、链接或其他快捷操作。
- 如果调用方不需要辅助信息，直接省略 right。
- 不需要为不同的业务页面新增不同的 Header 组件。

---

## 5. DOM 语义与结构约束

### 5.1 推荐 DOM 结构

```html
<header data-slot="settings-page-header">
  <h1 data-slot="settings-page-header-title">页面标题</h1>

  <div data-slot="settings-page-header-layout">
    <div data-slot="settings-page-header-left-slot">左侧主体信息</div>

    <div data-slot="settings-page-header-right-slot">右侧辅助信息</div>
  </div>
</header>
```

### 5.2 DOM 约束

1. 根节点使用原生 header。
2. 页面标题使用 h1，不能使用普通 div 模拟标题。
3. Left 和 Right 使用普通 div 布局容器。
4. Right 的视觉命名不意味着必须使用 HTML right 地标元素。
5. DOM 顺序必须固定为标题、Left、Right。
6. 不将整个 Header 包装成链接或按钮。
7. 不自动添加 role、aria-live 或 status 语义；这些语义由实际业务内容决定。
8. 为根节点、标题、布局容器、Left 和 Right 五个结构设置稳定的 data-slot，便于测试和定位。
9. 不生成多余的空 Right 容器。

### 5.3 原生属性透传

除 title 和 children 由组件 API 接管之外，其他 header 原生属性应正常透传：

- id。
- aria-*。
- data-*。
- role（调用方确有需要时）。
- className。

组件内部应使用 cn() 合并根节点 className。

### 5.4 页面标题层级与 Landmark

- SettingsPageHeader 根节点使用 header，负责当前设置页面的标题和概览信息。
- 在 Console 实际页面中，SettingsPageHeader 必须位于 ConsoleShell 提供的 main 内部；main 由应用 Shell 负责，不由 SettingsPageHeader 自己创建。
- ConsoleShell 顶部全局导航 header 保持在 main 外；SettingsPageHeader 内部 header 位于 main 内，不承担应用级 banner landmark。
- 当前页面使用 SettingsPageHeader 时，它的 h1 是该页面唯一主标题；页面其他分组继续从 h2 开始。
- 不给 SettingsPageHeader 手动添加 role=banner，也不在组件内部额外创建 main。

---

## 6. 布局与响应式规范

### 6.1 使用容器宽度决定布局

第一版不再使用浏览器视口的 lg / xl 断点直接决定左右布局，而是使用 Tailwind CSS 4 的命名 Container Query。

原因：Console 左侧 Sidebar 会占用可用宽度，浏览器视口宽度并不等于 Settings 内容区宽度。相同的 1024px 视口，在 Sidebar 展开和收起时，可用空间可能明显不同。

规则：

- SettingsPageHeader 根节点建立名为 settings-page-header 的 inline-size 容器。
- 内容容器宽度达到 48rem（768px）时，Left 与 Right 切换为左右排列。
- 内容容器低于 48rem 时，保持纵向排列。
- 48rem 是首版布局阈值，不是永久不可调整的设计常量；首个真实页面接入时依据实际内容密度验证。
- 不通过 window.innerWidth、ResizeObserver 或 React state 判断尺寸。

推荐 Tailwind CSS 4 类名方向：

- 根 header：@container/settings-page-header
- 布局容器：默认 flex-col；达到 @3xl/settings-page-header 后切换 flex-row。
- 桌面容器达到阈值后使用 items-center 和 justify-between。

这里的 @3xl 是 Container Query 断点，不是 viewport 的 3xl 断点；它基于 SettingsPageHeader 自身可用宽度。

### 6.2 Left 与 Right 的空间分配

桌面端：

- Left 使用 min-w-0 和 flex-1，优先获得剩余宽度。
- Right 使用 min-w-0、max-w-full 和 flex-wrap。
- Right 根据实际内容自然占宽；空间不足时允许收缩并换行。
- 不给 Right 添加 shrink-0，也不设置固定宽度或强制 50% 比例。
- 两侧通过 justify-between 拉开距离；Right 内部通过 gap-x / gap-y 保持组间距。
- 两侧垂直居中，但内容过多时允许按自然高度增长。

窄容器：

- Left 始终排在前面并占据完整行。
- Right 排在 Left 下方，内部项目自然换行。
- 不通过缩小文字、图标或控件维持左右排列。
- 不允许因插槽内容的最小内容宽度造成整个页面横向溢出；组件 wrapper 使用 min-w-0，具体插槽内容也应由调用方避免设置不合理的固定宽度。

### 6.3 推荐布局基线

实现时采用以下结构方向：

- 根 header 使用 cn() 合并 className，并建立命名容器 settings-page-header。
- 标题仍然独占一行。
- layout 是 flex flex-col；在 @3xl/settings-page-header 之后切换为 flex-row、items-center 和 justify-between。
- Left 使用 min-w-0 flex-1。
- Right 使用 flex min-w-0 max-w-full flex-wrap，并设置横向、纵向 gap；桌面端内容靠右。
- Right 使用 hasRight 判断是否有内容：排除 null、undefined、false 和 true；不能只判断 nullish，因为 `right={condition && <RightContent />}` 在条件为 false 时会传入 false。未提供有效插槽内容时不生成空容器。
- 不添加卡片背景、边框、阴影或动画。

### 6.4 不采用 JavaScript 断点判断

响应式完全使用 CSS / Tailwind Container Query 完成：

- 不使用 window.innerWidth。
- 不使用 ResizeObserver 判断屏幕尺寸。
- 不增加 React state。
- 不新增全局断点配置。
- 不再把 1024px 浏览器视口直接等同于左右布局切换条件。

## 7. 视觉与主题规范

### 7.1 视觉方向

借鉴 Windows 11 Settings 的信息组织方式：

- 标题独立。
- 左侧强调主体身份。
- 右侧呈现状态和辅助信息。
- 信息排布舒展。
- 不使用过度装饰的卡片和阴影。
- 通过留白、字号层级和对齐关系形成视觉秩序。

### 7.2 背景、边框和阴影

第一版默认：

- 根节点不增加独立 Card 背景。
- 不增加明显边框。
- 不增加阴影。
- 不强制添加分割线。
- 不设置固定高度。
- 不设置固定宽度。

Header 应与页面内容自然衔接。

### 7.3 颜色 Token

优先复用项目已有 Theme Token：

- text-foreground。
- text-muted-foreground。
- 项目现有背景和边框 Token（确有需要时）。

不在组件中硬编码深色背景、白色文字或蓝色状态。

状态颜色由调用方结合现有主题 Token、原生元素或项目已有组件自行决定；本组件不提供专用状态标记组件。

### 7.4 图标和媒体

- 组件不导入 lucide-react。
- 不自动创建 Avatar。
- 不自动插入占位图标。
- 装饰性 SVG 或图标由调用方添加 aria-hidden="true"。
- 有信息意义的图片应由调用方提供合适的替代文本。

---

## 8. 无障碍与交互约束

这是一个布局组件，但仍需保证页面语义和内容顺序正确。

1. 标题必须使用 h1。
2. Left 和 Right 中的控件由调用方负责提供可访问名称。
3. 状态信息不得仅使用颜色或图标表达。
4. 不自动添加 aria-live，避免普通静态信息被误报为实时通知。
5. 不自动将 Right 里的内容标记为 status。
6. 不为静态容器添加 tabindex。
7. 不接管子元素的键盘行为和焦点管理。
8. 允许插槽中出现 Button、Link、Switch 等交互元素，但这些元素的语义和行为由调用方负责。
9. DOM 顺序应保持与视觉阅读顺序一致：标题 → 主体 → 辅助信息。

---

## 9. 文件范围与变更清单

### 9.1 新增文件

| 文件                                                     | 内容                               |
| -------------------------------------------------------- | ---------------------------------- |
| src/components/ui/settings/settings-page-header.tsx      | 组件实现、Props 类型、具名插槽     |
| src/components/ui/settings/settings-page-header.test.tsx | 组件结构、插槽、属性透传和语义测试 |

### 9.2 修改文件

| 文件                                          | 内容                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| src/components/ui/settings/index.ts           | 导出 SettingsPageHeader 和 SettingsPageHeaderProps                        |
| src/app/layouts/console-shell.tsx             | 将路由内容包装为 main landmark，保留现有顶部全局 header                   |
| src/routes/-console-page.integration.test.tsx | 增加主内容区 landmark 回归测试，确认 Outlet 内容位于 main 内              |
| docs/standards/settings-ui-components.md      | 更新至 v1.3，记录新组件 API、h1 归属、main landmark、容器响应式和测试规范 |
| docs/standards/README.md                      | 更新 Settings UI 规范索引的组件范围描述                                   |

本次文件范围为 2 个新增文件、5 个修改文件，共 7 个文件。

### 9.3 明确不修改

- settings-card.tsx。
- settings-row.tsx。
- settings-group.tsx。
- use-settings-collapsible.ts。
- 现有 SettingsCard / SettingsRow / SettingsGroup 测试。
- components/ui/card.tsx。
- components/ui/avatar.tsx。
- components/ui/button.tsx。
- package.json。
- pnpm-lock.yaml。
- Profile、Account、Security 等 Feature 页面和业务 Hook。
- API 文件及 Orval 生成文件。
- TanStack Router 生成文件。
- 不创建 Demo 路由或临时业务页面。

### 9.4 依赖约束

本次不新增依赖。

只使用：

- React / TypeScript。
- 项目现有 cn()。
- Tailwind CSS 4 内置 Container Query。
- 当前已有 CSS Theme Token。
- 项目已有 Vitest、Testing Library 和 userEvent。

## 10. 测试计划

### 10.1 SettingsPageHeader 组件测试

新增文件：

src/components/ui/settings/settings-page-header.test.tsx

使用项目现有 Vitest、jsdom、Testing Library，不安装新依赖。

### 10.2 基础结构测试

| 测试场景       | 验收要求                                               |
| -------------- | ------------------------------------------------------ |
| 渲染页面标题   | 可通过 heading level 1 定位                            |
| 渲染 Left      | 传入的内容正常显示                                     |
| 渲染 Right     | 传入的辅助信息正常显示                                 |
| 省略 Right     | 不生成空 Right 容器                                    |
| Right 为 false | 不生成空 Right 容器，包括条件表达式结果为 false 的情况 |
| Right 为 true  | 不生成空 Right 容器                                    |
| DOM 顺序       | 标题在前，Left 在前，Right 在后                        |
| 插槽隔离       | Left 和 Right 不互相嵌套                               |
| data-slot      | 根、标题、布局、Left、Right 标识正确                   |

### 10.3 Props 与语义测试

- className 正确合并到根 header。
- id、data-* 和 aria-* 原生 Header 属性正常透传。
- title 接受文本和 ReactNode。
- left 接受复杂 JSX。
- right 接受复杂 JSX，也允许省略。
- 标题真实渲染为 h1。
- 根节点真实渲染为 header。
- 不生成多余 button、link 或 status role。
- 不自动隐藏有意义的插槽内容。
- 不改变插槽内控件原有的可访问名称。
- 组件测试验证真实 DOM 标签与可观察行为，不依赖 Tailwind class 字符串推断布局结果。

### 10.4 ConsoleShell 主内容区集成测试（后续应用布局工作）

> 本节保留为应用 Shell 的后续语义改造建议，不属于本轮基础 UI 组件交付。当前不修改 ConsoleShell，也不将该集成测试列为本轮组件验收项。

修改现有文件：

src/routes/-console-page.integration.test.tsx

在现有「路由内容渲染在真实 ConsoleShell Outlet 中」测试中增加以下断言：

- 在 ConsoleShell / SidebarInset 渲染树内使用 within(...).getByRole('main') 获取主内容区。
- 当前匹配路由的 Outlet marker 必须位于 main 内。
- ConsoleShell 渲染树中只存在一个 main landmark；不对整个应用或其他互斥路由的渲染树作全局唯一性断言。
- SidebarInset 仍包含该 main，现有 Outlet 与 Sidebar 结构不变。

该测试与 ConsoleShell 的 main 包装修改一起落地，防止后续页面误把内容放到主地标之外。

SettingsPageHeader 自身的根 header 必须由页面放在 main 内容区内部。HTML header 位于 main 内时，不应作为应用级 banner landmark；ConsoleShell 顶部导航 header 仍保持在 main 外部。

### 10.5 不在 jsdom 中测试的内容

jsdom 不负责真实 CSS Container Query 布局计算，因此不通过断言 class 字符串代替浏览器布局验证。

本阶段自动化测试只覆盖 DOM、插槽、属性、语义与 ConsoleShell landmark 结构。真实左右排布、自然换行、断点和主题效果，按第 11 节在首个真实消费者接入阶段验收。

## 11. 分阶段浏览器视觉验收

### 11.1 当前组件新增阶段

本次不新增 Demo 路由，也不临时接入 Profile 等业务页面。

因此当前阶段的交付门槛为：

- 组件结构与插槽单元测试通过。
- SettingsPageHeader 组件测试通过；ConsoleShell main landmark 集成测试另属应用布局工作。
- Tailwind CSS 4 Container Query 类名能够通过项目构建扫描。
- 不声称已经完成真实浏览器布局验收。

不得为了验证组件而重新创建此前已经删除的 Display Settings Demo，也不得新增临时路由。

### 11.2 首个真实页面接入阶段

在 Profile 或其他第一个真实 Settings 页面使用 SettingsPageHeader 时，必须安排浏览器视觉验收。

验收时重点记录 SettingsPageHeader 根容器的实际内容宽度，而不是只记录浏览器视口宽度。至少覆盖：

| 浏览器视口 | Sidebar 状态     | 重点检查                                   |
| ---------- | ---------------- | ------------------------------------------ |
| 1440px     | 展开、收起各一次 | 内容容器达到阈值时左右布局、两侧间距       |
| 1280px     | 展开             | 检查 Sidebar 占宽后是否正确切换            |
| 1024px     | 展开、收起各一次 | 不以视口宽度强制左右排布，检查容器实际宽度 |
| 768px      | 收起             | 检查临界附近的纵向布局与切换               |
| 390px      | 移动端           | 文本折行、图标尺寸、Right 换行、无横向溢出 |
| 360px      | 移动端           | 极窄容器下内容可读性                       |

布局验收以容器宽度为准：

- 容器宽度达到 48rem（768px）时预期左右排列。
- 容器宽度低于 48rem 时预期上下排列。
- 若真实内容在 48rem 临界处仍明显拥挤，应先检查 Left / Right 的内容宽度与换行方式，再决定是否调整 Container Query 阈值。

### 11.3 必须检查的内容组合

- Right 有两组、三组或更多内容的情况。
- Right 完全省略的情况。
- Left 为头像 + 多行信息的情况。
- Left 为设备图标 + 型号 + 状态的情况。
- Right 中包含按钮或链接的情况。
- Left 名称、邮箱或描述较长的情况。
- 浅色和深色主题。
- Sidebar 展开与收起时的内容容器宽度变化。
- 页面不存在水平溢出，交互控件不会被挤压到不可用。

## 12. 实施顺序

### Task 0：实施前检查

1. 确认工作区仍位于 development 分支。
2. 检查工作区状态，识别并保留所有已有修改。
3. 再次检查 Settings 目录和导出入口。
4. 检查 ConsoleShell 与现有路由集成测试。
5. 检查 Settings 标准文档当前版本，防止覆盖并行变更。
6. 确认没有需要新增的依赖。

**产出：** 本次实施的准确基线和文件范围。

### Task 1：建立类型和公开 API

1. 在 settings-page-header.tsx 定义 SettingsPageHeaderProps。
2. 明确 title、left 必填。
3. 明确 right 可选。
4. 使用原生 header 属性作为基础类型。
5. 排除原生 title 属性和 children，避免与组件插槽冲突。

**产出：** 明确、精简的公开 Props 类型。

### Task 2：实现组件结构与标题语义

1. 创建根 header。
2. 渲染语义化 h1。
3. 建立布局容器。
4. 建立 Left 插槽容器。
5. 仅在 hasRight 为 true 时建立 Right 容器；null、undefined、false 和 true 均视为未提供。
6. 设置稳定 data-slot。
7. 通过 cn() 合并 className。
8. 透传其余原生 header 属性。
9. 在文档中明确该组件应放在应用 main 内容区内，不单独承担应用级 banner 职责。

**产出：** 可独立使用且语义边界明确的 SettingsPageHeader。

### Task 3：实现响应式样式

1. 根 header 建立命名 Container Query 容器。
2. 容器宽度低于 48rem 时默认纵向排列。
3. 容器达到 48rem 时切换为左右排列。
4. Left 使用 min-w-0 和 flex-1。
5. Right 使用 min-w-0、max-w-full 和 flex-wrap。
6. 不为 Right 添加 shrink-0。
7. 不新增背景、边框、阴影或动画。
8. 不引入 JavaScript 断点判断。

**产出：** 根据实际内容宽度切换的桌面与窄屏布局。

### Task 4（延期）：为 Console 内容区建立 main landmark

> 该任务属于应用 Shell 语义工作，按本轮 UI-only 范围暂不实施。SettingsPageHeader 不创建 main，调用方应将其放入应用提供的主内容区域。

修改 src/app/layouts/console-shell.tsx：

1. 保留现有应用顶部导航 header。
2. 将原来承载 children 的 div 改为 main。
3. main 使用 min-w-0 flex-1，避免子页面内容撑破布局。
4. main 内只承载当前路由 Outlet，不移动 Sidebar 或全局顶部导航。

修改 src/routes/-console-page.integration.test.tsx：

1. 在现有真实 ConsoleShell Outlet 测试中获取 main landmark。
2. 断言 Outlet marker 位于 main 内。
3. 断言 ConsoleShell 渲染树内有且只有一个 main landmark；不对 AuthLayout 或 RootNotFound 等互斥页面作全局断言。
4. 保留原有 SidebarInset、路由和移动端测试行为。

**产出：** Settings 页面获得正确的主内容语义容器，并有集成测试保护。

### Task 5：接入公共导出

在 settings/index.ts 中导出：

- SettingsPageHeader。
- SettingsPageHeaderProps。

不导出内部辅助函数或实现细节。

**产出：** 调用方从统一 Settings 入口导入组件。

### Task 6：补充组件测试

按第 10 节执行结构、Props、语义、插槽与可选 Right 测试。

**产出：** settings-page-header.test.tsx。

### Task 7：更新规范文档

1. 将 Settings UI 规范版本提升为 v1.3。
2. 更新组件层次，加入 SettingsPageHeader。
3. 增加 SettingsPageHeader API 和使用示例。
4. 明确使用该组件时由其 h1 承担页面主标题；其他页面仍由页面自身决定标题。
5. 将原有「页面 h1 不由 Settings 组件决定」规则替换为新规则。
6. 规定 SettingsPageHeader 必须放在 ConsoleShell 的 main 内容区内。
7. 记录 Container Query 响应式、48rem 阈值和 Left / Right 空间规则。
8. 增加组件与 ConsoleShell landmark 测试要求。
9. 明确真实浏览器视觉验收延后到首个真实消费者接入，不创建 Demo 路由。
10. 更新 docs/standards/README.md 中的索引描述。

**产出：** 代码和规范一致。

### Task 8：质量验证

执行格式检查、项目完整检查、构建和 Git diff 检查。

**产出：** 可交付且变更范围准确的实现。

## 13. 质量检查命令

先对本次涉及的代码、测试和文档执行 Prettier 检查，检查范围包括：

- src/components/ui/settings/settings-page-header.tsx
- src/components/ui/settings/settings-page-header.test.tsx
- src/components/ui/settings/index.ts
- src/app/layouts/console-shell.tsx
- src/routes/-console-page.integration.test.tsx
- docs/standards/settings-ui-components.md
- docs/standards/README.md

再依次执行：

- pnpm check
- pnpm build
- git diff --check

验收时同时检查：

- TypeScript 类型正确。
- ESLint 无新增错误或警告。
- 新增组件测试与 ConsoleShell landmark 集成测试通过。
- API 生成检查没有无关变化。
- 生产构建通过。
- Git 变更只有计划范围内的文件。
- 没有锁文件和依赖变化。
- 项目路由中没有新增 Demo 页面。

## 14. 版本管理约束

本计划对应一次独立的组件新增任务。

实施阶段：

- 不创建新分支。
- 默认在 development 分支。
- 不覆盖用户已有工作区修改。
- 不擅自暂存文件。
- 不擅自提交。
- 不推送远程分支。

需要提交时，另行确认提交范围和中文提交信息。

---

## 15. 第一版明确不做的内容

以下内容不属于本次任务：

1. SettingsPageHeaderStatus 状态项组件。
2. SettingsPageHeaderAction 专用操作组件。
3. SettingsPageHeaderLeft 子组件。
4. SettingsPageHeaderRight 子组件。
5. variant="compact" / "default" 等多套设计变体。
6. 自动识别头像、设备或账户数据。
7. 状态颜色和图标自动映射。
8. Header 折叠、动画、滚动吸顶。
9. API 请求、Query 状态或业务数据管理。
10. Profile / Account 等真实业务页面接入。
11. Demo 路由或独立演示页面。
12. 新增第三方依赖。

这些能力只有在真实页面出现明确且重复的需求后才重新评估。

---

## 16. 最终验收清单

### 组件 API

- [ ] 新增 SettingsPageHeader。
- [ ] 提供 title、left、right 三个插槽。
- [ ] title 和 left 必填，right 可选。
- [ ] 所有插槽接受 ReactNode。
- [ ] 不额外创建插槽子组件。
- [ ] 支持 Header 原生属性透传。
- [ ] 支持根节点 className。

### 结构与语义

- [ ] 根节点使用 header。
- [ ] 页面标题使用 h1。
- [ ] （后续应用布局工作）SettingsPageHeader 实际页面用法位于应用提供的 main 内。
- [ ] （后续应用布局工作）应用级全局 header 保持在 main 外。
- [ ] （后续应用布局工作）应用 Shell 渲染树中只存在一个 main landmark。
- [ ] DOM 顺序为 Title → Left → Right。
- [ ] Right 省略时不生成空容器。
- [ ] 根节点、标题、布局容器、Left 和 Right 五个结构提供 data-slot。
- [ ] 不额外创建 banner、status 或交互语义。
- [ ] Settings UI 规范明确更新页面 h1 的归属规则。

### 视觉与响应式

- [ ] 使用 Tailwind CSS 4 Container Query，而不是 viewport lg 断点。
- [ ] 容器达到 48rem 时左右排列，低于 48rem 时上下排列。
- [ ] Left 使用 min-w-0 和 flex-1，优先获得空间。
- [ ] Right 使用 min-w-0、max-w-full 和 flex-wrap。
- [ ] Right 不使用 shrink-0，不设置固定宽度。
- [ ] 左右区域垂直居中。
- [ ] 不默认添加卡片背景、边框和阴影。
- [ ] 浅色和深色主题使用现有 Token。
- [ ] 不发生水平溢出。

### 测试与验收

- [ ] SettingsPageHeader 组件测试通过。
- [ ] （后续应用布局工作）Shell 集成测试确认 Outlet 位于唯一 main landmark 内。
- [ ] jsdom 不用于断言真实 Container Query 布局。
- [ ] 不新增 Demo 路由。
- [ ] 首个真实 Settings 页面接入时完成浏览器视觉验收。
- [ ] 浏览器验收覆盖 Sidebar 展开 / 收起及容器宽度临界值。

### 工程质量

- [ ] 新增 2 个文件，修改 5 个文件，共 7 个文件。
- [ ] 更新 Settings UI 标准文档至 v1.3。
- [ ] 更新标准文档索引。
- [ ] 不新增依赖。
- [ ] 不修改现有 SettingsCard、SettingsRow、SettingsGroup 的行为。
- [ ] pnpm check 通过。
- [ ] pnpm build 通过。
- [ ] git diff --check 通过。
- [ ] 没有无关文件变更。
- [ ] 未擅自暂存、提交或推送。

## 17. 最终方案结论

本次只新增一个公开组件：**SettingsPageHeader**。

它使用三个具名插槽：

- title：页面标题。
- left：左侧主体信息。
- right：右侧辅助信息。

组件负责统一布局、对齐、间距、Container Query 响应式与基础语义；页面负责决定具体内容、状态含义、图标、操作和业务行为。

SettingsPageHeader 根节点使用 header，组件自身不创建 main。真实页面应由调用方将其放入应用提供的主内容区域；应用 Shell 的 main landmark 与全局导航层级由独立的应用布局规范负责，本计划不修改 ConsoleShell。

页面标题由 SettingsPageHeader 内部的 h1 承担。Settings UI v1.3 规范将明确这一使用规则，避免同一页面重复出现 h1。

左右布局根据组件自身的可用容器宽度决定：达到 48rem 时横向排列，低于阈值时纵向排列。Left 优先获得可用空间，Right 可以收缩和换行，不强制保持固定宽度。

第一阶段不新增 Demo 路由，也不接入 Profile 等业务页面；本次只完成组件自身的 DOM、插槽、属性与响应式类实现测试。真实浏览器视觉验收在首个真实 Settings 页面接入时完成；应用 Shell 的 main landmark 集成另行安排。

**第一版继续以精简、通用、可组合为目标，不增加状态子组件、不增加多余变体、不接入业务 API。**
