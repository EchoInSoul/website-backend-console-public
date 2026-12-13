# Settings UI 组件 API 规范

> 状态：v1.6，SettingsPageHeader 及 Left / Right / RightItem 基础组件已实现；本轮仅交付 UI 组件、测试与规范，不接入 Profile 等业务页面。示例仅说明组件组合方式；main landmark 由应用级布局负责，组件自身不创建 main。
>
> 适用范围：Console 后台中无业务语义的通用设置页面布局
>
> 实施位置：src/components/ui/settings/
>
> 关联规范：[React 组件规范](react-components.md)、[项目结构规范](project-structure.md)、[测试规范](testing.md)

## 1. 目标与边界

本规范定义一套通用 Settings UI 组件，用于组织账户资料、安全、通知、外观、偏好和系统配置等设置页面。

组件的目标是统一设置页面的视觉语言和布局方式，同时保留内容与交互的自由度。调用方可以在设置行中组合 Input、Select、Switch、Checkbox、Slider、Avatar、Button 或自定义 React 节点。

### 1.1 设计目标

- 采用类似 shadcn/ui 的 Compound Components（组合式组件）API。
- 视觉上继承旧 shadcn-admin 设置页面的轻量卡片、分组和横向设置行设计。
- 使用 Console 当前 Tailwind CSS 4、Shadcn UI 和 CSS Theme Tokens。
- 提供 SettingsPageHeader 页面级头部，并根据组件自身容器宽度切换左右或纵向布局。
- 默认桌面端左右布局，在窄屏下自然调整为纵向布局。
- 支持普通卡片和可折叠卡片。
- 允许通过 children 和 className 扩展，不把内容控件写死在组件内部。

### 1.2 职责边界

Settings UI 只负责展示结构、布局、样式和卡片折叠交互。

不得负责：

- 用户、文章、分类、权限等业务数据。
- API 请求、TanStack Query、Axios、Orval 或缓存失效。
- 表单 Schema、字段校验、提交状态和业务保存逻辑。
- 全局主题、语言或认证状态。
- 自动生成保存按钮、脏状态检测或确认弹窗。

业务状态由所属 Feature 管理；表单校验与提交继续使用项目现有的 react-hook-form + zod + Shadcn Form。

## 2. 组件层次

当前组件体系包含一个页面级组件及三个主体组件族：

| 组件                        | 职责                                            |
| --------------------------- | ----------------------------------------------- |
| SettingsPageHeader          | 页面标题、主体信息与辅助信息的顶部布局          |
| SettingsPageHeaderLeft      | Header 左侧媒体、主体名称、描述和补充信息的布局 |
| SettingsPageHeaderRight     | Header 右侧多个辅助信息项的排列、间距和换行     |
| SettingsPageHeaderRightItem | Header 右侧单条辅助信息的图标、标题和描述布局   |
| SettingsGroup               | 设置分组、标题、描述和组间距                    |
| SettingsCard                | 设置卡片表面、标题区域、内容区域和可选折叠      |
| SettingsRow                 | 卡片内部单条设置项的图标、文字和操作布局        |

每个组件族可以包含少量职责明确的组合子组件。子组件属于对应组件族，不作为独立业务能力。

### 2.1 组件树

```text
SettingsPageHeader
├── SettingsPageHeaderLeft
└── SettingsPageHeaderRight
    └── SettingsPageHeaderRightItem

SettingsGroup
└── SettingsCard
    ├── SettingsCardHeader
    │   ├── 普通卡片：Media（可选）+ Heading（Title + Description）
    │   ├── 可折叠卡片：Heading（h2-h6）> Trigger（Media + TriggerContent）
    │   │   └── TriggerContent：Title + Description（均为行内元素）
    │   └── SettingsCardAction（可选；与 Heading 同级）
    └── SettingsCardContent
        └── SettingsRow
            ├── SettingsRowMedia
            ├── SettingsRowContent
            │   ├── SettingsRowTitle
            │   └── SettingsRowDescription
            └── SettingsRowActions
```

说明：

- SettingsPageHeader 是页面级组件，放在 ConsoleShell 的 main 内容区顶部；它不嵌套在 SettingsCard 中，也不承担设置分组职责。
- SettingsPageHeader 不接受 children，不包裹 SettingsGroup；页面按 Header → Group → Card 的顺序组合，上面的树表示概念层级，不是 DOM 嵌套关系。
- SettingsGroup 可以包含多个 SettingsCard。
- SettingsCard 可以单独使用，不强制包在 SettingsGroup 中；独立使用时通过 SettingsCardHeading 的 level 指定符合页面标题层级的 h2-h6。
- SettingsCardHeader、SettingsCardContent 分别承担卡片头部和内容区域。
- SettingsRow 可以单独组合，不强制要求必须存在图标、描述或操作区域。
- SettingsCardTrigger 只用于可折叠卡片；普通卡片使用静态头部内容。
- SettingsCardAction 是头部尾部区域，可以放纯文本摘要、状态或按钮；它与 Heading 同级，不得放进 SettingsCardTrigger，避免按钮嵌套按钮。

## 3. 公共导入路径

实现后统一从以下路径导入：

```tsx
import {
  SettingsPageHeader,
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
  SettingsGroup,
  SettingsCard,
  SettingsCardHeader,
  SettingsCardMedia,
  SettingsCardHeading,
  SettingsCardTitle,
  SettingsCardDescription,
  SettingsCardTrigger,
  SettingsCardTriggerContent,
  SettingsCardAction,
  SettingsCardContent,
  SettingsRow,
  SettingsRowMedia,
  SettingsRowContent,
  SettingsRowTitle,
  SettingsRowDescription,
  SettingsRowActions,
} from '#/components/ui/settings'
```

目录结构：

```text
src/components/ui/settings/
├── index.ts
├── use-settings-collapsible.ts
├── settings-page-header.tsx
├── settings-page-header-sides.tsx
├── settings-page-header-sides.test.tsx
├── settings-group.tsx
├── settings-card.tsx
└── settings-row.tsx
```

不为每个子组件机械创建单独文件。SettingsPageHeader 的外层布局放在 settings-page-header.tsx；Left、Right、RightItem 三个二层内容组件集中放在 settings-page-header-sides.tsx；对应测试与源码共置。SettingsCard 的头部、标题、描述、触发器、触发器文本容器、操作区域和内容区域放在 settings-card.tsx；SettingsRow 的子组件放在 settings-row.tsx。

index.ts 是 Settings 组件族的显式公开入口，只导出这套组件及必要的 Props 类型；它不是全项目的全面 barrel，不导出内部 Context、状态 Hook 或实现细节。use-settings-collapsible.ts 是组件族内部共享实现，不得从 index.ts 导出。

## 4. SettingsGroup API

### 4.1 用途

SettingsGroup 表示一个具有明确标题的设置区域，例如“个人资料”“安全设置”“通知偏好”。

建议使用语义化 section，并通过标题建立可访问的区域名称。

### 4.2 Props

children 在 TypeScript API 中必须提供；不能仅依赖运行时约定。

类型基线：

```tsx
type SettingsGroupProps = Omit<
  React.ComponentProps<'section'>,
  'title' | 'children' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
> & {
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
}
```

| Prop                                            | 类型           | 必填 | 默认值   | 说明                                |
| ----------------------------------------------- | -------------- | ---- | -------- | ----------------------------------- |
| title                                           | ReactNode      | 是   | —        | 分组标题，使用语义化二级标题呈现    |
| description                                     | ReactNode      | 否   | —        | 分组补充说明                        |
| children                                        | ReactNode      | 是   | —        | 放置一个或多个 SettingsCard         |
| aria-labelledby / aria-label / aria-describedby | 不允许         | —    | 内部生成 | 组件通过 useId() 维护标题和描述关联 |
| className                                       | string         | 否   | —        | 扩展根容器样式                      |
| 其他 section 属性                               | 对应 HTML 属性 | 否   | —        | 透传到 section                      |

### 4.3 布局约定

- 根节点使用 section，并通过 useId() 为标题生成稳定 id。
- 标题使用 h2，并将其 id 设置到 section 的 aria-labelledby。
- 不接受外部 aria-label / aria-labelledby 覆盖组件内部的标题关联；可见 title 始终是区域名称。
- description 使用辅助说明文字样式；存在时为其生成 id，并通过 aria-describedby 关联到 section。
- 标题使用 text-lg font-semibold text-foreground，description 使用 text-sm text-muted-foreground。
- 标题与卡片内容保持清晰层次，二者间距为 12px（space-y-3）。
- 多个卡片之间使用统一且紧凑的垂直间距（space-y-3）。
- 不设置固定宽度，由页面容器决定最大宽度。

## 5. SettingsPageHeader API

### 5.1 用途

SettingsPageHeader 是页面级布局组件，用于组织设置页面顶部的概览信息：

- 页面标题使用 h1。
- 左侧 `left` 插槽展示当前页面主体信息。
- 右侧 `right` 插槽展示辅助状态、服务信息或快捷操作。

它不是用户资料组件、账户状态组件、卡片组件或路由布局。页面通过 ReactNode 插槽完全控制内容，组件只负责结构、对齐、间距和响应式。

### 5.2 Props

```tsx
type SettingsPageHeaderProps = Omit<
  React.ComponentProps<'header'>,
  'children' | 'title'
> & {
  title: React.ReactNode
  left: React.ReactNode
  right?: React.ReactNode
}
```

| Prop             | 类型         | 必填 | 说明                |
| ---------------- | ------------ | ---: | ------------------- |
| title            | ReactNode    |   是 | 页面标题，渲染为 h1 |
| left             | ReactNode    |   是 | 左侧主体信息插槽    |
| right            | ReactNode    |   否 | 右侧辅助信息插槽    |
| className        | string       |   否 | 扩展根 header 样式  |
| 其他 header 属性 | 对应原生属性 |   否 | 透传到根 header     |

right 为 null、undefined、false 或空字符串时不生成 Right 容器。

### 5.3 DOM 结构与 data-slot

```html
<header data-slot="settings-page-header">
  <h1 data-slot="settings-page-header-title">页面标题</h1>
  <div data-slot="settings-page-header-layout">
    <div data-slot="settings-page-header-left-slot">左侧主体信息</div>
    <div data-slot="settings-page-header-right-slot">右侧辅助信息</div>
  </div>
</header>
```

约束：

- 根节点使用原生 header，标题使用 h1，不使用 div 模拟标题。
- Left 和 Right 使用普通 div 布局容器；Right 不是 HTML `aside` 地标。
- DOM 顺序固定为 Title → Left → Right。
- 不把整个 Header 包装成链接或按钮。
- 不自动添加 role、aria-live 或 status 语义。
- Right 省略时不生成空容器。
- 三个主要结构使用稳定的 data-slot。

### 5.4 布局与响应式

SettingsPageHeader 根节点建立命名 Container Query：

- 根 header：`@container/settings-page-header`。
- 布局容器默认纵向排列；达到 `@3xl/settings-page-header`（48rem）后切换为左右排列。
- 桌面端使用 `items-center` 和 `justify-between`。
- Left 使用 `min-w-0 flex-1`，优先获得剩余空间。
- Right 使用 `min-w-0 max-w-full flex-wrap`，按内容自然占宽，允许收缩和换行。
- Right 不使用 `shrink-0`，不设置固定宽度或强制比例。
- 窄容器下 Left 在前并占满整行，Right 在其下方自然换行。
- 不通过 window.innerWidth、ResizeObserver 或 React state 判断尺寸。

48rem 是首版阈值；真实页面接入后根据实际内容密度再评估，不要把它当成永久设计常量。

### 5.5 页面标题与 landmark

- 使用 SettingsPageHeader 时，其 h1 是该页面唯一主标题；页面其他分组从 h2 开始。
- 页面应将 SettingsPageHeader 放在应用提供的主内容区域中；main landmark 由应用级布局负责，不由组件创建。
- 若应用 Shell 提供 main，全局导航 header 应保持在 main 外。
- SettingsPageHeader 内部的 header 位于主内容区域内时，不承担应用级 banner landmark。
- 不给 SettingsPageHeader 手动添加 role="banner"，也不在组件内部创建 main。

### 5.6 使用示例

```tsx
import { Cloud, ShieldCheck } from 'lucide-react'
import { SettingsPageHeader } from '#/components/ui/settings'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'

export function ProfileSettingsHeader() {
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
              <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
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

示例只展示插槽组合方式。Avatar、图标、状态样式和快捷操作都由页面自行决定；组件不导入图标，也不自动创建状态组件。

### 5.7 约束

- 不增加卡片背景、明显边框、阴影、固定高度或固定宽度。
- 不自动识别头像、设备、账户状态或业务数据。
- 不自动为状态指定颜色，也不自动生成 Badge、Button 或 Link。
- 不接管插槽内控件的键盘行为和焦点管理。
- 不对静态容器添加 tabindex。
- 不改变插槽内控件原有的可访问名称。
- className 通过 cn() 合并到根 header；其他原生 header 属性正常透传。
- SettingsPageHeader 只负责页面顶部概览，不替代 SettingsGroup、SettingsCard 或 SettingsRow。

### 5.8 SettingsPageHeader 二层内容组件

SettingsPageHeader 保留页面标题、左右插槽以及整体 Container Query 布局。对于需要统一内容排版的页面，可以在现有插槽中组合以下三个组件；旧页面继续直接传入任意 ReactNode，不要求强制迁移。

#### 5.8.1 SettingsPageHeaderLeft

负责左侧媒体与主体文字的默认布局，不绑定头像、设备、项目或组织等业务类型。

```tsx
type SettingsPageHeaderLeftProps = Omit<
  React.ComponentProps<'div'>,
  'children'
> & {
  media?: React.ReactNode
  heading: React.ReactNode
  description?: React.ReactNode
  meta?: React.ReactNode
  mediaClassName?: string
  contentClassName?: string
  headingClassName?: string
  descriptionClassName?: string
  metaClassName?: string
}
```

| Prop                 | 类型      | 必填 | 说明                       |
| -------------------- | --------- | ---: | -------------------------- |
| media                | ReactNode |   否 | 头像、图片、图标或其他媒体 |
| heading              | ReactNode |   是 | 主体名称或主要文本         |
| description          | ReactNode |   否 | 邮箱、型号或主要描述       |
| meta                 | ReactNode |   否 | 身份、类别或额外补充信息   |
| className            | string    |   否 | 自定义整个 Left 根容器     |
| mediaClassName       | string    |   否 | 自定义媒体包装层           |
| contentClassName     | string    |   否 | 自定义文字内容容器         |
| headingClassName     | string    |   否 | 自定义主体名称样式         |
| descriptionClassName | string    |   否 | 自定义描述样式             |
| metaClassName        | string    |   否 | 自定义补充信息样式         |
| 其他 div 属性        | 原生属性  |   否 | 透传到根节点               |

默认布局为 flex、min-w-0、flex-wrap、items-center；窄屏媒体和文字间距为 gap-4，sm 及以上为 gap-5。媒体包装层使用 shrink-0；头像或图标自身尺寸仍由调用方指定。文字容器使用 min-w-0 space-y-1。heading 默认 text-xl、font-semibold、tracking-tight 并启用 truncate；description 默认 text-sm、text-muted-foreground 并启用 truncate；meta 默认 text-xs、text-muted-foreground，不启用 truncate。名称大小写不由组件修改。需要多行显示时，headingClassName 或 descriptionClassName 应传入 overflow-visible、text-clip、whitespace-normal，以覆盖 truncate 的溢出、文本省略和不换行规则。

主要槽位使用稳定的 data-slot：settings-page-header-left（根节点）、settings-page-header-left-media、settings-page-header-left-content、settings-page-header-left-heading、settings-page-header-left-description、settings-page-header-left-meta。可选媒体、描述和 meta 缺省时不输出空包装层。

#### 5.8.2 SettingsPageHeaderRight

负责右侧辅助内容的容器布局，不限制子项数量，也不强制所有 children 都必须是 RightItem。

```tsx
type SettingsPageHeaderRightProps = React.ComponentProps<'div'> & {
  children: React.ReactNode
}
```

默认使用 flex、w-full、min-w-0、flex-wrap、items-center、gap-x-4 和 gap-y-3；在外层 SettingsPageHeader 的 48rem 命名容器断点后切换为 w-auto，并将横向间距调整为 gap-x-20。它允许放入一个或多个 RightItem，也允许混合普通 ReactNode、链接、按钮或自定义布局。自定义 className 与原生 div 属性透传到容器根节点。

根节点 data-slot 为 settings-page-header-right。若没有辅助内容，调用方应省略整个 Right 容器，而不是传入空容器。

#### 5.8.3 SettingsPageHeaderRightItem

负责右侧单条辅助信息的图标与两级文字布局，不推断业务状态、不自动添加 Badge 或交互语义。

```tsx
type SettingsPageHeaderRightItemProps = Omit<
  React.ComponentProps<'div'>,
  'children'
> & {
  icon?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  iconClassName?: string
  contentClassName?: string
  titleClassName?: string
  descriptionClassName?: string
}
```

| Prop                 | 类型      | 必填 | 说明                     |
| -------------------- | --------- | ---: | ------------------------ |
| icon                 | ReactNode |   否 | 图标或其他短媒体内容     |
| title                | ReactNode |   是 | 信息项名称               |
| description          | ReactNode |   否 | 状态、补充说明或关联信息 |
| className            | string    |   否 | 自定义单项根容器         |
| iconClassName        | string    |   否 | 自定义图标包装层         |
| contentClassName     | string    |   否 | 自定义文字容器           |
| titleClassName       | string    |   否 | 自定义标题样式           |
| descriptionClassName | string    |   否 | 自定义描述样式           |
| 其他 div 属性        | 原生属性  |   否 | 透传到根节点             |

默认根布局为 flex、min-w-0、items-center、gap-2；宽容器下 gap-3。图标包装层默认 shrink-0、text-muted-foreground，直接子 SVG 在窄容器使用 16px、宽容器使用 20px，分别由 [&>svg]:size-4 和 @3xl/settings-page-header:[&>svg]:size-5 负责。调用方可以通过 iconClassName 覆盖 SVG 选择器；非 SVG 内容的自身尺寸由调用方控制。

文字容器默认 min-w-0、space-y-0.5，宽容器下 space-y-1。标题默认 text-sm、font-medium、truncate，宽容器下 text-base；描述默认 text-xs、text-muted-foreground、truncate，宽容器下 text-sm。需要多行显示时，titleClassName 或 descriptionClassName 应传入 overflow-visible、text-clip、whitespace-normal，以覆盖 truncate 的溢出、文本省略和不换行规则。

根节点及图标、文字子区域分别使用 settings-page-header-right-item、settings-page-header-right-item-icon、settings-page-header-right-item-content、settings-page-header-right-item-title、settings-page-header-right-item-description。icon 或 description 缺省时不生成空包装节点。

#### 5.8.4 组合示例

```tsx
import { MonitorSmartphone, ShieldCheck } from 'lucide-react'
import { Avatar } from '#/components/ui/avatar'
import {
  SettingsPageHeader,
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
} from '#/components/ui/settings'

;<SettingsPageHeader
  title="个人资料"
  left={
    <SettingsPageHeaderLeft
      media={<Avatar className="size-[88px]" />}
      heading="ECHO USER"
      headingClassName="uppercase"
      description="echo.user@example.com"
      meta="管理员账户"
    />
  }
  right={
    <SettingsPageHeaderRight>
      <SettingsPageHeaderRightItem
        icon={<ShieldCheck aria-hidden="true" />}
        title="账号安全"
        description="保护状态良好"
      />
      <SettingsPageHeaderRightItem
        icon={<MonitorSmartphone aria-hidden="true" />}
        title="当前设备"
        description="在线 · Windows"
      />
    </SettingsPageHeaderRight>
  }
/>
```

media、heading、description、meta、icon、title 均使用 ReactNode。业务文案、状态颜色、链接和操作仍由页面提供；组件只负责布局。Left 与 Right 可以独立使用，不依赖 SettingsPageHeader 的 Context 或内部状态，但命名容器样式需要放在对应 Header 容器内才会按 48rem 断点生效。

## 6. SettingsCard API

### 6.1 用途

SettingsCard 是设置内容的视觉容器，负责卡片边框、背景、圆角、标题区域与内容区域。

它提供两种使用模式：

1. 普通卡片：标题始终显示，内容始终展开。
2. 可折叠卡片：通过标题触发器控制内容展开和收起。

默认使用普通卡片，避免所有设置区域都被强制做成折叠面板。

### 6.2 根组件 Props

SettingsCard 只复用现有 Card 作为根节点，不复用其 CardHeader / CardContent 子组件。

类型基线（实现文件先导入 Card）：

```tsx
import { Card } from '#/components/ui/card'
```

根节点使用 Card 的既有语义和背景基础样式；SettingsCard 通过 className 覆盖 gap、padding，并显式使用 rounded-md、极轻 shadow-xs 和 border-border 边框。

```tsx
type SettingsCardBaseProps = Omit<
  React.ComponentProps<typeof Card>,
  'children'
> & {
  children: React.ReactNode
}

type StaticSettingsCardProps = SettingsCardBaseProps & {
  collapsible?: false
  open?: never
  defaultOpen?: never
  onOpenChange?: never
  disabled?: never
}

type CollapsibleSettingsCardProps = SettingsCardBaseProps & {
  collapsible: true
} & (
    | {
        open: boolean
        defaultOpen?: never
        onOpenChange?: (open: boolean) => void
        disabled?: boolean
      }
    | {
        open?: never
        defaultOpen?: boolean
        onOpenChange?: (open: boolean) => void
        disabled?: boolean
      }
  )

type SettingsCardProps = StaticSettingsCardProps | CollapsibleSettingsCardProps
```

| Prop           | 类型                    | 必填 | 默认值 | 说明                               |
| -------------- | ----------------------- | ---- | ------ | ---------------------------------- |
| collapsible    | boolean                 | 否   | false  | 是否启用折叠交互                   |
| open           | boolean                 | 否   | —      | 可折叠卡片的受控展开状态           |
| defaultOpen    | boolean                 | 否   | false  | 非受控模式的初始展开状态           |
| onOpenChange   | (open: boolean) => void | 否   | —      | 展开状态变化回调                   |
| disabled       | boolean                 | 否   | false  | 禁止切换展开状态；仅可折叠模式有效 |
| children       | ReactNode               | 是   | —      | 卡片头部和内容                     |
| className      | string                  | 否   | —      | 扩展根节点样式                     |
| 其他 Card 属性 | 对应 Card 根节点属性    | 否   | —      | 透传到现有 Card 根节点             |

约束：

- collapsible 为 false 或省略时，卡片始终展开。
- collapsible 为 true 时，允许使用受控或非受控模式。
- 受控判定固定为 open !== undefined；非受控模式使用 defaultOpen。
- TypeScript 类型禁止同时传入 open 和 defaultOpen，避免状态来源歧义。
- 运行时若调用方绕过类型同时传入二者，open 优先；开发环境应发出 warning。
- 同一实例不得在生命周期中从受控模式切换为非受控模式，或反向切换。
- disabled 只禁用折叠触发，不应禁用卡片内部的表单控件。
- 可折叠模式必须包含一个 SettingsCardHeading（包裹 Trigger）和一个 SettingsCardContent。
- 普通模式不得使用 SettingsCardTrigger。
- 展开状态只属于当前卡片，不写入全局 Store 或 Query。
- SettingsCard 使用现有 Card 作为实际 DOM 根节点；可折叠模式下 Radix Collapsible.Root 必须使用 asChild，将其状态属性和行为合并到 Card，不得额外插入包裹根节点。
- Card 的默认 gap、padding 由 SettingsCard 的 className 覆盖；圆角使用 rounded-md，阴影使用极轻 shadow-xs，边框使用 border-border。
- Header 与 Content 使用 Settings 自己的 div 组合，不复用 CardHeader / CardContent，因为它们包含通用 Card 的内边距和间距。
- SettingsCardContent 根节点应设置 data-slot="settings-card-content"；SettingsRow 根节点必须设置 data-slot="settings-row"，供直接相邻行分隔线选择器使用。

### 6.3 SettingsCardHeader

用途：卡片顶部区域，组织图标、标题说明和可选操作。

类型基线：

```tsx
type SettingsCardHeaderProps = React.ComponentProps<'div'> & {
  children: React.ReactNode
}
```

布局约定：

- 使用 flex flex-wrap items-center gap-4，允许窄屏时 Action 自然换行。
- Header Media 使用 shrink-0；Heading 使用 min-w-0 flex-1；Action 使用 shrink-0。
- Heading 应使用 flex min-w-0 flex-1 flex-col gap-1；普通卡片中的 Title 与 Description 必须纵向排列。折叠模式下 Trigger 是 Heading 的唯一子元素，由 Trigger 自己负责内部横向布局。
- 内边距与 SettingsRow 的左右边界对齐。
- Header 是卡片最后一个子元素时移除底部边框，避免没有 Content 的卡片留下多余分隔线。
- 普通卡片中直接放置 Media、Heading 和可选 Action。
- 可折叠卡片中使用 Heading 包裹 Trigger，Action 与 Heading 同级。
- Action 不得放进 Trigger，避免按钮嵌套按钮。
- Action 可为纯文本摘要、状态、说明或按钮，不自动强制交互样式。

### 6.4 SettingsCardMedia

用途：卡片标题旁的图标或装饰性媒体区域。

类型基线：

```tsx
type SettingsCardMediaProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

约定：

- 组件只提供布局容器，不自动给 wrapper 或 children 添加 aria-hidden。
- 装饰性图标由调用方在图标元素本身设置 aria-hidden="true"；有信息意义的媒体内容不得隐藏。
- wrapper 默认使用 size-8 的图标区域，并通过 [&_svg]:size-6 [&_svg]:text-muted-foreground 将内部 SVG 统一为 24px；不能只给 span wrapper 设置尺寸，因为它不会改变 SVG 自身的 width / height。调用方可通过图标元素自身的 className 覆盖默认尺寸。
- 不承担交互；需要点击时由 SettingsCardTrigger 或 SettingsCardAction 承担。

### 6.5 SettingsCardHeading

用途：卡片标题和描述的语义标题容器，默认渲染 h3。

类型基线：

```tsx
type SettingsCardHeadingProps = Omit<
  React.HTMLAttributes<HTMLHeadingElement>,
  'children'
> & {
  level?: 2 | 3 | 4 | 5 | 6
  children: React.ReactNode
}
```

| Prop              | 类型              | 必填 | 默认值 | 说明                                               |
| ----------------- | ----------------- | ---- | ------ | -------------------------------------------------- |
| level             | 2 / 3 / 4 / 5 / 6 | 否   | 3      | 动态选择 h2-h6，匹配页面标题层级                   |
| children          | ReactNode         | 是   | —      | 普通模式放 Title / Description；折叠模式放 Trigger |
| className         | string            | 否   | —      | 扩展 heading 样式                                  |
| 其他 heading 属性 | 对应 HTML 属性    | 否   | —      | 透传到动态标题元素                                 |

约定：

- 默认 level 为 3；支持 2、3、4、5、6，由组件动态渲染对应 h2-h6。
- 普通卡片中包含 SettingsCardTitle 和可选 SettingsCardDescription；Media 是 Heading 的兄弟节点。
- 可折叠卡片中必须以 Heading 包裹一个 SettingsCardTrigger，由 heading 元素包裹 button，保持有效 HTML 结构。
- 可伸缩并允许内容自然换行，设置 min-w-0。
- 不设置固定宽度。
- 不在内部放置除 SettingsCardTrigger 以外的交互元素。

### 6.6 SettingsCardTitle

用途：卡片标题文字。组件本身使用行内元素，标题语义由外层 SettingsCardHeading（动态渲染 h2-h6）提供。

类型基线：

```tsx
type SettingsCardTitleProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

约定：

- 只负责标题文字的视觉样式。
- 不自行添加 role="heading" 或 aria-level；标题层级由 SettingsCardHeading 决定。
- 在可折叠模式中，必须放在 SettingsCardTrigger 内，成为触发按钮可访问名称的一部分。

### 6.7 SettingsCardDescription

用途：标题下方的辅助说明。组件使用行内 span，以兼容可折叠卡片的 button Trigger。

类型基线：

```tsx
type SettingsCardDescriptionProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

使用 muted-foreground 等现有辅助文字 Token，不使用业务专属颜色。不得在该组件内部渲染 p 等块级元素。

### 6.8 SettingsCardTrigger

用途：可折叠卡片的交互触发区域。

类型基线：

```tsx
type SettingsCardTriggerProps = Omit<
  React.ComponentProps<'button'>,
  'type' | 'children'
> & {
  showChevron?: boolean
  children: React.ReactNode
}
```

| Prop             | 类型           | 默认值 | 说明                             |
| ---------------- | -------------- | ------ | -------------------------------- |
| showChevron      | boolean        | true   | 是否显示折叠方向图标             |
| children         | ReactNode      | 是     | 通常包含 Media 和 TriggerContent |
| className        | string         | —      | 扩展触发区域样式                 |
| 其他 button 属性 | 对应 HTML 属性 | —      | 透传；type 固定为 button         |

约束：

- 必须使用 type="button"，不得意外提交外层表单。
- 必须提供可见焦点样式。
- Trigger 根节点必须包含 group class，以便 chevron 根据 Radix 注入的 data-state 旋转。
- 必须支持键盘 Enter 和 Space。
- 必须暴露 aria-expanded 和 aria-controls；优先由 Radix Collapsible primitive 管理。
- children 通常由 SettingsCardMedia（可选）和 SettingsCardTriggerContent 组成。
- TriggerContent 是统一的文本布局容器，使用 span，负责标题和描述的纵向排布、min-w-0 和 flex-grow。
- 不得把 SettingsCardAction 放入 Trigger。
- 不得把 Input、Select、Switch、Button 等独立交互控件放进 Trigger。
- chevron 位于 Trigger 最末端，使用 size-5 shrink-0 text-muted-foreground，设置 aria-hidden="true" 和 data-slot="settings-card-trigger-chevron"，供测试和样式定位。
- chevron 使用 group-data-[state=open]:rotate-90 随展开状态旋转。
- chevron 的 transform transition 必须使用 motion-reduce:transition-none。
- showChevron 只控制图标呈现，不改变折叠状态或行为。

### 6.9 SettingsCardTriggerContent

用途：SettingsCardTrigger 内部统一的标题/描述布局容器，避免每个调用页面自行编写一套 span 和间距。

类型基线：

```tsx
type SettingsCardTriggerContentProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

约定：

- 只能用于 SettingsCardTrigger 内部。
- 使用 flex min-w-0 flex-1 flex-col gap-1。
- 通常包含 SettingsCardTitle 和 SettingsCardDescription。
- 不负责渲染 chevron；chevron 由 SettingsCardTrigger 在 children 之后作为最后一个装饰节点渲染。
- 不放置按钮、输入框或其他交互控件。

### 6.10 SettingsCardAction

用途：卡片标题区域的尾部区域，可放纯文本摘要、状态、说明或按钮；不要求必须是交互控件。

类型基线：

```tsx
type SettingsCardActionProps = React.ComponentProps<'div'> & {
  children: React.ReactNode
}
```

Action 内可以放置任意 ReactNode。该区域不得自动添加按钮样式或业务行为。

### 6.11 SettingsCardContent

用途：承载设置行或其他卡片主体内容。

类型基线：

```tsx
type SettingsCardContentProps = React.ComponentProps<'div'> & {
  children: React.ReactNode
}
```

约定：

- Header 与 Content 使用 Settings 自己的 div 子组件，不复用 CardHeader / CardContent。
- 内容区域与 Header 之间使用细边框分隔。
- Content 默认零额外内边距；SettingsRow 自己控制水平和垂直间距。
- 仅对直接相邻的 SettingsRow 子元素绘制分隔线，选择器限定为 [data-slot="settings-row"] + [data-slot="settings-row"]；分隔线全宽贴合卡片内容边缘。
- 普通卡片始终展示内容。
- 可折叠卡片使用 Radix Collapsible 默认卸载策略：关闭时 Content 从 DOM 中移除；第一版不使用 forceMount。
- 第一版折叠内容不做高度或透明度动画，Radix 默认卸载策略保持简单、可预测；仅 Trigger 末尾 chevron 保留轻微旋转过渡。
- 内容卸载意味着其中的局部 React state 会被销毁。需要跨折叠状态保留的值必须提升到页面/Feature 层。
- 使用 react-hook-form 时，useForm 必须放在页面/Feature 组件层，不得放在会随折叠内容卸载的子树内；需要保留字段值时维持 shouldUnregister: false（项目默认行为），不得为此设置为 true。
- 卡片收起后，焦点必须位于对应 SettingsCardTrigger；当收起前焦点位于 Content 内部时，组件应在关闭流程完成后将焦点恢复到 Trigger。
- 焦点恢复通过 SettingsCardTrigger 注册的实际按钮 ref 完成，不依赖 data-slot 选择器。当前延时检查以“第一版没有 Content 退出动画”为前提；若增加动画，必须重新设计焦点恢复时机。

## 7. SettingsRow API

### 7.1 用途

SettingsRow 表示一个独立设置项。普通模式负责把设置图标、标题说明与右侧控件排成统一结构；可折叠模式将整条父级设置行作为原生按钮，点击后显示或隐藏该行的子项。

普通模式的右侧操作区域不绑定具体控件，调用方可以放入一个或多个任意 ReactNode。可折叠模式不显示独立 Actions 区域，避免在原生 button 内嵌套其他交互控件。

### 7.2 SettingsRow 根组件

类型基线：

```tsx
type SettingsRowBaseProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  children: React.ReactNode
}

type StaticSettingsRowProps = SettingsRowBaseProps & {
  collapsible?: false
  expandedContent?: never
  open?: never
  defaultOpen?: never
  onOpenChange?: never
  disabled?: never
}

type CollapsibleSettingsRowProps = SettingsRowBaseProps & {
  collapsible: true
  expandedContent: React.ReactNode
} & (
    | {
        open: boolean
        defaultOpen?: never
        onOpenChange?: (open: boolean) => void
        disabled?: boolean
      }
    | {
        open?: never
        defaultOpen?: boolean
        onOpenChange?: (open: boolean) => void
        disabled?: boolean
      }
  )

type SettingsRowProps = StaticSettingsRowProps | CollapsibleSettingsRowProps
```

Props：

| Prop            | 类型                    | 默认值 | 说明                                         |
| --------------- | ----------------------- | ------ | -------------------------------------------- |
| collapsible     | boolean                 | false  | 是否启用整行折叠模式                         |
| expandedContent | ReactNode               | —      | 展开后显示的子项；collapsible=true 时必填    |
| defaultOpen     | boolean                 | false  | 非受控模式的初始展开状态                     |
| open            | boolean                 | —      | 受控展开状态；与 defaultOpen 互斥            |
| onOpenChange    | (open: boolean) => void | —      | 展开状态变化回调                             |
| disabled        | boolean                 | false  | 禁止切换折叠状态，仅可折叠模式有效           |
| children        | ReactNode               | —      | 父行的图标、标题和描述；必填                 |
| className       | string                  | —      | 普通模式扩展根行；可折叠模式扩展整行 Trigger |
| 其他 div 属性   | 对应 HTML 属性          | —      | 透传到 SettingsRow 根容器                    |

约定：

- 普通模式使用 div 作为布局容器，不为单行设置虚构表单语义；根节点设置 data-slot="settings-row"，供 SettingsCardContent 的直接相邻行分隔线选择器使用。
- 普通模式在 sm 及以上使用 flex min-h-[76px] flex-wrap items-center gap-4 px-5 py-4；小于 sm（640px）时切换为三列 grid：媒体列、内容列、操作列。
- 移动端内容列使用 display: contents，把标题和描述拆成两行；标题在第一行，描述在第二行。右侧操作列与标题行同处第一行并垂直居中，媒体图标跨两行垂直居中。
- 移动端存在 SettingsRowMedia 时使用三列 grid；省略 Media 时切换为两列 grid（内容 + 操作），避免空列和多余间距。
- 可折叠模式仍以 data-slot="settings-row" 的 div 作为行容器；其内部由原生 button 作为完整父行触发器，expandedContent 放在独立的 Radix CollapsibleContent 中。
- 可折叠模式的 Trigger 自动提供末尾箭头、aria-expanded、aria-controls 和键盘交互；调用方不需要再手动放置箭头或添加 role="button"。
- 可折叠模式的 children 必须包含一个 SettingsRowTitle，并且只能包含非交互的图标与文本组合，通常是 SettingsRowMedia + SettingsRowContent；不得包含 SettingsRowActions、Button、Input、Select、Switch、Checkbox 或其他可聚焦/可交互控件。开发环境会检查实际 Trigger DOM 的后代节点，以拦截原生控件和由自定义组件渲染出的交互控件；该检查是开发期保护，不替代调用方遵守此 API 约束。组件会使用标题建立 Trigger 的 aria-labelledby；存在 SettingsRowDescription 时，会自动建立 aria-describedby。可折叠模式下 Title / Description 的 id 由组件内部管理，不要手动传入 id。
- 可折叠父行需要右侧摘要或独立操作时，应重新评估交互设计，不得把操作控件塞进 Trigger。
- expandedContent 可以是一个或多个普通 SettingsRow，也可以是其他布局内容；其中的控件不受父行 Trigger 的限制。
- 可折叠模式默认关闭；可通过 defaultOpen 默认展开，也支持受控 open / onOpenChange。
- 受控与非受控模式不可在同一实例生命周期内切换；TypeScript 类型禁止同时传入 open 和 defaultOpen。
- disabled 只禁用父行 Trigger，不禁用 expandedContent 内的子控件。
- 关闭时 Radix 默认卸载 expandedContent；不使用 forceMount，不添加展开/收起高度动画。
- 子内容卸载时，如果焦点原本位于子内容内部，关闭流程完成后将焦点恢复到父行 Trigger。
- 不管理输入值、校验、提交和异步状态。

### 7.3 SettingsRowMedia

类型基线：

```tsx
type SettingsRowMediaProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

用途：放置设置行左侧图标或媒体内容。

约定：

- 可省略。
- 组件只提供布局容器，不自动添加 aria-hidden。
- 装饰性图标由调用方在图标元素本身设置 aria-hidden="true"。
- wrapper 默认使用 size-8 的图标区域，并通过 [&_svg]:size-6 [&_svg]:text-muted-foreground 将内部 SVG 统一为 24px；不能只给 span wrapper 设置尺寸，因为它不会改变 SVG 自身的 width / height。调用方可通过图标元素自身的 className 覆盖默认尺寸。
- 不承担业务交互。

### 7.4 SettingsRowContent

类型基线：

```tsx
type SettingsRowContentProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

用途：设置标题和描述的内容容器。

约定：

- 使用 span 作为布局容器，默认使用 flex min-w-0 flex-1 flex-col gap-1，确保 SettingsRowTitle 与 SettingsRowDescription 纵向排列，并允许长文本自然换行。
- 使用 span 是为了让可折叠模式下的 SettingsRowContent 可以合法地放入原生 button；其 display:flex 布局保持普通模式的视觉效果。
- 不设置固定宽度。
- 不承载右侧操作控件。
- 内容仅放置行标题、描述、Label 等非交互文本；输入控件和其他交互内容应放入普通模式的 SettingsRowActions，或放入可折叠父行的 expandedContent。

### 7.5 SettingsRowTitle

类型基线：

```tsx
type SettingsRowTitleProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

用途：设置项的主要名称。默认使用 text-base、leading-6 和 text-foreground，与 Demo 中的 16px 行标题层级保持一致。

重要：SettingsRowTitle 只是视觉和内容层级组件，不自动替代 Label 或 FormLabel。

- 对 Switch / Checkbox 等非文本输入控件，给 SettingsRowTitle 设置 id，并由控件通过 aria-labelledby 引用该 id。
- 对 Input / Select / Textarea 等文本字段，使用项目现有 Label / FormLabel，并通过 htmlFor 关联控件 id；不要同时再添加重复的 aria-label。
- 描述文字应设置 id，并由控件通过 aria-describedby 关联。

### 7.6 SettingsRowDescription

类型基线：

```tsx
type SettingsRowDescriptionProps = React.ComponentProps<'span'> & {
  children: React.ReactNode
}
```

用途：设置项的补充说明，可省略。默认使用 text-sm、leading-5 和 muted-foreground，与 Demo 中的 14px 描述层级保持一致。

### 7.7 SettingsRowActions

类型基线：

```tsx
type SettingsRowActionsProps = React.ComponentProps<'div'> & {
  children: React.ReactNode
}
```

用途：设置行右侧控件区域。

约定：

- children 必填，接受一个或多个任意 ReactNode。
- 不注入 Input、Button 或其他业务控件。
- 桌面端根据内容自然占宽，不强制所有控件使用相同宽度。
- 移动端占满可用宽度；sm（Tailwind 默认 640px）及以上恢复为内容宽度。
- 建议使用 flex w-full items-center gap-3 sm:ml-auto sm:w-auto sm:shrink-0。
- 调用方通过子控件的 className 控制控件宽度，例如 w-full sm:w-44。
- SettingsRowActions 只能用于普通 SettingsRow，不能作为可折叠 SettingsRow 的 Trigger 子项；可折叠父行本身就是完整按钮，禁止嵌套按钮、输入框、Select、Switch 等交互控件。
- SettingsRow 的 children 在 collapsible 模式下会渲染到原生 button 内。除 SettingsRowMedia、SettingsRowContent、SettingsRowTitle、SettingsRowDescription 及其他非交互 phrasing 内容外，不得放入原生或自定义交互控件。所有 Input、Select、Switch、Checkbox、Slider、Button 和链接必须放在 expandedContent 中。
- 开发环境会检查 Trigger DOM 后代是否存在链接、按钮、表单控件、交互 ARIA role、可编辑元素或可聚焦元素；发现时抛出明确错误。生产环境不运行此开发期检查，HTML 结构约束仍由 API 使用方负责。

## 8. 组合示例

### 8.1 普通设置卡片

```tsx
import { useId } from 'react'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  SettingsCard,
  SettingsCardContent,
  SettingsCardDescription,
  SettingsCardHeader,
  SettingsCardHeading,
  SettingsCardMedia,
  SettingsCardTitle,
  SettingsGroup,
  SettingsRow,
  SettingsRowActions,
  SettingsRowContent,
  SettingsRowDescription,
} from '#/components/ui/settings'
import { UserRound } from 'lucide-react'

export function ProfileSettingsExample() {
  const usernameId = useId()
  const usernameDescriptionId = useId()

  return (
    <SettingsGroup title="个人资料" description="管理你的公开资料和账户信息。">
      <SettingsCard>
        <SettingsCardHeader>
          <SettingsCardMedia>
            <UserRound aria-hidden="true" />
          </SettingsCardMedia>
          <SettingsCardHeading>
            <SettingsCardTitle>基本信息</SettingsCardTitle>
            <SettingsCardDescription>
              修改个人资料的展示信息。
            </SettingsCardDescription>
          </SettingsCardHeading>
        </SettingsCardHeader>

        <SettingsCardContent>
          <SettingsRow>
            <SettingsRowContent>
              <Label htmlFor={usernameId}>用户名</Label>
              <SettingsRowDescription id={usernameDescriptionId}>
                用于登录的账户名称。
              </SettingsRowDescription>
            </SettingsRowContent>
            <SettingsRowActions>
              <Input
                id={usernameId}
                aria-describedby={usernameDescriptionId}
                value="admin"
                readOnly
                className="w-full sm:w-44"
              />
            </SettingsRowActions>
          </SettingsRow>
        </SettingsCardContent>
      </SettingsCard>
    </SettingsGroup>
  )
}
```

示例仅说明布局 API。真实表单必须按项目表单规范提供字段标签、校验与提交行为。

### 8.2 可折叠设置卡片

```tsx
import { Volume2 } from 'lucide-react'
import {
  SettingsCard,
  SettingsCardAction,
  SettingsCardContent,
  SettingsCardDescription,
  SettingsCardHeader,
  SettingsCardHeading,
  SettingsCardMedia,
  SettingsCardTitle,
  SettingsCardTrigger,
  SettingsCardTriggerContent,
  SettingsGroup,
} from '#/components/ui/settings'

export function SoundSettingsExample() {
  return (
    <SettingsGroup title="系统">
      <SettingsCard collapsible defaultOpen>
        <SettingsCardHeader>
          <SettingsCardHeading>
            <SettingsCardTrigger>
              <SettingsCardMedia>
                <Volume2 aria-hidden="true" />
              </SettingsCardMedia>
              <SettingsCardTriggerContent>
                <SettingsCardTitle>输出</SettingsCardTitle>
                <SettingsCardDescription>
                  选择播放声音的位置。
                </SettingsCardDescription>
              </SettingsCardTriggerContent>
            </SettingsCardTrigger>
          </SettingsCardHeading>

          <SettingsCardAction>
            <span>扬声器</span>
          </SettingsCardAction>
        </SettingsCardHeader>

        <SettingsCardContent>{/* SettingsRow children */}</SettingsCardContent>
      </SettingsCard>
    </SettingsGroup>
  )
}
```

折叠卡片的标题区域负责展开和收起；右侧摘要或操作由 SettingsCardAction 承载，不得嵌入触发按钮。

### 8.3 受控折叠

```tsx
const [open, setOpen] = useState(true)

<SettingsCard
  collapsible
  open={open}
  onOpenChange={setOpen}
>
  {/* Header / Trigger / Content */}
</SettingsCard>
```

受控模式下，组件只通知状态变化，由调用方更新 open。

### 8.4 设置行组合任意控件

以下 Switch 仅作为任意控件组合示意；实际导入路径以 Console 实施时存在的基础组件为准。

```tsx
import { useId, useState } from 'react'
import { Bell } from 'lucide-react'
import {
  SettingsRow,
  SettingsRowActions,
  SettingsRowContent,
  SettingsRowDescription,
  SettingsRowMedia,
  SettingsRowTitle,
} from '#/components/ui/settings'
// Switch 为示意控件，实施时使用项目实际提供的组件。

function MailNotificationRow() {
  const titleId = useId()
  const [enabled, setEnabled] = useState(true)
  const descriptionId = useId()

  return (
    <SettingsRow>
      <SettingsRowMedia>
        <Bell aria-hidden="true" />
      </SettingsRowMedia>

      <SettingsRowContent>
        <SettingsRowTitle id={titleId}>邮件通知</SettingsRowTitle>
        <SettingsRowDescription id={descriptionId}>
          接收账户相关的重要提醒。
        </SettingsRowDescription>
      </SettingsRowContent>

      <SettingsRowActions>
        <Switch
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          checked={enabled}
          onCheckedChange={setEnabled}
        />
      </SettingsRowActions>
    </SettingsRow>
  )
}
```

Switch 仅用于 API 组合示意。当前 Console 是否已有对应基础 Switch 组件需在实现时核实；Settings UI 不规定 Switch 的实现来源，也不把 Switch 纳入自身导出。该模式通过 aria-labelledby 复用可见标题，不再重复维护 aria-label。文本输入则采用前文的 Label htmlFor 模式。

### 8.5 可折叠设置行

可折叠父行是 SettingsRow 自身的一种可选模式，不新增独立 Disclosure 组件：

```tsx
<SettingsRow
  collapsible
  defaultOpen={false}
  expandedContent={
    <>
      <SettingsRow>
        <SettingsRowContent>
          <SettingsRowTitle>记住窗口位置</SettingsRowTitle>
        </SettingsRowContent>
        <SettingsRowActions>
          <input type="checkbox" defaultChecked aria-label="记住窗口位置" />
        </SettingsRowActions>
      </SettingsRow>
      <SettingsRow>
        <SettingsRowContent>
          <SettingsRowTitle>断开连接时最小化窗口</SettingsRowTitle>
        </SettingsRowContent>
        <SettingsRowActions>
          <input
            type="checkbox"
            defaultChecked
            aria-label="断开连接时最小化窗口"
          />
        </SettingsRowActions>
      </SettingsRow>
    </>
  }
>
  <SettingsRowMedia>
    <Monitor aria-hidden="true" />
  </SettingsRowMedia>
  <SettingsRowContent>
    <SettingsRowTitle>多显示器</SettingsRowTitle>
    <SettingsRowDescription>选择显示器的呈现模式</SettingsRowDescription>
  </SettingsRowContent>
</SettingsRow>
```

- 点击图标、标题、描述或父行的空白区域均可展开/收起；箭头由组件自动渲染。
- 可折叠模式下不得传入 SettingsRowActions；Trigger 内也不得放置其他交互控件。
- 子项通过 expandedContent 传入，关闭时从 DOM 卸载；需要保留的表单状态应提升到页面/Feature 层。
- open 与 defaultOpen 互斥；受控模式使用 open 和可选 onOpenChange，非受控模式使用 defaultOpen。
- disabled 只禁用父行的展开/收起，不影响 expandedContent 中的子控件。

## 9. 视觉与布局规范

### 9.1 设计 Token

必须复用 Console 当前 CSS Variables / Tailwind Theme Token：

| 用途     | Token / Utility       |
| -------- | --------------------- |
| 页面背景 | bg-background         |
| 卡片背景 | bg-card               |
| 卡片文字 | text-card-foreground  |
| 主文字   | text-foreground       |
| 辅助文字 | text-muted-foreground |
| 边框     | border-border         |
| 悬停背景 | hover:bg-accent       |
| 焦点环   | ring-ring             |
| 圆角     | 项目 radius Token     |

不得在 Settings 组件中另建一套颜色变量，不得硬编码浅色模式颜色，也不得覆盖全局 theme。

### 9.2 页面头部

- SettingsPageHeader 不使用卡片背景、明显边框、阴影、固定高度或固定宽度。
- 页面标题使用 text-2xl font-semibold；Left 和 Right 由调用方决定内容样式。
- 根 header 使用 `@container/settings-page-header` 建立命名容器；布局在 48rem 处切换左右排列。
- Left 优先获得空间；Right 自然占宽、允许收缩和换行。
- 页面头部与页面内容通过留白和字号层级衔接，不额外添加分割线。

### 9.2.1 Header 二层内容组件

- Left 负责媒体与主体文字的布局；媒体尺寸、主体内容和名称大小写由调用方提供。
- Left 的 heading 和 description 默认单行截断；meta 默认不截断。
- Right 负责多个子项的排列与自然换行；窄容器 gap-x-4 / gap-y-3，48rem 以上宽容器 gap-x-20。
- RightItem 默认图标中性显示；直接子 SVG 窄容器 16px、宽容器 20px。
- RightItem 的 title / description 默认单行截断，分别在宽容器调整为 text-base / text-sm。
- 各局部 className 通过 cn() 合并，业务页面可以按需覆盖默认排版。
- 不自动创建状态色、Badge、按钮或链接，不附加业务语义。

### 9.3 卡片

- 卡片使用 bg-card / text-card-foreground、细边框 border-border、rounded-md 和极轻 shadow-xs。
- 不使用厚重投影、渐变或高对比装饰边框。
- Header 与 Content 的边界清晰但不突出，内边距与设置行左右边界对齐。
- 多行内容使用 border-border 细分隔线。
- 卡片外观应能同时适应浅色和深色主题。

### 9.4 设置行

- SettingsRow 在 sm 及以上使用 flex min-h-[76px] flex-wrap items-center gap-4 px-5 py-4；小于 sm（640px）时使用三列 grid，统一设置行的最小高度、内边距和间距。
- SettingsRowContent 在桌面端使用 span + flex min-w-0 flex-1，避免长标题挤压或撑破容器；移动端使用 display: contents，让标题和描述分别成为 grid 的第一行和第二行。
- 普通 SettingsRow 的 SettingsRowActions 在桌面端使用 sm:ml-auto sm:w-auto sm:shrink-0；移动端使用 w-auto shrink-0，放在第三列第一行，并相对标题行垂直居中，不再换到第二行或相对整个内容块居中。
- 移动端 SettingsRowMedia 位于第一列并跨两行垂直居中；SettingsRowTitle 固定在内容列第一行，SettingsRowDescription 固定在内容列第二行。
- 有 Media 时内容列从第二列开始，操作列在第三列；无 Media 时内容列从第一列开始，操作列在第二列。组件通过检测 SettingsRowMedia 自动选择列数和列位置。
- 可折叠 SettingsRow 的父行由 button 承担整行布局；自动箭头位于末尾，expandedContent 在父行下方独立布局。
- 标题与描述纵向排列，避免文本与控件挤在一起。
- Media 使用 shrink-0；图标、文字、操作区域之间保持统一间距。
- 不为右侧控件设置全局固定宽度；具体宽度由调用方决定。

### 9.5 字体层级

必须用字号、字重和颜色共同建立层级，不允许卡片标题、行标题和辅助说明都使用同一字号。

| 层级       | 组件                      | 样式                                    |
| ---------- | ------------------------- | --------------------------------------- |
| 页面标题   | SettingsPageHeader 的 h1  | text-2xl font-semibold                  |
| 分组标题   | SettingsGroup 的 h2       | text-lg font-semibold                   |
| 分组描述   | SettingsGroup description | text-sm text-muted-foreground           |
| 卡片标题   | SettingsCardTitle         | text-base font-normal                   |
| 卡片描述   | SettingsCardDescription   | text-xs text-muted-foreground           |
| 设置行标题 | SettingsRowTitle          | text-base leading-6                     |
| 设置行描述 | SettingsRowDescription    | text-xs leading-4 text-muted-foreground |

- 使用 SettingsPageHeader 时，其 h1 承担页面主标题；不使用该组件的页面仍由页面自身决定 h1。
- 设置行描述默认使用 text-xs（12px）和 leading-4，与卡片描述保持同一辅助层级。
- 可折叠卡片的 TriggerContent 使用与卡片标题/描述相同的层级。

### 9.6 动效

- 第一版不为 SettingsCardContent 添加展开/收起动画；Radix 默认卸载策略保持简单、可预测。
- SettingsCardTrigger 的 chevron 使用轻微 transform 过渡，并通过 motion-reduce:transition-none 尊重 prefers-reduced-motion。
- 可折叠 SettingsRow 的自动 chevron 随 Radix data-state 旋转，并通过 motion-reduce:transition-none 尊重 prefers-reduced-motion；expandedContent 不添加高度或透明度动画。
- 普通卡片不添加无意义的进入动画。
- 动效只反馈展开状态，不改变表单值或组件业务状态。

## 10. 可访问性规范

- SettingsPageHeader 使用 h1 承担页面主标题；同一页面不得再出现第二个 h1。
- SettingsPageHeader 应位于应用级布局提供的主内容区域内；main landmark 由应用 Shell 负责，不属于 SettingsPageHeader 的实现职责。
- SettingsPageHeader 内部的 header 不承担应用级 banner landmark，不手动添加 role="banner"，也不在组件内部创建 main。
- SettingsPageHeader 不为 Right 自动添加 status 或 aria-live 语义；状态语义由调用方按实际内容决定。
- SettingsGroup 必须提供可见标题；section 使用 aria-labelledby 指向内部 h2 的 useId()，因此可通过 region landmark 和标题被辅助技术定位。
- SettingsCardHeading 动态渲染 h2-h6，默认 level=3；独立卡片由调用方按页面层级传入 level。
- SettingsCardTitle 只负责视觉文本，不自身提供 heading 语义。
- SettingsCardTrigger 和可折叠 SettingsRow 的行级 Trigger 都必须是原生 button，type 固定为 button。
- 可折叠 SettingsCard / SettingsRow 都必须暴露 aria-expanded 和 aria-controls，由 Radix Collapsible primitive 管理。
- 可折叠 SettingsRow 的整条父行（图标、标题、描述和空白区域）均为按钮点击区域；不需要额外的小型展开按钮。
- 可折叠 SettingsRow Trigger 内只能包含非交互的 phrasing 内容；SettingsRowContent 使用 span，SettingsRowActions 不允许出现在该 Trigger 内，避免无效 HTML 和嵌套交互。
- Radix 默认卸载关闭的 Content，因此隐藏内容不保留在 DOM 中，不需要再通过 inert 模拟隐藏。
- Media 组件只提供布局 wrapper，不自动添加 aria-hidden；装饰性 SVG / 图标必须由调用方在图标元素本身设置 aria-hidden="true"。
- 交互元素必须有可访问名称和可见焦点状态。
- SettingsRowTitle 不自动等价于表单 Label；非文本输入使用 aria-labelledby，文本字段使用 Label / FormLabel 的 htmlFor。
- 不允许在 SettingsCardTrigger 中放入其他交互控件，避免交互嵌套。
- disabled 只影响折叠触发器，不得隐式禁用卡片内的表单字段。
- 卡片收起后，焦点必须位于对应 SettingsCardTrigger；当收起前焦点位于 Content 内部时，组件应在关闭流程中将焦点恢复到 Trigger。
- 可折叠 SettingsRow 收起后，焦点必须位于对应的父行 button；当收起前焦点位于 expandedContent 内部时，组件应在关闭流程中将焦点恢复到父行 Trigger。

## 11. 依赖与实现约束

- SettingsPageHeader 只使用 React、cn()、Tailwind CSS 4 Container Query 和现有 Theme Token；不导入 lucide-react，不自动创建 Avatar、Badge 或 Button。
- SettingsPageHeader 不新增依赖，不读取业务数据，不访问全局 Store。
- SettingsCard 仅复用现有 components/ui/card.tsx 导出的 Card 根节点，不复用 CardHeader、CardContent；SettingsCardHeader / SettingsCardContent 使用本组件族自己的布局组件。
- 其他控件继续复用现有 Input、Form、Label、Button、Avatar 等基础组件。
- 不覆盖现有 Shadcn 基础组件。
- 使用项目唯一别名 #/，禁止使用旧项目的 @/。
- 使用 cn() 合并 className，并遵循 Tailwind CSS 4。
- 基础组件不得导入 Feature、业务类型、业务 API、权限或应用级 Store。
- 不新增 SettingsField、SettingsForm、SettingsSaveButton 等重复封装。
- 折叠实现使用 Shadcn Collapsible 包装的 Radix Collapsible primitive，不自行重写焦点、键盘和 ARIA 行为；Radix Root 在 Card 根节点上使用 asChild，以保持 Card 为唯一实际根节点。
- SettingsCardTrigger 和可折叠 SettingsRow Trigger 均通过 ref 注册实际按钮节点；焦点恢复使用该 ref，不依赖生成组件的 data-slot 命名。
- SettingsRow 使用项目现有 Shadcn Collapsible 包装的 Radix primitive；可折叠模式的 Root 使用 asChild 保持 SettingsRow 根容器稳定，Trigger 使用 asChild 渲染原生 button。
- 可折叠 SettingsRow 的 Trigger 不得包含 SettingsRowActions 或其他交互控件；expandedContent 在 Trigger 之外单独渲染。
- Radix 依赖遵循项目现有的按 primitive 独立安装约定。组件只使用一个 Radix primitive 时，直接依赖对应的 @radix-ui/react-* 包；不得仅为一个 primitive 引入包含全套 primitives 的 radix-ui 聚合包。
- components/ui/collapsible.tsx 从 @radix-ui/react-collapsible 导入 Collapsible primitive。新增或重新生成 Shadcn 组件时，必须审查 CLI 生成的导入方式和依赖范围，使其符合本项目按需依赖约定；不得同时保留聚合包和同一 primitive 的独立包。
- 第一版不新增全局 CSS，也不实现 Content 展开/收起动画；chevron 只使用局部 utility class 做旋转过渡，并支持 motion-reduce。所有外观优先通过现有 Token 与组件局部 utility class 实现。

## 12. 测试规范

组件实现后，测试文件与源码共置，使用 *.test.tsx。

最低行为覆盖：

### SettingsPageHeader

- 根节点渲染为 header，标题渲染为 h1。
- title、left、right 插槽内容正确渲染，DOM 顺序为标题 → Left → Right。
- Left 和 Right 不互相嵌套。
- right 省略、为 false 或空字符串时不生成 Right 容器。
- 根、标题、布局、Left、Right 的 data-slot 正确。
- className 合并到根 header；id、data-_、aria-_ 透传。
- title 支持文本和 ReactNode；left / right 支持复杂 JSX。
- 不额外生成 button、link 或 status 语义，不改变插槽内控件的可访问名称。
- 组件测试只验证真实 DOM 标签、结构和属性，不断言 Container Query 的 CSS 布局结果。

### SettingsPageHeader 内容组件

- Left 根节点、媒体、文字内容、heading、description、meta 的 data-slot 正确。
- Left 的可选媒体、description 和 meta 缺省时不生成空包装层；布尔值和空字符串视为缺省，数字 0 必须正常显示。
- Left heading / description 默认包含 truncate，meta 默认不包含；局部 className 能覆盖默认样式。
- Right 支持一个、多个和混合 ReactNode children，能透传 div 属性和 className，不自动添加 status、button 或 link 语义。
- RightItem 的 icon / description 可选；缺省时不生成空包装节点。
- RightItem title / description 默认包含 truncate，局部 className 能覆盖默认样式。
- RightItem 图标包装层包含 text-muted-foreground、窄容器 16px SVG 和宽容器 20px SVG 选择器；iconClassName 能覆盖默认 SVG 尺寸。
- 三个内容组件可以组合进现有 SettingsPageHeader 插槽，页面仍只保留原有 h1 与外层布局。
- jsdom 不用于验证真实 Container Query、换行、像素尺寸或横向溢出；这些行为通过浏览器验收。

### 应用级主内容区

- 应用级布局负责提供 main landmark，并将当前页面内容放在 main 内。
- 应用级全局 header 保持在 main 外。
- SettingsPageHeader 不创建 main，也不修改应用 Shell 的布局；应用级 main 结构由应用布局自身的规范与测试负责。

### SettingsGroup

- 标题以 h2 语义呈现。
- section 通过 aria-labelledby 关联内部标题。
- 使用 screen.getByRole('region', { name: '个人资料' }) 可以按可访问名称定位分组。
- description 可选；存在时通过 aria-describedby 关联。
- children 正常渲染。
- HTML 属性与 className 能正确透传。

### SettingsCard

- SettingsCardHeading 默认渲染 h3；传入 level={2} 时渲染 h2，其他支持级别同样正确映射。
- 普通卡片默认展开且内容可见。
- 可折叠卡片支持 defaultOpen。
- 可折叠卡片支持受控 open / onOpenChange。
- 受控模式下外部更新 open=false 后内容卸载。
- 非受控模式下按 Trigger 后，关闭的 Content 从 DOM 中移除；使用 queryByRole / not.toBeInTheDocument 验证，不依赖 inert。
- 键盘 Enter / Space 可以切换。
- disabled 时触发器不可切换。
- 当受控状态使卡片收起且焦点仍在 Content 子元素时，关闭流程结束后焦点位于 Trigger。
- Header Action 不与 Trigger 形成嵌套交互。
- TriggerContent 的标题和描述共同形成按钮可访问名称。
- 单元测试验证 chevron 存在且 aria-hidden="true"，并验证 Trigger 的 data-state / aria-expanded 状态；不在 jsdom 中断言 Tailwind 的旋转角度或 transition class。
- chevron 的实际旋转与 prefers-reduced-motion 效果通过浏览器验收或人工检查确认。

### SettingsRow

- Media、Content、Actions 可独立省略或组合。
- 标题、描述和任意操作节点正确渲染。
- 标准 div 属性与 className 正常透传。
- 调用方为装饰图标设置 aria-hidden 时，图标对辅助技术隐藏；Media wrapper 不自动隐藏有意义内容。
- Switch / Checkbox 使用 aria-labelledby 关联 SettingsRowTitle。
- Input / Select 使用 Label / FormLabel 的 htmlFor 关联控件。
- 普通 SettingsRow 仍渲染 div，媒体、内容和 Actions 组合正常。
- SettingsRowContent 使用 span；桌面端保持 flex 布局，移动端通过 display: contents 参与父级 grid，标题与描述仍可见。
- 可折叠 SettingsRow 使用原生 button 作为整行 Trigger，自动提供箭头与 aria-expanded / aria-controls。
- 可折叠 SettingsRow 支持 defaultOpen 默认展开和默认收起。
- 可折叠 SettingsRow 支持受控 open / onOpenChange；外部关闭后 expandedContent 从 DOM 卸载。
- 可折叠 Trigger 的可访问名称来自 SettingsRowTitle，描述通过 aria-describedby 关联。
- 键盘 Enter / Space 可以展开和收起。
- disabled 时 Trigger 不可切换。
- expandedContent 可以组合普通 SettingsRow 和交互控件。
- 当受控状态关闭且焦点位于 expandedContent 子元素时，关闭流程完成后焦点恢复到父行 Trigger。
- SettingsRowActions 不允许出现在可折叠父行 Trigger 内；组件应拒绝该无效组合。
- 可折叠父行 Trigger 不允许包含原生或由自定义组件渲染的交互后代（包括 Input、Button、链接、Switch 等）；开发期 DOM 检查应拒绝这些组合。
- 不把内部实现细节作为测试目标。

### 全局验收

- 浅色与深色主题下样式 Token 生效。
- 在浏览器中验证窄屏下 Actions 固定在操作列并与标题行对齐、宽屏下恢复 flex 布局且不溢出；jsdom 不用于断言实际 CSS 排版。
- 图标装饰属性与控件可访问名称符合要求。
- 组件测试验证用户可观察行为，不只断言内部 class 字符串。

测试使用项目现有 Vitest、jsdom 和 Testing Library，不新增测试框架。

jsdom 对 inert 的焦点语义支持有限；第一版采用 Radix 默认卸载 Content 的策略，测试应验证关闭后内容从 DOM 移除，而不是只依靠 userEvent.tab() 或 inert 属性。

## 13. 不属于第一版的内容

第一版明确不包含：

- 个人资料页面、账户安全页面或系统设置业务实现。
- API、表单校验、数据请求、保存、重置和确认弹窗逻辑。
- 专用 SettingsField / SettingsInput / SettingsSwitch。
- SettingsPageHeaderStatus、SettingsPageHeaderAction 等状态/操作子组件。
- SettingsPageHeader 的 compact / default 等多套设计变体。
- 自动识别头像、设备、账户状态或业务数据。
- 自动保存、脏状态检测和固定悬浮保存按钮。
- SettingsTabs、SettingsSidebar、SettingsNavigation。
- 复杂的可排序设置项、拖拽、权限过滤和动态 Schema 渲染。
- 单独的 Storybook 或组件文档站点。

当真实业务至少出现明确的复用需求时，再评估是否增加新的组件能力。

## 14. v1.3 / v1.4 / v1.5 / v1.6 增量实施顺序

1. 保持现有 SettingsGroup、SettingsCard、SettingsRow 及折叠实现不变。
2. 新建 settings-page-header.tsx 和 settings-page-header.test.tsx，实现 title / left / right 插槽、h1、data-slot 和 Container Query 布局。
3. 更新 settings/index.ts，导出 SettingsPageHeader 和 SettingsPageHeaderProps。
4. 将 ConsoleShell 的内容容器改为 main landmark，并在路由集成测试中验证 Outlet 位于唯一 main 内、全局 header 在 main 外。
5. 更新本规范与 docs/standards/README.md，记录 v1.3 的 API、h1 / main landmark、48rem 容器阈值和测试要求。
6. 执行 pnpm check；如改动影响构建，再执行 pnpm build。
7. 首个真实 Settings 页面接入时，再完成真实浏览器视觉验收；本次不创建 Demo 路由。

v1.4 在 v1.3 基础上的增量实施：

1. 新增 settings-page-header-sides.tsx，集中实现 Left、Right 和 RightItem。
2. 新增共置的 settings-page-header-sides.test.tsx，覆盖三个组件的行为、可选槽位、样式覆盖和组合用法。
3. 在 settings/index.ts 显式导出三个组件及 Props 类型。
4. 将 Profile 页面迁移为新组件组合，保留头像、业务文案和现有视觉规则。
5. 更新本文档和 docs/standards/README.md，记录 v1.4 的 API、data-slot、默认视觉和测试要求。
6. 执行组件测试、pnpm check、pnpm build 和 git diff --check。

v1.5 对 v1.4 的内容组件命名调整：将左侧内容组件命名为 `SettingsPageHeaderLeft`，右侧容器命名为 `SettingsPageHeaderRight`，右侧单项命名为 `SettingsPageHeaderRightItem`；相应 Props 类型、`data-slot`、测试、示例与 Profile 页面同步调整。外层 `SettingsPageHeader` 的 `title` / `left` / `right` Props 保持兼容。

v1.6 将外层 SettingsPageHeader 的插槽 Props 统一命名为 `left` / `right`，对应外层包装节点使用 `settings-page-header-left-slot` / `settings-page-header-right-slot`，避免与左右内容组件的根 data-slot 重复。`right` 仍为可选插槽；布局、断点和视觉样式不变。

## 15. 实施验收清单

- [ ] SettingsPageHeaderLeft 负责左侧媒体、主体文字与补充信息布局。
- [ ] SettingsPageHeaderRight 负责右侧多项信息的排列、间距和自然换行。
- [ ] SettingsPageHeaderRightItem 负责右侧单项图标、标题和描述布局。
- [ ] 三个新组件通过 settings/index.ts 显式导出组件与 Props 类型。
- [ ] 可选 ReactNode 槽位缺省时不生成空包装节点，数字 0 保持有效。
- [ ] Left / RightItem 的文字默认截断行为可通过局部 className 覆盖。
- [ ] RightItem 统一提供 SVG 图标窄屏 16px、宽屏 20px 的尺寸与中性色。
- [ ] （后续页面接入，不属于本次 UI-only 交付）Profile 页面使用三个新组件完成迁移，现有信息和视觉规则保持一致。
- [ ] 新增内容组件测试，并覆盖混合 children、原生属性透传和 Header 插槽组合。
- [ ] 包含 SettingsPageHeader 页面级组件，以及 SettingsGroup、SettingsCard、SettingsRow 三个主体组件族。
- [ ] SettingsPageHeader 提供 title / left / right 三个插槽，title 和 left 必填，right 可选。
- [ ] SettingsPageHeader 使用 h1，页面其他分组从 h2 开始；使用该组件时页面只有一个 h1。
- [ ] （应用布局职责）SettingsPageHeader 位于应用 main 内容区内，全局 header 保持在 main 外。
- [ ] （应用布局职责）应用 Shell 渲染唯一 main landmark，Outlet 位于 main 内。
- [ ] SettingsPageHeader 使用 `@container/settings-page-header` 和 48rem 阈值，不依赖 viewport 断点或 JS 尺寸判断。
- [ ] right 省略、为 false 或空字符串时不生成空 Right 容器。
- [ ] 组件 API 由 Compound Components 组合，不依赖固定控件类型。
- [ ] 普通卡片和可折叠卡片均可使用。
- [ ] 可折叠卡片支持受控与非受控状态。
- [ ] Header Action 与 Trigger 是兄弟区域，不存在嵌套交互。
- [ ] 设置行允许无图标、无描述或无操作区域。
- [ ] SettingsRow 原生支持可选的整行折叠模式，不新增独立 Disclosure 组合组件。
- [ ] 可折叠 SettingsRow 使用原生 button，自动提供箭头、ARIA、键盘交互与焦点恢复。
- [ ] 可折叠父行通过 expandedContent 承载子项；Trigger 内不包含 SettingsRowActions 或其他交互控件。
- [ ] 开发环境检测可折叠 Trigger 内由原生节点或自定义控件渲染的交互后代；所有交互控件均放在 expandedContent。
- [ ] 移动端操作区域固定在操作列并与标题行垂直居中，控件不溢出。
- [ ] 浅色 / 深色主题复用现有 Token。
- [ ] 不引入业务依赖或重复的表单组件。
- [ ] 组件行为、键盘交互和可访问性测试通过。
- [ ] pnpm check 通过。
- [ ] 未修改现有 Card、Input、Form、Label 等基础组件的既有行为。
