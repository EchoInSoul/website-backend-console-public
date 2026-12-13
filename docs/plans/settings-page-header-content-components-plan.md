# SettingsPageHeader 左右内容组件二次抽象实施计划

**计划版本：** v1.3

**组件规范基线：** Settings UI v1.6

> **当前交付边界：** 本计划只交付可复用 SettingsPageHeader 基础组件及其内容组件、测试、导出和规范。文中的 Profile 页面与业务字段仅保留为历史视觉/组合示例；当前不迁移 Profile 路由、不连接用户数据、不创建业务页面 Demo。首个真实页面接入与浏览器视觉验收属于后续工作。

**目标组件族：** SettingsPageHeader

**目标分支：** development

**实施状态：** 基础 UI 组件已实施；最终公开命名为 Left / Right / RightItem，外层插槽统一为 left / right；组件测试、pnpm check、pnpm build、git diff --check 已通过；Profile 页面未接入，真实浏览器视觉验收待首个真实页面使用时完成

**历史视觉参考：** `src/routes/_authenticated/account/profile.tsx`（仅用于说明初始视觉基线；当前 Profile 路由已恢复占位状态，不是本组件的实际消费者）

---

## 1. 背景与目标

当前项目已经实现 `SettingsPageHeader`，用于组织设置页面顶部的三个区域：

- `title`：页面标题。
- `left`：左侧主体信息插槽。
- `right`：右侧辅助信息插槽。

外层 Header 已经解决页面标题、左右分区、Container Query 响应式、对齐和整体间距问题。

目前个人资料页面仍然需要在页面文件中手动编写左右内容的 JSX 和样式：

- 左侧手动组合头像、名称、邮箱、账户身份，以及它们之间的间距和文字样式。
- 右侧手动组合图标、信息标题、描述、各项之间的间距和排列方式。

这会让其他页面重复编写相似结构。此次计划要完成的是 **Header 的第二层抽象**：保留外层 Header，将左侧主体信息和右侧辅助信息各自抽象为可复用的通用内容组件。

### 1.1 核心目标

1. 新增左侧主体信息组件 `SettingsPageHeaderLeft`。
2. 新增右侧辅助信息容器 `SettingsPageHeaderRight`。
3. 新增右侧单条信息组件 `SettingsPageHeaderRightItem`。
4. 把当前个人资料页的左右内容迁移到新组件中。
5. 将重复的默认布局与排版样式集中到组件内部，方便未来统一调整。
6. 保留 ReactNode 自定义能力和 `className` 扩展能力。
7. 确保迁移前后个人资料页的视觉效果基本一致。

### 1.2 本次不做什么

- 将 `SettingsPageHeader` 插槽 API 统一为 `left` / `right`；保持原视觉样式与布局行为。
- 不修改现有 `title / left / right` 公共 Props。
- 不改变 Header 已有的左右布局、容器断点和整体间距。
- 不把个人资料、账户安全、设备状态等业务逻辑写入基础 UI 组件。
- 不新增 Badge、Status、Avatar、Icon 等更细碎的包装组件。
- 不新增路由、Demo 页面或临时预览页。
- 不增加第三方依赖。
- 不调整 SettingsCard、SettingsGroup、SettingsRow 的实现。

---

## 2. 目标组件结构

最终形成以下组件关系：

```text
SettingsPageHeader
│
├── title
│
├── left
│   └── SettingsPageHeaderLeft
│       ├── media
│       └── content
│           ├── heading
│           ├── description
│           └── meta
│
└── right
    └── SettingsPageHeaderRight
        ├── SettingsPageHeaderRightItem
        │   ├── icon
        │   └── content
        │       ├── title
        │       └── description
        ├── SettingsPageHeaderRightItem
        └── ...
```

职责边界：

| 组件                        | 负责内容                           | 不负责内容                       |
| --------------------------- | ---------------------------------- | -------------------------------- |
| SettingsPageHeader          | 页面标题、左右插槽、整体响应式布局 | 左右插槽内部的具体排版           |
| SettingsPageHeaderLeft      | 左侧媒体和主体文字的默认布局       | 用户资料请求、角色判断、头像数据 |
| SettingsPageHeaderRight     | 右侧多个信息项的排列、间距和换行   | 状态判断、状态颜色策略、业务请求 |
| SettingsPageHeaderRightItem | 单条辅助信息的图标、标题和描述布局 | 自动判断状态、自动创建业务操作   |

三个新组件不依赖外层 Header 的 Context 或内部状态。它们只是可组合的布局组件，可以在其他合适的页面区域独立使用。

---

## 3. 左侧组件：SettingsPageHeaderLeft

### 3.1 用途

统一左侧主体信息的排版模式：

- 左边是媒体内容，例如头像、设备图标、项目图标或组织 Logo。
- 右边是主体文字信息。
- 文字信息按纵向排列，支持主标题、描述和额外说明。

该组件不限定媒体类型，也不绑定个人账户业务。

### 3.2 推荐 API

```tsx
type SettingsPageHeaderLeftProps = Omit<ComponentProps<'div'>, 'children'> & {
  media?: ReactNode
  heading: ReactNode
  description?: ReactNode
  meta?: ReactNode
  mediaClassName?: string
  contentClassName?: string
  headingClassName?: string
  descriptionClassName?: string
  metaClassName?: string
}
```

Props 说明：

| Prop                 | 类型      | 必填 | 说明                           |
| -------------------- | --------- | ---: | ------------------------------ |
| media                | ReactNode |   否 | 头像、图片、图标或其他媒体内容 |
| heading              | ReactNode |   是 | 主体名称或主要文本             |
| description          | ReactNode |   否 | 邮箱、型号或主要描述           |
| meta                 | ReactNode |   否 | 第三行身份、类别或补充信息     |
| className            | string    |   否 | 自定义整个左侧区域             |
| mediaClassName       | string    |   否 | 自定义媒体外层                 |
| contentClassName     | string    |   否 | 自定义文字内容容器             |
| headingClassName     | string    |   否 | 自定义主体名称样式             |
| descriptionClassName | string    |   否 | 自定义描述样式                 |
| metaClassName        | string    |   否 | 自定义补充信息样式             |
| 其他 div 属性        | 原生属性  |   否 | 透传到组件根节点               |

所有内容属性使用 ReactNode，不限定字符串、图标或特定业务组件。

Left 的 `heading` 是视觉上的主体名称，不自动渲染为 h2 等语义标题元素；默认使用普通 div 包装，避免与外层 Header 的页面 h1 混淆。调用方传入的 ReactNode 仍可按实际内容自行提供语义。

### 3.3 默认 DOM 结构

```tsx
<div data-slot="settings-page-header-left-slot">
  {hasSlotContent(media) ? (
    <div data-slot="settings-page-header-left-media">{media}</div>
  ) : null}

  <div data-slot="settings-page-header-left-slot">
    <div data-slot="settings-page-header-left-heading">{heading}</div>

    {hasSlotContent(description) ? (
      <div data-slot="settings-page-header-left-description">{description}</div>
    ) : null}

    {hasSlotContent(meta) ? (
      <div data-slot="settings-page-header-left-meta">{meta}</div>
    ) : null}
  </div>
</div>
```

`hasSlotContent` 是文件内部的私有辅助函数，用于区分缺省内容与有效 ReactNode；不要用简单的 truthy 判断，以免把数字 `0` 误判为缺省。推荐语义为：`null`、`undefined`、布尔值和空字符串不渲染包装层，其他节点按 ReactNode 正常渲染。

这是结构示意，实施时应统一使用项目现有的 `cn()` 工具合并默认类名和自定义类名，并确保可选内容缺省时不产生无意义的空包装节点。

### 3.4 默认布局与视觉基线

以当前个人资料页已确认的样式作为迁移基准：

默认样式应直接对齐当前 Profile 页面已经确认的外观：

- 根容器：`flex min-w-0 flex-wrap items-center gap-4 sm:gap-5`。
- 媒体包装层：`shrink-0`；头像尺寸由调用方传入的 Avatar 自己决定，当前仍为 88px。
- 文字内容容器：`min-w-0 space-y-1`。
- 主标题：`text-xl font-semibold tracking-tight truncate`；当前 Profile 的大写规则通过 `headingClassName="uppercase"` 保留，不写入通用默认值。
- 描述：`text-sm text-muted-foreground truncate`。
- Meta：`text-xs text-muted-foreground`，保持当前不截断的行为。

这样默认组件承担共同的排版，页面只需要决定媒体类型、内容和少数页面特有样式。未来要统一调整头像与文字间距、标题字号或描述层级时，可以集中修改组件，而不必逐页寻找重复 JSX。

**不要把大写规则写死在组件内。** 当前个人资料名称需要大写，迁移时通过 `headingClassName` 或传入带样式的 ReactNode 保留这一页面表现。其他页面可以按原始大小写展示。

头像大小也不由组件强制设定。当前页面继续由调用方通过 Avatar 自身的 `className` 指定 88px，未来项目、组织或设备媒体可以使用不同尺寸。

---

## 4. 右侧容器：SettingsPageHeaderRight

### 4.1 用途

负责右侧辅助信息的整体排列：

- 统一多个信息项之间的水平和垂直间距。
- 允许自然换行。
- 不限制子项数量。
- 不限制子项必须是 RightItem。

该组件只提供容器布局，子节点仍然完全由调用方控制。

### 4.2 推荐 API

```tsx
type SettingsPageHeaderRightProps = ComponentProps<'div'> & {
  children: ReactNode
}
```

Props 说明：

| Prop          | 类型      | 必填 | 说明                                     |
| ------------- | --------- | ---: | ---------------------------------------- |
| children      | ReactNode |   是 | 一个或多个辅助信息项，也可以是自定义内容 |
| className     | string    |   否 | 自定义右侧整体容器样式                   |
| 其他 div 属性 | 原生属性  |   否 | 透传到容器根节点                         |

### 4.3 默认布局

建议采用：

默认样式以当前 Profile 页面右侧两项信息的间距为基线，同时允许更多项目换行：

- 根容器：`flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-3`。
- 到外层 `SettingsPageHeader` 的 48rem 容器断点后，使用 `w-auto`，并将横向间距恢复为当前桌面端使用的 `gap-x-20`。
- 容器最大宽度不超过父容器，不设置固定宽度，不使用 `shrink-0` 强行占位。
- `flex-wrap` 是必要约束：两项时保持当前并排样式，三项或更多时在空间不足时自然换行。
- 窄屏下使用较紧凑的横向间距，并通过 `gap-y-3` 为换行后的项目保留垂直距离。

断点继续沿用外层 `SettingsPageHeader` 已建立的命名 Container Query，不引入第二套 JS 尺寸状态。该组件本身不创建新的 Container Query 容器。

### 4.4 子项数量

不限定只能放两个信息项。支持一个、两个、三个或更多子项。

当可用空间不足时允许换行，不通过压缩图标、缩小文字或产生水平滚动来维持单行。

Right 也允许直接放入按钮、链接或自定义布局。组件不应把所有子元素强制转换成 RightItem。

如果当前没有任何辅助内容，页面必须在外层条件渲染整个 Right 组件，而不是传入一个内部 children 为空的 Right：

```tsx
right={
  hasRightItems ? (
    <SettingsPageHeaderRight>
      {items}
    </SettingsPageHeaderRight>
  ) : null
}
```

这样现有 SettingsPageHeader 才能识别 right 缺省，不会因为传入了一个空的 React 元素而生成空的外层 Right 容器。

---

## 5. 右侧单项：SettingsPageHeaderRightItem

### 5.1 用途

统一右侧一条辅助信息的内部结构：

- 左侧图标。
- 右侧文字内容。
- 文字内容由标题和可选描述组成。

该组件不理解“账户安全”“当前设备”或“云同步”等业务语义。

### 5.2 推荐 API

```tsx
type SettingsPageHeaderRightItemProps = Omit<
  ComponentProps<'div'>,
  'children'
> & {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  iconClassName?: string
  contentClassName?: string
  titleClassName?: string
  descriptionClassName?: string
}
```

Props 说明：

| Prop                 | 类型      | 必填 | 说明                                                  |
| -------------------- | --------- | ---: | ----------------------------------------------------- |
| icon                 | ReactNode |   否 | 图标或其他短媒体内容                                  |
| title                | ReactNode |   是 | 信息项名称                                            |
| description          | ReactNode |   否 | 状态、补充说明或关联信息                              |
| className            | string    |   否 | 自定义单项根容器                                      |
| iconClassName        | string    |   否 | 自定义图标外层；可通过 `[&>svg]:size-6` 覆盖 SVG 尺寸 |
| contentClassName     | string    |   否 | 自定义文字容器                                        |
| titleClassName       | string    |   否 | 自定义标题样式                                        |
| descriptionClassName | string    |   否 | 自定义描述样式                                        |
| 其他 div 属性        | 原生属性  |   否 | 透传到根节点                                          |

### 5.3 默认 DOM 结构

```tsx
<div data-slot="settings-page-header-right-item">
  {hasSlotContent(icon) ? (
    <span data-slot="settings-page-header-right-item-icon">{icon}</span>
  ) : null}

  <div data-slot="settings-page-header-right-item-content">
    <div data-slot="settings-page-header-right-item-title">{title}</div>

    {hasSlotContent(description) ? (
      <div data-slot="settings-page-header-right-item-description">
        {description}
      </div>
    ) : null}
  </div>
</div>
```

Left 和 RightItem 共用同一个文件内私有的 `hasSlotContent` 判断函数，不重复维护判断规则。它排除 null、undefined、布尔值和空字符串，但保留数字 `0` 等有效 ReactNode。

Right 和 RightItem 都使用普通 div / span 作为布局节点，不创建 HTML `<right>` 地标，也不隐式添加 status 语义。RightItem 的 `title` 是单条信息的视觉名称，默认不渲染为 h2 等语义标题元素，避免污染页面标题层级。装饰性图标是否设置 `aria-hidden` 由调用方根据实际内容决定。

### 5.4 默认视觉基线

以个人资料页现有两个辅助信息项为基准：

默认样式应复用当前 Profile 页面每一项的排版：

- 根节点：`flex min-w-0 items-center gap-2`；外层 Header 达到 48rem 容器断点后使用 `gap-3`。
- 图标外层由 RightItem 统一控制：`shrink-0 text-muted-foreground [&>svg]:size-4 @3xl/settings-page-header:[&>svg]:size-5`。
- 对于直接传入的 SVG 图标，组件统一负责窄容器 16px、宽容器 20px 的尺寸以及中性色；Profile 页面只传入不带尺寸类和颜色类的图标，例如 `<ShieldCheck aria-hidden="true" />`。
- 如果调用方需要特殊尺寸，通过 `iconClassName` 在包装层添加相应的直接子 SVG 选择器覆盖，例如 `iconClassName="[&>svg]:size-6 @3xl/settings-page-header:[&>svg]:size-6"`。如果传入的不是 SVG（例如图片或自定义 HTML），其自身尺寸仍由调用方控制。
- 文字容器：`min-w-0 space-y-0.5`；宽容器下垂直间距调整为 `space-y-1`。
- 标题：窄容器下使用 `text-sm font-medium truncate`，宽容器下使用 `text-base truncate`。
- 描述：窄容器下使用 `text-xs text-muted-foreground truncate`，宽容器下使用 `text-sm text-muted-foreground truncate`。
- 根节点不默认添加卡片、边框、阴影、彩色背景或点击样式。

图标尺寸和中性色默认由 RightItem 统一提供，Profile 页面只传入图标本身；如果其他页面需要不同图标样式，可以通过 `iconClassName` 或直接给图标 ReactNode 设置 className 覆盖。

组件不根据 title 或 description 的文本内容推断状态，不自动添加 success / warning / error 颜色。

---

## 6. 三个新组件之间的组合关系

### 6.1 标准使用方式

```tsx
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

### 6.2 灵活组合方式

以下场景必须保持可行：

- Left 只显示图标和名称，不显示描述。
- Left 不显示媒体，只展示文字。
- Left 将媒体替换为项目图标或组织 Logo。
- Left 的 heading、description 或 meta 使用复杂 ReactNode。
- Right 只放一个 RightItem。
- Right 放三个或更多 RightItem。
- Right 混合 RightItem、按钮、链接或自定义 ReactNode。
- 某个 RightItem 不需要图标或描述。
- 页面继续直接向 `left` / `right` 传入旧 JSX，不强制迁移。

### 6.3 不做隐式业务行为

组件不得：

- 根据文字内容自动判断用户类型。
- 自动把“管理员”转换成 Badge。
- 自动把“保护正常”转换成绿色。
- 根据图标自动推断状态。
- 自动生成链接或按钮。
- 自动请求用户、设备或安全状态数据。

业务页面负责数据和业务语义，基础组件只负责排版。

---

## 7. 对现有 SettingsPageHeader 的兼容要求

本次只扩展插槽内部的内容组件，不改变外层 Header。

以下约束必须满足：

1. `SettingsPageHeaderProps` 使用 `title` / `left` / `right`；`right` 可省略。
2. `title` 仍然是必填 ReactNode。
3. `left` 仍然是必填 ReactNode。
4. `right` 仍然是可选 ReactNode。
5. 根节点仍使用原生 `header`。
6. 标题仍使用唯一的页面 `h1`。
7. Container Query 名称和 48rem 响应式阈值保持不变。
8. Left 与 Right 的 DOM 顺序保持不变。
9. 外层 Header 的间距、左右切换、对齐和 max-width 行为保持不变。
10. 旧页面继续传入普通 JSX 时，渲染结果不受影响。

不得通过修改 `settings-page-header.tsx` 的布局来实现新组件的视觉。

---

## 8. 历史 Profile 页面组合方案（不属于当前基础 UI 交付）

### 8.1 迁移目标

将 `src/routes/_authenticated/account/profile.tsx` 中当前手写的左右结构替换为三个新组件。

迁移前后必须保留：

**左侧**

- 当前 88px 圆形头像。
- 不显示头像右下角状态点。
- 名称保持大写。
- 邮箱保持第二行。
- 管理员账户身份保持第三行。
- 原有文字字号、颜色、间距和对齐保持一致。

**右侧**

- 继续展示账号安全和当前设备。
- 保持中性、干净的图标与文字，不增加彩色背景或状态色。
- 保留目前已经确认满意的图标尺寸、标题字号、辅助文字字号和两个信息项之间的间距。
- 不增加卡片背景、边框、阴影。

### 8.2 迁移原则

- Avatar 继续由 Profile 页面导入和传入，不放入通用 UI 组件内部。
- 图标继续由 Profile 页面导入和传入，但 SVG 图标不再重复携带尺寸类或颜色类；默认 16px / 20px 尺寸和中性色由 RightItem 统一提供。
- “管理员账户”等业务文本继续由页面提供。
- 大写通过 Left 的局部样式扩展实现，不作为组件默认规则。
- 右侧信息项的数量和实际数据仍由页面决定。

### 8.3 视觉回归

迁移后对照迁移前页面重点检查：

- 头像尺寸和圆形外观。
- 头像与文字之间的距离。
- 名称、邮箱、身份三行的垂直间距。
- 右侧图标尺寸和文字字号。
- 两个右侧信息项之间的距离。
- 桌面端与窄屏下是否出现溢出或不自然换行。
- 浅色与深色主题下的中性色表现。

本次不创建 Demo 路由，也不接入 Profile 业务页面。首个真实页面接入后再执行浏览器视觉验收。

---

## 9. 文件变更范围

### 9.1 新增文件

| 文件                                                             | 职责                                         |
| ---------------------------------------------------------------- | -------------------------------------------- |
| `src/components/ui/settings/settings-page-header-sides.tsx`      | 集中实现 Left、Right、RightItem 三个相关组件 |
| `src/components/ui/settings/settings-page-header-sides.test.tsx` | 三个新组件的单元测试                         |

### 9.2 修改文件

| 文件                                            | 修改内容                                             |
| ----------------------------------------------- | ---------------------------------------------------- |
| `src/components/ui/settings/index.ts`           | 显式导出三个新组件及 Props 类型                      |
| `src/routes/_authenticated/account/profile.tsx` | 将现有手写 JSX 迁移为新组件调用                      |
| `docs/standards/settings-ui-components.md`      | 增加二层内容组件 API 和规范，版本从 v1.3 升级到 v1.4 |
| `docs/standards/README.md`                      | 更新 Settings 规范版本或说明                         |

如果迁移导致现有 Profile 路由测试断言需要变化，只允许同步更新直接覆盖该页面的现有测试；不得为了展示组件新增 Demo 路由。

### 9.3 明确不修改

- `src/components/ui/settings/settings-page-header.tsx`：外层 Header 实现保持不变。
- `settings-page-header.test.tsx`：外层 Header 既有测试保持不变，除非出现真实兼容性问题。
- `settings-card.tsx`、`settings-group.tsx`、`settings-row.tsx`。
- `use-settings-collapsible.ts`。
- `console-shell.tsx`。
- 路由树生成文件。
- `package.json` 和 `pnpm-lock.yaml`。
- 后端 API、业务 Service、Query、Store。
- 其他页面和无关工作区文件。

### 9.4 文件组织说明

本次三个组件属于同一个 Header 内容组件族，先集中放在 `settings-page-header-sides.tsx`，不为每个小组件机械创建一个文件。

测试也集中放在同名测试文件中。

`index.ts` 仍是显式公共出口。组件内部的辅助函数和实现细节不公开导出。

---

## 10. 公共导出设计

新增公开导出：

```tsx
export {
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
} from './settings-page-header-sides'

export type {
  SettingsPageHeaderLeftProps,
  SettingsPageHeaderRightProps,
  SettingsPageHeaderRightItemProps,
} from './settings-page-header-sides'
```

页面统一从：

```tsx
import {
  SettingsPageHeader,
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
} from '#/components/ui/settings'
```

导入。

不允许页面跨越公共入口直接导入实现文件。

---

## 11. 测试计划

测试文件：

`src/components/ui/settings/settings-page-header-sides.test.tsx`

使用项目现有 Vitest、Testing Library 和 userEvent，不增加依赖。

### 11.1 Left 测试

- 根节点和 data-slot 正确。
- media 存在时正确渲染。
- media 省略时不生成空媒体容器。
- heading 正确渲染。
- description 正确渲染。
- meta 正确渲染。
- description 和 meta 省略时不产生空节点。
- 可选内容传入 null、undefined、false、true 或空字符串时不产生空包装节点。
- 数字 `0` 作为 ReactNode 时仍然正常渲染，不得被 truthy 判断误删。
- heading 和 description 默认包含 `truncate`，长文本保持单行省略效果。
- meta 默认不包含 `truncate`，与当前 Profile 页面行为一致。
- 通过 `headingClassName` / `descriptionClassName` 可以按需覆盖默认截断行为。
- 支持复杂 ReactNode。
- className 和局部 className 正确合并。
- 原生 div 属性正确透传。

### 11.2 Right 测试

- 根节点和 data-slot 正确。
- children 正确渲染。
- 能容纳一个、两个、三个或更多子项。
- 能混合 RightItem 与普通 ReactNode。
- className 和原生属性正确透传。
- 不自动添加 role=status、按钮或链接语义。

### 11.3 RightItem 测试

- 根节点和 data-slot 正确。
- icon 存在时正确渲染。
- icon 省略时不生成空图标容器。
- title 和 description 默认包含 `truncate`，长文本保持单行省略效果。
- 通过 `titleClassName` / `descriptionClassName` 可以按需覆盖默认截断行为。
- 图标包装层包含默认的中性颜色和 16px SVG 尺寸类。
- 使用外层 Header 命名 Container Query 后，包含 20px SVG 尺寸类。
- `iconClassName` 能覆盖默认 SVG 尺寸选择器。
- title 正确渲染。
- description 正确渲染。
- description 省略时不生成空描述容器。
- 支持复杂 ReactNode。
- className 和局部 className 正确合并。
- 原生 div 属性正确透传。
- 不自动添加状态颜色、Badge、Button 或 Link。

### 11.4 组合测试

- 三个新组件能正确嵌入现有 SettingsPageHeader 的 left / right 插槽。
- 仍然使用现有 Header 的 h1、Container Query 和左右布局。
- 旧的直接 ReactNode 插槽用法不受影响。
- Profile 页面仍显示名称、邮箱、身份、账号安全和当前设备信息。

### 11.5 不在 jsdom 中验证的内容

jsdom 不负责验证实际 CSS 排版。实际断点、换行、横向溢出和像素级间距应通过浏览器检查当前 Profile 页面完成。

---

## 12. 实施步骤

### Task 0：实施前状态检查

- 确认当前分支为 development。
- 读取当前 Git status。
- 识别已有未提交文件。
- 不覆盖、不清理、不暂存任何已有改动。
- 确认 SettingsPageHeader 和 Profile 页面仍与本计划基线一致。

### Task 1：定义三个组件的 Props 和 DOM 边界

- 定义 Left、Right、RightItem 的 Props 类型。
- 所有内容插槽使用 ReactNode。
- 统一 className 和原生 div 属性透传。
- 明确每个可选节点缺省时不渲染多余包装节点。
- 为根节点和内部主要槽位定义稳定 data-slot。

### Task 2：实现 SettingsPageHeaderLeft

- 实现媒体与文字内容的横向布局。
- 实现 heading、description、meta 纵向排列。
- 复现当前 Profile 左侧默认排版。
- 保留局部 className 定制能力。

### Task 3：实现 SettingsPageHeaderRight 和 RightItem

- Right 负责多项排列、间距和换行。
- RightItem 负责图标与两级文字信息布局。
- 复现当前 Profile 右侧的中性视觉。
- 不添加自动状态色和额外装饰。
- 保持多个信息项在空间不足时能够自然换行。

### Task 4：公共出口

- 在 settings/index.ts 显式导出三个组件。
- 同时导出三个 Props 类型。
- 不导出内部辅助函数。

### Task 5（延期）：迁移 Profile 页面（不属于当前基础 UI 组件交付）

- 使用 Left 替换左侧手写布局。
- 使用 Right + RightItem 替换右侧手写布局。
- 保留 Avatar、Icon 和业务文案由页面提供。
- 保留当前所有已确认的字号、尺寸、间距和颜色。
- 不修改外层 SettingsPageHeader。

### Task 6：补充测试

- 完成三个组件的单元测试。
- 完成组合用法测试。
- 根据实际情况更新 Profile 页面现有测试。
- 不创建 Demo 路由。

### Task 7：更新组件规范

- Settings UI 规范版本升级至 v1.4。
- 写明三个组件职责和 Props。
- 增加标准使用示例和灵活组合示例。
- 增加默认视觉、响应式、className 和 data-slot 约束。
- 明确业务语义与状态颜色仍由页面负责。
- 更新标准文档索引。

### Task 8：质量验证与视觉回归

依次执行：

```bash
pnpm exec prettier --check \
  src/components/ui/settings/settings-page-header-sides.tsx \
  src/components/ui/settings/settings-page-header-sides.test.tsx \
  src/components/ui/settings/index.ts \
  src/routes/_authenticated/account/profile.tsx \
  docs/standards/settings-ui-components.md \
  docs/standards/README.md

pnpm check
pnpm build
git diff --check
```

完成后检查 Git diff，确认没有超出计划范围的修改。

浏览器中使用真实 Profile 页面检查左右布局、长文本、多个 RightItem、窄屏换行和浅色/深色主题。

---

## 13. 视觉与响应式验收

### 13.1 桌面端

- Left 保持媒体在左、文字在右。
- Right 各信息项横向排列。
- Left 不被 Right 挤压到不可读宽度。
- 信息项间距与当前个人资料页一致。
- 两个信息项时保留当前视觉比例。

### 13.2 窄屏

- 外层 Header 按现有 Container Query 切换纵向结构。
- Left 位于 Right 上方。
- Left 内部允许媒体和文字在极窄空间下自然换行。
- Right 允许多项换行。
- 不产生横向滚动条。
- 不以缩小字号作为默认适配手段。

### 13.3 主题

- 只使用项目现有主题 Token。
- 浅色和深色主题下保持相同的结构层级。
- 图标和描述默认中性显示。
- 不引入硬编码黑白色或业务状态色。

---

## 14. 兼容性与风险控制

| 风险                         | 处理方式                                                         |
| ---------------------------- | ---------------------------------------------------------------- |
| 迁移后外观与当前页面不一致   | 以 Profile 当前实现为视觉基准，迁移后做浏览器回归                |
| 抽象组件限制自定义内容       | 所有主要内容属性使用 ReactNode，Right 允许任意 children          |
| Props 越来越多               | 只提供真实排版区域对应的 className，不引入业务专用 Props         |
| 右侧信息项数量增加后溢出     | Right 使用 flex-wrap、min-w-0 和自然换行                         |
| 破坏现有 Header 使用方式     | 不修改外层 Header 的 Props 和内部实现                            |
| 样式定制侵入全局             | 使用局部 className 与现有 Theme Tokens，不添加全局 CSS           |
| 与其他 Settings 组件职责混淆 | 新组件只负责页面 Header 插槽内部内容，不承担设置分组或设置项职责 |

---

## 15. 第一版明确不增加的能力

- SettingsPageHeaderLeftAvatar。
- SettingsPageHeaderLeftIcon。
- SettingsPageHeaderRightStatus。
- SettingsPageHeaderRightBadge。
- SettingsPageHeaderRightAction。
- 自动状态颜色映射。
- 自动头像尺寸策略。
- 自动用户角色标签。
- 右侧横向滚动或轮播。
- 动画和折叠。
- 业务数据获取与状态管理。
- 新的主题 Provider。
- 新的 CSS 全局变量。
- 新依赖。

需要完全自定义的场景，直接通过 ReactNode 插槽或 Right children 实现，不为尚未出现的场景预先增加 API。

---

## 16. 最终验收清单

### 组件 API

- [x] 新增 SettingsPageHeaderLeft。
- [x] 新增 SettingsPageHeaderRight。
- [x] 新增 SettingsPageHeaderRightItem。
- [x] 所有内容属性支持 ReactNode。
- [x] 支持 className 和局部样式扩展。
- [x] 支持原生 div 属性透传。

### 兼容性

- [x] SettingsPageHeader 使用 title / left / right 命名插槽。
- [x] SettingsPageHeader 的布局、响应式行为和视觉样式不变。
- [x] 旧的 left / right 直接 JSX 用法继续有效。
- [x] Header 原有 Container Query 与布局行为不变。

### 视觉

- [ ] Profile 左侧头像仍为 88px。
- [ ] 名称、邮箱、管理员身份仍为三行。
- [ ] 名称大写仍由 Profile 页面控制。
- [ ] 右侧账号安全和当前设备外观保持一致。
- [ ] 右侧仍为中性、干净风格。
- [ ] 多个 RightItem 能自然排列和换行。
- [ ] 浅色和深色主题均正常。

### 工程

- [x] 新增组件集中在一个组件文件中。
- [x] 测试集中在一个测试文件中。
- [x] index.ts 显式导出组件和 Props 类型。
- [x] Settings 规范升级至 v1.5。
- [x] 不新增依赖。
- [x] 不新增 Demo 路由。
- [x] pnpm check 通过。
- [x] pnpm build 通过。
- [x] git diff --check 通过。
- [x] 不暂存、不提交、不推送，除非另行授权。

---

## 17. 最终方案结论

本次建设的是 SettingsPageHeader 的第二层内容抽象：

- 第一层：SettingsPageHeader 负责整个页面头部的标题、左侧和右侧布局。
- 第二层：SettingsPageHeaderLeft 负责左侧主体信息排版；SettingsPageHeaderRight 负责右侧信息项排列；SettingsPageHeaderRightItem 负责右侧单条信息排版。

新组件集中在现有 Settings 组件族中，通过统一公共入口导出。Profile 页面仅作为早期视觉基线参考，当前路由保持原占位实现；业务页面何时接入由后续页面建设任务决定。

**最终目标：以后新页面只需要提供自己的头像或图标、名称、描述和辅助信息，就能复用统一的左右内容布局；同时仍然可以通过 ReactNode 和 className 按需魔改，而不必重新编写整套 JSX 与样式。**
