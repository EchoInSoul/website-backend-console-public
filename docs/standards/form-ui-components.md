# 表单基础 UI 组件规范

> **状态：** 已实施并纳入当前工作区；Form 适配层的专项兼容性审查仍按原计划单独跟进。
>
> **适用范围：** Console 中不包含业务语义的表单字段布局与基础输入控件。
>
> **实现位置：** `src/components/ui/`
>
> **关联文档：** [React 组件规范](react-components.md)、[Settings UI 组件规范](settings-ui-components.md)、[通用表单 UI 组件计划](../plans/console-form-ui-components-plan.md)

## 1. 目标与边界

本组件集合提供表单字段的基础结构和输入控件外观，使不同 Feature 可以复用一致的间距、边框、焦点、禁用和错误状态。

组件只负责通用 UI，不负责表单业务。必须保持以下边界：

- `components/ui` 不依赖具体 Feature、业务 Schema、API、领域类型或业务状态。
- 字段值、受控状态、默认值、校验规则、提交过程和错误映射由调用方或现有表单适配层负责。
- Label、Description、Error 与控件之间的 ID / ARIA 关联由调用方明确建立；Field 不自动生成 ID，也不隐式注入 ARIA 属性。
- 不把业务字段名称、placeholder、校验消息或按钮文案写死在基础控件中。
- 现有 `src/components/ui/form.tsx` 继续承担 React Hook Form 适配职责；本组件集合不取代它。

## 2. 组件清单

| 组件               | 文件                | 职责                                                  |
| ------------------ | ------------------- | ----------------------------------------------------- |
| `Field`            | `field.tsx`         | 单个字段的纵向布局容器                                |
| `FieldDescription` | `field.tsx`         | 字段辅助说明文字                                      |
| `FieldError`       | `field.tsx`         | 字段错误文字的视觉样式                                |
| `FieldGroup`       | `field.tsx`         | 多个字段的纵向分组容器                                |
| `Input`            | `input.tsx`         | 原生 `<input>` 的统一样式                             |
| `Textarea`         | `textarea.tsx`      | 原生 `<textarea>` 的统一样式                          |
| `Select` 系列      | `select.tsx`        | 基于 Radix Select 的组合式选择控件                    |
| `Checkbox`         | `checkbox.tsx`      | 基于 Radix Checkbox 的复选框控件                      |
| `Label`            | `label.tsx`（既有） | 原生标签与控件名称关联；由调用方提供 `htmlFor` / `id` |

## 3. Field 布局组件

### 3.1 `Field`

`Field` 使用原生 `div` 属性，提供 `flex w-full flex-col gap-2` 的默认布局，并透传其他原生属性。

### 3.2 `FieldDescription` 与 `FieldError`

- `FieldDescription` 使用原生 `p` 属性，默认采用辅助文字样式。
- `FieldError` 使用原生 `p` 属性，默认采用 destructive 文字样式。
- 两者只负责显示，不判断是否存在错误，也不自动关联控件。

### 3.3 `FieldGroup`

`FieldGroup` 使用原生 `div` 属性，默认纵向排列并使用统一组间距。字段数量、顺序和条件渲染由页面决定。

### 3.4 可访问性关联示例

```tsx
<Field>
  <Label htmlFor="display-name">Display name</Label>
  <Input
    id="display-name"
    aria-invalid={hasError}
    aria-describedby={hasError ? 'display-name-error' : 'display-name-help'}
  />
  {hasError ? (
    <FieldError id="display-name-error">{errorMessage}</FieldError>
  ) : (
    <FieldDescription id="display-name-help">{helpText}</FieldDescription>
  )}
</Field>
```

上例中的字段文案、状态和关联 ID 都由调用方提供。`Field` 不会自动推断它们。

## 4. 基础输入控件

### 4.1 `Input`

`Input` 基于原生 `input` 元素，使用 `React.ComponentProps<'input'>` 作为属性基础，保留原生输入类型、受控 / 非受控属性、事件和可访问性属性，并支持 `className` 合并。

当前统一了以下视觉状态：

- Focus-visible：边框和焦点光环使用主题 Token。
- Disabled：保持原生禁用语义，并显示禁用样式。
- Invalid：当 `aria-invalid` 为 `true` 时显示 destructive 边框和光环。
- Dark：沿用项目现有输入背景 Token。

本次工作区对既有 `input.tsx` 的修改仅增加 `aria-invalid` 对应的错误视觉规则，没有改变其受控行为或业务逻辑。

### 4.2 `Textarea`

`Textarea` 基于原生 `textarea` 元素，保留原生属性和事件，支持 `className` 合并。默认最小高度为 `min-h-16`，并与 Input 采用一致的 Focus-visible、Disabled、Invalid 和 Dark 状态风格。

### 4.3 `Select` 组合组件

`Select` 基于 `@radix-ui/react-select`，公开以下组成部分：

| 导出                                              | 职责                                           |
| ------------------------------------------------- | ---------------------------------------------- |
| `Select`                                          | 选择器根节点及受控状态入口                     |
| `SelectGroup`                                     | 选项分组                                       |
| `SelectValue`                                     | 当前值 / placeholder 展示位置                  |
| `SelectTrigger`                                   | 触发按钮，支持 `size="sm"` 或 `size="default"` |
| `SelectContent`                                   | Portal 弹出内容，默认 `position="popper"`      |
| `SelectLabel`                                     | 分组标题                                       |
| `SelectItem`                                      | 单个选项                                       |
| `SelectSeparator`                                 | 选项分隔线                                     |
| `SelectScrollUpButton` / `SelectScrollDownButton` | 长列表滚动提示按钮                             |

选项值、选项文案、placeholder、禁用状态和选择结果均由调用方传入。组件不内置任何业务选项或默认业务文案。

### 4.4 `Checkbox`

`Checkbox` 基于 `@radix-ui/react-checkbox`，透传 Radix Root 的属性，包含统一尺寸、边框、焦点、禁用和选中样式。可使用原语提供的布尔选中状态及 `indeterminate` 半选状态，适用于普通复选和表格全选。

复选框的名称必须由调用方通过可见 Label 或 `aria-label` 提供；组件本身不猜测字段名称。

## 5. 与现有 Form 的关系

本组件集合与 `src/components/ui/form.tsx` 是两个不同层次：

| 层次                                         | 职责                                                     |
| -------------------------------------------- | -------------------------------------------------------- |
| Field / Input / Textarea / Select / Checkbox | 纯 UI 布局和基础交互                                     |
| `form.tsx`                                   | React Hook Form Provider、Controller、字段状态与控件适配 |
| Feature 页面                                 | Schema、业务字段、提交、API、反馈和业务状态              |

新增 Field 控件不代表现有登录 / 注册表单已经迁移到 Field API。对 `form.tsx` 的 ARIA 关联、错误状态注入与认证表单兼容性的专项审查，仍应按原计划单独执行，不能从本组件新增推断该项已完成。

## 6. 国际化约定

- 基础字段组件不内置用户业务文案。
- `Label`、Description、Error、Select placeholder / option、Checkbox accessible name 均由调用方提供；页面应使用 `react-i18next` 翻译资源，而不是在通用控件中硬编码业务语言。
- 纯图标或纯结构组件不需要为无可见文本的样式属性建立翻译键。

## 7. 依赖

本工作区增加了以下直接依赖：

| 依赖                       | 用途                            |
| -------------------------- | ------------------------------- |
| `@radix-ui/react-select`   | Select 的弹出层、焦点与键盘交互 |
| `@radix-ui/react-checkbox` | Checkbox 的选中与半选交互       |

依赖版本以 `package.json` 和 `pnpm-lock.yaml` 为准。添加新控件前应先检查项目是否已有等价原语，避免重复引入。

## 8. 测试与当前覆盖范围

当前工作区有以下组件测试：

| 测试文件            | 主要覆盖                                          |
| ------------------- | ------------------------------------------------- |
| `field.test.tsx`    | Field 独立使用、Label / ARIA 关联、原生属性与组合 |
| `select.test.tsx`   | Select 基础渲染和交互                             |
| `textarea.test.tsx` | 原生属性、输入与样式扩展                          |
| `checkbox.test.tsx` | Checkbox 半选语义、状态切换和禁用状态             |

Input 的本次错误样式没有新增专门测试。后续在扩展这些控件行为时，应为新增的可观察行为补充测试。

## 9. 明确不属于这些组件的能力

- 不生成表单 Schema 或业务校验规则。
- 不管理业务数据、脏状态、自动保存或提交状态。
- 不执行 API 请求或缓存失效。
- 不替代 React Hook Form / Zod。
- 不自动生成业务字段的翻译文案。
- 不自动创建 Label / Description / Error 的关联关系。

## 10. 相关文件

```text
src/components/ui/
├── field.tsx
├── input.tsx
├── textarea.tsx
├── select.tsx
├── checkbox.tsx
└── label.tsx
```

表单组件的设计背景、阶段边界和后续 Form 兼容性任务见 [通用表单 UI 组件计划](../plans/console-form-ui-components-plan.md)。
