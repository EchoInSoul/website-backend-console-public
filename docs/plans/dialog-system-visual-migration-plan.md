# Console Dialog System — 参考项目视觉完整迁移计划

> 项目：`E:/full-stack/console`
> 参考项目：`E:/full-stack/shadcn-admin`
> 文档类型：实施计划 / Architecture & UI Migration Plan
> 当前状态：计划已编写，尚未修改源码
> 本计划范围：共享 Dialog 基础组件（DialogFrame、ConfirmDialog）及其视觉验收

---

## 1. 背景与目标

本次工作以 `shadcn-admin` 的 Dialog 实际实现为视觉基准，将其弹窗视觉体系完整迁移到 Console。

这里的“完整迁移”不是只复制一组 Tailwind class，也不是简单地给当前 Dialog 增加一个背景色。迁移范围包括：

- 页面背景遮罩。
- 外层弹窗容器及其背景、边框、Ring、圆角、间距和阴影。
- 内层内容卡片及其背景、Ring、圆角和内边距。
- Header、Body、Footer 的结构与布局。
- Body 独立滚动、Header / Footer 固定。
- Dialog 与 AlertDialog 的开合动画。
- 不同尺寸、窄视口和明暗主题下的表现。
- 后续业务弹窗统一使用共享组件，避免各自复制视觉实现。

**最终目标：Console 的业务弹窗应继承参考项目完整的视觉语言，同时遵循 Console 自身的目录、类型、状态管理和 API 架构规范。**

本计划先建设共享组件，不在本次范围内直接迁移用户管理等业务弹窗。

## 2. 参考项目与当前 Console 状态

### 2.1 参考项目的关键实现

以以下文件作为实际参考：

| 文件                                                                      | 参考内容                                      |
| ------------------------------------------------------------------------- | --------------------------------------------- |
| `shadcn-admin/src/components/ui/dialog.tsx`                               | 普通 Dialog Primitive、Overlay、Content       |
| `shadcn-admin/src/components/ui/alert-dialog.tsx`                         | AlertDialog Overlay、外层弹窗容器、动画 class |
| `shadcn-admin/src/components/confirm-dialog.tsx`                          | ConfirmDialog 的内层卡片、关闭按钮和操作按钮  |
| `shadcn-admin/src/features/users/components/admin-user-create-dialog.tsx` | 普通业务 Dialog 的双层结构                    |
| `shadcn-admin/src/features/users/components/admin-user-edit-dialog.tsx`   | 不同宽度下的双层结构                          |
| `shadcn-admin/src/styles/theme.css`                                       | Dialog 入场、退场和遮罩动画                   |

参考项目普通业务 Dialog 的典型结构：

外层使用：

```tsx
<DialogContent
  className="rounded-xl border-0 bg-muted p-1 ring ring-border sm:max-w-lg"
  overlayClassName="bg-muted/80"
>
  <div className="relative flex flex-col gap-5 rounded-lg bg-popover p-5 ring ring-border">
    {/* Header / Form / Footer */}
  </div>
</DialogContent>
```

参考项目 ConfirmDialog 则基于 AlertDialog：AlertDialogContent 负责外层容器，ConfirmDialog 自己在内部建立内容卡片。

### 2.2 当前 Console 的检查结果

检查过 Console 当前的：

- `src/components/ui/dialog.tsx`
- `src/components/ui/alert-dialog.tsx`
- `src/styles.css`

当前状态：

1. `Dialog` Primitive 仍使用通用的单层 `bg-background` / `border` / `p-6` 内容容器，默认 Overlay 为 `bg-black/50`。它尚未形成参考项目的双层视觉。
2. `AlertDialog` 的外层容器已经使用 `rounded-xl bg-muted p-1 ring ring-border`，Overlay 也已经使用 `bg-muted/80`，这部分与参考项目基准一致。
3. 当前尚未建设统一的 `ConfirmDialog` 共享封装。
4. Console 的 `AlertDialog` 已经引用 `animate-dialog-*` class；但当前 `src/styles.css` 中未发现参考项目对应的 Dialog Keyframes 定义，需要在实施时核实并补齐。
5. 当前项目使用 `#/` 路径别名，新增代码必须遵守 Console 的路径别名规范。

因此，本次不是推倒重写基础 Primitive：保留已有 Radix / Shadcn 能力，重点补齐普通 Dialog 的双层外观、共享封装、ConfirmDialog 内层内容卡片以及统一动画定义。

## 3. 目标组件架构

采用三层架构。

### Layer 1 — Shadcn UI Primitives

保留现有基础组件：

- `Dialog`
- `AlertDialog`
- `Sheet`

职责：

- Radix UI 交互和无障碍行为。
- Portal、Overlay、焦点管理。
- 受控打开 / 关闭。
- Escape、关闭按钮和基础关闭行为。
- 不包含具体业务逻辑。

不在本次工作中重写 Radix 行为，也不迁移 Sheet。

### Layer 2 — Shared Dialog Components

新增目录：

```text
src/components/shared/dialogs/
├── dialog-frame.tsx
└── confirm-dialog.tsx
```

职责：

- 提供 Console 统一的弹窗入口。
- 统一双层视觉结构。
- 统一 Overlay、尺寸与布局。
- 统一 Header、滚动 Body 和 Footer。
- 统一确认弹窗的按钮状态和危险操作表现。

### Layer 3 — Feature Dialogs

未来业务弹窗继续放在各自 Feature 内，例如：

```text
src/features/users/components/
├── users-dialogs.tsx
├── user-create-dialog.tsx
├── user-edit-dialog.tsx
├── user-delete-dialog.tsx
├── user-status-dialog.tsx
├── user-role-dialog.tsx
└── user-password-dialog.tsx
```

业务层负责表单、校验、Mutation、错误提示、成功反馈和业务状态；共享层负责弹窗视觉与通用交互。

不建立全局 Dialog Store，也不建立集中式 UniversalDialog。

## 4. 视觉规范：双层表面必须完整保留

### 4.1 视觉层级

```text
页面
└── Overlay
    ├── bg-muted/80
    │
    └── 外层 Dialog Surface
        ├── bg-muted
        ├── rounded-xl
        ├── p-1
        ├── ring ring-border
        ├── shadow-lg
        │
        └── 内层 Content Surface
            ├── bg-popover
            ├── rounded-lg
            ├── p-5
            ├── ring ring-border
            ├── Header
            ├── Body
            └── Footer
```

这里的“双层”指外层 Dialog Surface 和内层 Content Surface；Overlay 是页面遮罩层，不属于弹窗内部的两层结构。

### 4.2 外层 Surface

普通 Dialog 外层基准：

- 背景：`bg-muted`
- 圆角：`rounded-xl`
- 内外层间距：`p-1`
- 描边：`ring ring-border`
- 阴影：`shadow-lg`
- 普通边框：`border-0`

外层负责容纳内层卡片和形成清晰的外轮廓，不承载业务内容布局。

### 4.3 内层 Content Surface

内层基准：

- 背景：`bg-popover`
- 圆角：`rounded-lg`
- 内边距：`p-5`
- 描边：`ring ring-border`
- 内容间距：`gap-5`
- 布局：纵向 Flex。

外层和内层必须各自保留 Ring，不允许用一条边框替代两道描边，也不能把内层背景合并为外层背景。

### 4.4 Overlay

普通 Dialog 与 AlertDialog 都采用：

```tsx
className = 'bg-muted/80'
```

要求：

- 主题背景来自现有 `muted` Token。
- 明暗主题自动适配。
- 不使用普通 Dialog 当前默认的 `bg-black/50` 作为最终业务外观。
- 不额外添加参考项目没有采用的 backdrop blur。
- Overlay 动画只改变透明度，不影响弹窗本体的位移和缩放。

### 4.5 Token 约束

继续沿用 Console 现有 CSS / Shadcn Token：

| 视觉用途 | 统一值                               |
| -------- | ------------------------------------ |
| 外层背景 | `bg-muted`                           |
| 内层背景 | `bg-popover`                         |
| 遮罩     | `bg-muted/80`                        |
| 两层描边 | `ring ring-border`                   |
| 主文字   | `text-foreground`                    |
| 次级文字 | `text-muted-foreground`              |
| 危险操作 | 当前 Button 的 `destructive` variant |

不新增重复颜色变量，不在业务弹窗内硬编码亮色 / 暗色值。

## 5. Stage 1 — 实现 DialogFrame

目标文件：

```text
src/components/shared/dialogs/dialog-frame.tsx
```

### 5.1 组件接口

建议接口：

```tsx
type DialogFrameProps = {
  open: boolean
  onOpenChange: (open: boolean) => void

  title: React.ReactNode
  description?: React.ReactNode

  size?: 'sm' | 'md' | 'lg' | 'xl'

  children: React.ReactNode
  footer?: React.ReactNode

  showCloseButton?: boolean
}
```

默认值：

- `size = 'md'`
- `showCloseButton = true`

如实施时需要兼容 React 类型导入规范，可使用项目现有的 type-only import 习惯。

### 5.2 Root 必须由 DialogFrame 管理

DialogFrame 必须包含受控 Dialog Root，不只是一个样式 Wrapper。

业务调用形式：

```tsx
<DialogFrame
  open={open}
  onOpenChange={onOpenChange}
  title="编辑用户"
  description="修改用户的基本信息"
  size="md"
  footer={<DialogActions />}
>
  <UserForm />
</DialogFrame>
```

业务组件不需要再手动包一层 `<Dialog>`，也不需要复制 DialogContent、Overlay 和双层 Surface 的 class。

**关闭按钮层级约束：** DialogFrame 调用当前 `DialogContent` 时必须显式传入 `showCloseButton={false}`。当前 Primitive 默认关闭按钮是 `DialogContent` 的直接子节点，会落在外层 muted Surface；这与参考项目不一致。DialogFrame 必须在内层 popover Surface 中自行渲染关闭按钮，不能同时保留外层默认按钮，否则会产生位置错误或重复按钮。

### 5.3 固定结构

```text
Dialog
└── DialogPortal
    ├── DialogOverlay
    └── DialogContent（外层 Surface，showCloseButton={false}）
        └── Inner Content Surface
            ├── Header
            │   ├── Title
            │   └── Description（可选）
            ├── Body（children）
            ├── Footer（可选）
            └── Close Button（可选，绝对定位于内层 Surface）
```

### 5.4 Header / Body / Footer 滚动规则

要求：

- DialogContent 限制最大高度，外层不产生独立滚动条。
- 内层使用纵向 Flex 布局。
- Header 不收缩。
- Body 使用 `min-h-0 flex-1 overflow-y-auto`，只允许 Body 独立滚动。
- Footer 不收缩，始终留在内容底部。
- 长表单不能把标题和操作按钮一起滚出视口。

建议布局约束：

```css
/* DialogContent / Outer Surface */
max-height: calc(100dvh - 2rem);
overflow: hidden;

/* Inner Content Surface */
display: flex;
flex-direction: column;
min-height: 0;
max-height: 100%;

/* Header */
flex-shrink: 0;

/* Body */
min-height: 0;
flex: 1;
overflow-y: auto;

/* Footer */
flex-shrink: 0;
```

上述规则表达布局约束，最终应以 Tailwind class 或项目已有样式方式实现，不为单个组件额外建立无必要的全局 CSS。

### 5.5 尺寸规范

| Size | 最大宽度 | 典型用途               |
| ---- | -------: | ---------------------- |
| `sm` |    384px | 简单确认信息或小型内容 |
| `md` |    448px | 常规编辑表单           |
| `lg` |    512px | 创建、较复杂表单       |
| `xl` |    640px | 大型表单或较复杂内容   |

尺寸应由 DialogFrame 内部统一映射，不允许业务组件为同一尺寸自行写不同 max-width。

移动端应保留视口边距，例如宽度不超过 `calc(100% - 2rem)`；不能为了满足桌面宽度而让弹窗溢出屏幕。

### 5.6 Close Button

- 默认显示，可以通过 `showCloseButton={false}` 隐藏。
- 必须位于内层 `bg-popover` Surface 内，不能渲染在外层 muted Surface。
- 调用 `DialogContent` 时必须显式设置 `showCloseButton={false}`，关闭 Primitive 自动注入的外层按钮。
- 在内层 Surface 中使用现有 `DialogClose` Primitive（或等价的 Radix Dialog Close）渲染自定义按钮，保证关闭语义、焦点和键盘可访问性。例如：

  ```tsx
  <DialogContent showCloseButton={false} overlayClassName="bg-muted/80">
    <div className="relative ... bg-popover ...">
      {/* Header / Body / Footer */}
      {showCloseButton && (
        <DialogClose
          aria-label={t('common.close')}
          className="absolute right-4 top-4"
        >
          <XIcon aria-hidden="true" />
        </DialogClose>
      )}
    </div>
  </DialogContent>
  ```

- 按参考项目定位在内层卡片右上角，使用绝对定位；不得占用 Header / Body / Footer 的正常布局流。
- 必须有本地化的可访问名称，例如现有 `common.close` 文案；图标应标记为装饰性内容。
- 关闭行为仍通过受控 `onOpenChange` 生效。

### 5.7 Stage 1 验收标准

- [ ] DialogFrame 自己管理 Dialog Root。
- [ ] 普通 Dialog 使用 `bg-muted/80` Overlay。
- [ ] 外层完整保留 muted 背景、圆角、p-1、Ring 和阴影。
- [ ] 内层完整保留 popover 背景、圆角、p-5 和 Ring。
- [ ] 两层 Ring 都存在。
- [ ] Header / Footer 固定，Body 独立滚动。
- [ ] 支持 sm / md / lg / xl 四档尺寸。
- [ ] 小视口不产生横向溢出或超出视口的弹窗。
- [ ] Description、Footer 和 Close Button 均按接口工作。
- [ ] 调用 `DialogContent` 时传入 `showCloseButton={false}`，不存在外层默认关闭按钮。
- [ ] 自定义 Close Button 位于内层 popover Surface，且可访问名称、键盘焦点和关闭行为正确。
- [ ] 不包含业务 API、业务 pending 或表单状态。

## 6. Stage 2 — 实现 ConfirmDialog

目标文件：

```text
src/components/shared/dialogs/confirm-dialog.tsx
```

### 6.1 底层选择

ConfirmDialog 使用现有 `AlertDialog` Primitive，而不是直接使用 DialogFrame。

原因：

- ConfirmDialog 属于具有明确确认语义的交互。
- AlertDialog 提供对应的无障碍语义和 Radix 行为。
- 参考项目本身也是 AlertDialog + 内层 Surface 的实现。

Console 当前 AlertDialogContent 已经具备与参考项目一致的外层 muted Surface、Ring 和 Overlay。ConfirmDialog 应在其内部增加统一的 popover 内容卡片，不应再重复建立第二个 AlertDialog Root 或额外叠加外层容器。

### 6.2 组件接口

建议接口：

```tsx
type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void

  title: React.ReactNode
  description: React.ReactNode

  children?: React.ReactNode

  confirmText?: string
  cancelText?: string

  destructive?: boolean
  loading?: boolean
  disabled?: boolean

  onConfirm: () => void | Promise<void>
}
```

命名统一采用 Console 风格的 `loading`、`cancelText`，避免混用参考项目旧接口命名。

### 6.3 视觉结构

```text
AlertDialog
└── AlertDialogPortal
    ├── AlertDialogOverlay
    │   └── bg-muted/80
    └── AlertDialogContent（外层 Surface）
        └── Inner Content Surface
            ├── Close Button（位于内层卡片右上角）
            ├── AlertDialogHeader
            │   ├── Title
            │   └── Description
            ├── Optional Children
            └── AlertDialogFooter
                ├── Cancel Button
                └── Confirm Button
```

内层卡片必须使用与 DialogFrame 相同的：

- `bg-popover`
- `rounded-lg`
- `p-5`
- `ring ring-border`
- `gap-5`

### 6.3.1 Close Button 必须位于内层 Surface

- ConfirmDialog 的关闭按钮必须是内层 `bg-popover` 卡片的子节点，并采用参考项目的右上角绝对定位方式。
- 不得把关闭按钮添加到 AlertDialogContent 外层，也不得放在 Overlay 上。
- 关闭按钮应使用带有本地化 `aria-label` 的原生 button，图标作为装饰内容；点击时请求受控关闭。
- 关闭按钮必须读取 `loading` 状态并在 Loading 时禁用。
- 关闭按钮关闭请求必须经过统一的 `handleOpenChange` 守卫，不能绕过 Loading 规则。例如：

  ```tsx
  <button
    type="button"
    aria-label={t('common.close')}
    disabled={loading}
    onClick={() => handleOpenChange(false)}
  >
    <X aria-hidden="true" />
  </button>
  ```

### 6.4 按钮规则

普通确认：

- 使用默认确认按钮样式。

危险操作：

- `destructive={true}` 时使用当前 Button 的 destructive variant。

取消：

- 使用 outline variant。
- 文案由 `cancelText` 提供，缺省值为本地化的取消文案。

所有按钮使用项目现有 Button / AlertDialog 组件，不重复实现按钮样式。

### 6.5 Disabled 与 Loading 的语义必须区分

| 状态       | 确认按钮 | 取消按钮 | 关闭按钮 / 关闭入口  |
| ---------- | -------- | -------- | -------------------- |
| 正常       | 可用     | 可用     | 可用                 |
| `disabled` | 禁用     | 可用     | 可用                 |
| `loading`  | 禁用     | 禁用     | 禁用，且阻止受控关闭 |

约束：

- `disabled` 只表示确认条件未满足，不应禁止用户取消。
- `loading` 表示业务操作进行中。
- Loading 时不能通过按钮、关闭按钮、Escape 或其他关闭入口中断正在提交的操作。
- AlertDialog Root 必须使用包装后的 `handleOpenChange`，而不是直接透传外部 `onOpenChange`：当 `loading === true` 且收到 `nextOpen === false` 时立即 return；其他状态才调用外部回调。
- 守卫逻辑必须等价于：

  ```tsx
  const handleOpenChange = (nextOpen: boolean) => {
    if (loading && !nextOpen) return
    onOpenChange(nextOpen)
  }
  ```

  并将其传给受控 `<AlertDialog open={open} onOpenChange={handleOpenChange}>`。

- 关闭按钮的点击事件也必须调用该受控守卫；取消按钮禁用；Escape 等 Radix 关闭请求最终也必须经过同一个守卫。
- 不要把 disabled 和 loading 合并成一个含义不清的属性。

### 6.6 异步确认边界

`onConfirm` 支持同步和 Promise 回调。

ConfirmDialog 只负责调用业务回调并呈现传入的 loading 状态。

不负责：

- 调用 API。
- 创建 Mutation。
- 管理业务 pending 状态。
- 自动关闭弹窗。
- 自动清空表单。
- 显示业务 Toast。
- 解释或转换 API 错误。

业务层应在 mutation 成功后主动关闭弹窗；失败时保持弹窗打开，并展示对应错误。

### 6.7 Stage 2 验收标准

- [ ] 底层使用 AlertDialog，而不是嵌套 Dialog。
- [ ] 外层使用当前 AlertDialogContent 的 muted Surface。
- [ ] 内层使用与 DialogFrame 一致的 popover Surface。
- [ ] Overlay 使用 `bg-muted/80`。
- [ ] 支持 Title、Description、children。
- [ ] 普通确认与 destructive 样式正确。
- [ ] Disabled 只禁用确认按钮。
- [ ] Loading 禁止重复提交并阻止关闭。
- [ ] Root 使用 loading-aware `handleOpenChange`，对 `nextOpen === false` 的请求进行统一拦截。
- [ ] Escape、取消按钮和内层关闭按钮都无法绕过 Loading 关闭守卫。
- [ ] 支持 Promise onConfirm。
- [ ] 不自动关闭，不管理 API 或业务状态。
- [ ] 错误回调不会导致组件自动关闭。

## 7. Dialog 动画迁移

参考项目的 Dialog 动画独立于 Sidebar 面板动画。本次只迁移 Dialog 动画。

### 7.1 当前状态与需要调整的 Primitive

- 当前 Console 的 `AlertDialogOverlay` / `AlertDialogContent` 已引用 `animate-dialog-backdrop-*` 和 `animate-dialog-*` class，但对应 Keyframes 尚未在 `src/styles.css` 中定义。
- 当前普通 `DialogOverlay` / `DialogContent` 使用通用的 `animate-in`、`animate-out`、`fade-in/out`、`zoom-in/out` class；复核参考项目的 `shadcn-admin/src/components/ui/dialog.tsx` 后，确认参考项目普通 Dialog 也采用这套通用动画，因此 Console 应保留，不要强行改成 AlertDialog 的自定义动画。
- 当前 `AlertDialogOverlay` / `AlertDialogContent` 使用 `animate-dialog-backdrop-*` 和 `animate-dialog-*` class；这组自定义动画才是缺少 Keyframes 定义的部分，本阶段必须补齐真实定义。
- 因此，动画迁移只需要在 `src/styles.css` 中补齐 AlertDialog 所需的 Token / Keyframes；不需要为了动画修改 `src/components/ui/dialog.tsx`，也不能让普通 Dialog 与 AlertDialog 的动画体系偏离参考项目。
- DialogFrame 仍通过 `overlayClassName="bg-muted/80"` 设置普通 Dialog 的参考项目遮罩颜色；本次不改变 Dialog Primitive 的公开 API 或现有通用动画 class。

### 7.2 必须存在的 Token 与 Keyframes

在 Console 的 `src/styles.css` 现有 `@theme inline` 主题块中，按项目 Tailwind CSS 4 写法补齐 AlertDialog 使用的动画 Token 和真实 Keyframes。将声明合并到现有主题块，不要为相同 Token 重复定义。至少需要有：

```css
@theme inline {
  --animate-dialog-in: dialog-in 160ms ease-out;
  --animate-dialog-backdrop-in: dialog-backdrop-in 160ms ease-out;
  --animate-dialog-out: dialog-out 160ms ease-in;
  --animate-dialog-backdrop-out: dialog-backdrop-out 160ms ease-in;

  @keyframes dialog-in {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes dialog-backdrop-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes dialog-out {
    from {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    to {
      opacity: 0;
      transform: translateY(8px) scale(0.97);
    }
  }

  @keyframes dialog-backdrop-out {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-slot='dialog-content'],
  [data-slot='alert-dialog-content'],
  [data-slot='dialog-overlay'],
  [data-slot='alert-dialog-overlay'] {
    animation: none !important;
  }
}
```

参考参数：

| 动画                      |  时长 | 缓动     |
| ------------------------- | ----: | -------- |
| AlertDialog 入场          | 160ms | ease-out |
| AlertDialog 退场          | 160ms | ease-in  |
| AlertDialog Backdrop 入场 | 160ms | ease-out |
| AlertDialog Backdrop 退场 | 160ms | ease-in  |

这四组自定义 Token / Keyframes 对应 AlertDialog 当前使用的 `animate-dialog-*` class。AlertDialog 入场使用 opacity、`translateY(8px)` 和 `scale(0.97)` 过渡到正常状态；退场方向相反；Backdrop 只进行 opacity 渐变。普通 Dialog 继续使用参考项目已有的通用 fade / zoom 动画。

### 7.3 Reduced Motion 与动画隔离

- `prefers-reduced-motion: reduce` 下不得强制播放位移和缩放动画；应降级为无位移 / 无缩放的透明度过渡，或直接禁用弹窗动画。
- Dialog 与 AlertDialog 的 Overlay 和 Content 都必须验证 open / closed 两个状态，确认入场和退场均有真实动画。
- AlertDialog 的自定义动画使用 `dialog-*` 命名；普通 Dialog 继续使用 `tw-animate-css` 提供的通用动画 class。Sidebar 已有的 `sidebar-panel-*` Keyframes、时长和方向不得修改或复用。
- 不允许只通过静态 class 测试判定动画完成；必须在浏览器中观察进入、退出和 Reduced Motion 行为。

## 8. 测试计划

测试复用 Console 当前 Vitest / Testing Library 配置，不为本次工作引入重复依赖。

### 8.1 DialogFrame 测试

至少覆盖：

1. 受控打开与关闭。
2. Title 正常渲染。
3. Description 可选。
4. Footer 可选。
5. Close Button 显示与隐藏。
6. 四种尺寸映射。
7. 外层 muted Surface 类。
8. 内层 popover Surface 类。
9. 两层 Ring 类。
10. Body 独立滚动结构。
11. Header / Footer 的固定布局类。
12. Overlay 的 muted/80 样式类。
13. Primitive 默认外层关闭按钮被关闭（`showCloseButton={false}`）。
14. 内层关闭按钮存在于 popover Surface 内，而不是外层 Surface。
15. 内层关闭按钮具备本地化可访问名称，且可通过键盘聚焦和触发。

### 8.2 ConfirmDialog 测试

至少覆盖：

1. 受控打开与关闭。
2. Title、Description 和 children。
3. 普通确认按钮。
4. Destructive 确认按钮。
5. Disabled 只禁用确认按钮。
6. Loading 禁用确认、取消和关闭入口。
7. Loading 状态下拒绝关闭请求。
8. Loading 状态下由 `handleOpenChange` 拦截 Escape 产生的关闭请求。
9. Loading 状态下内层关闭按钮禁用且不能触发关闭。
10. Promise onConfirm 被调用。
11. 回调 reject 后不自动关闭。
12. 不维护组件内部业务 pending。

### 8.3 浏览器视觉验收

DOM 测试无法证明实际尺寸、定位和动画观感。必须在浏览器中检查：

- 浅色主题。
- 深色主题。
- 桌面常规视口。
- 手机窄视口。
- 短内容弹窗。
- 长表单弹窗。
- 普通 Dialog。
- ConfirmDialog / AlertDialog。
- 外层与内层 Ring。
- Overlay 透明度。
- 入场和退场动画。
- 页面滚动锁定与弹窗 Body 滚动。

不应只凭测试中存在某个 class 就宣布视觉迁移完成。

## 9. 实施阶段与文件范围

### Stage 0 — 实施前检查

- 核对当前工作区和未提交改动。
- 复查 Dialog / AlertDialog Primitive 当前行为。
- 检查动画 Token 是否重复或缺失。
- 确认新增文件路径不存在。
- 确保不覆盖用户现有改动。

### Stage 1 — DialogFrame

新增：

```text
src/components/shared/dialogs/dialog-frame.tsx
```

只为普通业务 Dialog 提供统一结构和样式，不迁移业务表单。

### Stage 2 — ConfirmDialog

新增：

```text
src/components/shared/dialogs/confirm-dialog.tsx
```

补齐 AlertDialog 双层结构、按钮状态和异步回调边界。

### Stage 3 — AlertDialog 动画定义与视觉验证

本阶段只需要修改：

```text
src/styles.css
```

在现有 `@theme inline` 中补齐 AlertDialog 正在使用的 Dialog 动画 Token / Keyframes，并增加 Reduced Motion 降级。保留普通 `DialogOverlay` / `DialogContent` 与参考项目相同的通用 `animate-in / fade / zoom` class，不修改 `src/components/ui/dialog.tsx`。不得影响 Sidebar 动画。

### Stage 4 — 检查与验收

执行：

```bash
pnpm check
```

再进行浏览器视觉验收。发现问题应修正后重新检查。

### 后续独立阶段 — Feature Dialog 迁移

共享层完成验收后，再单独安排业务迁移，例如用户创建、编辑、删除、状态修改、角色修改和密码操作。

该阶段不属于本次共享组件建设的自动授权范围。

## 10. 本次明确不做

- 不迁移或重构 Sheet。
- 不迁移用户管理业务弹窗。
- 不修改认证流程。
- 不创建全局 Dialog Store。
- 不创建 UniversalDialog。
- 不引入新的 Dialog 库或动画库。
- 不修改 API、Orval 或 TanStack Query 架构。
- 不修改 Sidebar 结构或动画。
- 不重写 Dialog / AlertDialog 的 Radix 交互行为或动画 class；普通 Dialog 保留与参考项目一致的通用动画，AlertDialog 只补齐其现有 `animate-dialog-*` class 所需的 Keyframes。
- 不修改无关主题 Token。
- 不删除或覆盖现有文件。
- 不创建 Git 分支。
- 不提交 Git。

## 11. 最终验收原则

以下项目全部满足才算完成：

1. 普通 Dialog 采用外层 muted + 内层 popover 的双层结构。
2. 两层分别具有自己的 Ring 和圆角。
3. Overlay 使用 `bg-muted/80`。
4. ConfirmDialog 复用 AlertDialog 外层并建立同样的内层卡片。
5. DialogFrame 管理受控 Dialog Root。
6. Header 和 Footer 固定，Body 独立滚动。
7. 四种尺寸和移动端视口约束正确。
8. 入场、退场和遮罩动画与参考项目保持一致。
9. DialogFrame 和 ConfirmDialog 的关闭按钮都位于内层 popover Surface，不存在外层重复按钮。
10. ConfirmDialog 在 Loading 状态下通过统一 `handleOpenChange` 拦截 Escape 和其他关闭请求。
11. Disabled 与 Loading 语义清晰且行为正确。
12. AlertDialog 所需的动画 Token 与四组 Keyframes 均真实存在；普通 Dialog 保留参考项目的通用动画，两种弹窗的入场、退场及遮罩动画均通过浏览器验证。
13. Reduced Motion 下不强制位移或缩放。
14. 浅色、深色和窄视口都通过真实浏览器检查。
15. `pnpm check` 通过。
16. 不影响项目中已有的 Sidebar 动画和其他未涉及模块。

**最终原则：迁移参考项目完整的 Dialog 视觉语言，而不是只迁移一个外观相似的弹窗；共享层负责统一样式与交互边界，业务层继续负责具体业务。**
