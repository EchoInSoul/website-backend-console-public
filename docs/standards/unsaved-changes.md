# 未保存更改与悬浮保存栏规范

> 状态：v1.0，首版只交付通用 Hook 与 Shared 悬浮栏，不接入业务页面
>
> 适用范围：`src/hooks/use-unsaved-changes.ts` 与 `src/components/shared/unsaved-changes/`
>
> 关联规范：[表单基础 UI 组件](form-ui-components.md) · [模块边界](module-boundaries.md) · [测试](testing.md)

## 1. 目标与边界

提供统一的脏状态检测与右下角保存/放弃交互。业务字段、初始值、校验 Schema、保存 API、错误反馈和 Toast 都由 Feature 或页面提供；通用层不发起请求、不读取 RHF Context、不依赖 Feature。

不得把 Dirty 状态塞进 Input、Textarea、Select、Checkbox、Field 或 Form 基础组件。

首版不接入任何业务页面，不提供自动保存、草稿持久化、路由离开拦截或全局多表单注册中心。

## 2. 公共入口

```tsx
import { useUnsavedChanges } from '#/hooks/use-unsaved-changes'
import { UnsavedChangesBar } from '#/components/shared/unsaved-changes'
```

## 3. `useUnsavedChanges`

Hook 绑定一个 React Hook Form 实例：

```tsx
const form = useForm<FormValues>({ defaultValues: initialValues })

const unsavedChanges = useUnsavedChanges({
  form,
  onSave: async (values) => {
    await persistForm(values)
  },
})
```

### 3.1 输入

| 参数     | 说明                                                                           |
| -------- | ------------------------------------------------------------------------------ |
| `form`   | RHF `UseFormReturn<TFieldValues, TContext, TTransformedValues>` 表单实例       |
| `onSave` | `(values: TTransformedValues) => Promise<void>`，成功 resolve，失败必须 reject |

`TFieldValues` 是 RHF 内部字段值类型，用于 `getValues` / `reset` 基准；`TTransformedValues` 是 Resolver 校验通过后传给业务保存的类型。禁止把转换后的提交值当作 RHF 默认值基准。

### 3.2 输出

| 返回值        | 说明                                                          |
| ------------- | ------------------------------------------------------------- |
| `isDirty`     | 通过 `useFormState` 订阅的 RHF 脏状态                         |
| `isSaving`    | 直接映射 RHF `formState.isSubmitting`                         |
| `onValid`     | 交给 `form.handleSubmit` 的校验成功回调                       |
| `saveCurrent` | 悬浮栏保存入口，内部调用同一个 `form.handleSubmit(onValid)()` |
| `discard`     | `form.reset()`，恢复最近一次确认基准                          |

内部 `ref` 只作为同步并发锁，防止重复提交，不是第二份 Saving React 状态。Hook 不吞掉 `onSave` 的错误，也不伪造成功提示。

### 3.3 保存与基准

1. 校验通过后，先用 `form.getValues()` 捕获原始字段快照 `submittedFieldValues`。
2. Resolver 转换后的值交给 `onSave`。
3. 只有 `onSave` resolve 后才更新基准：先 `reset(submittedFieldValues)` 建立新默认值，再读取并恢复当前原始值（`keepDefaultValues: true`），保留保存期间的新编辑。
4. 成功时清除 `errors`、`touchedFields`、`isSubmitted`、`submitCount`。
5. 失败时不更新基准、不清除 Dirty、保留用户输入。
6. 组件卸载后的异步保存不得再更新 UI 状态。

## 4. `UnsavedChangesBar`

```tsx
<UnsavedChangesBar
  visible={unsavedChanges.isDirty && !dialogOpen}
  saving={unsavedChanges.isSaving}
  onSave={unsavedChanges.saveCurrent}
  onDiscard={unsavedChanges.discard}
/>
```

- `visible` 完全由调用方控制；组件不探测 Dialog，也不读取全局 Dialog Context。
- Dialog/Modal 打开时，调用方应传 `visible={isDirty && !dialogOpen}`。
- 保存按钮在 Saving 时显示 Loading 并禁用；放弃按钮同时禁用。
- 点击放弃会打开现有 `ConfirmDialog`，用户确认后才调用 `onDiscard`。
- 保存按钮只负责触发 `onSave`；错误反馈由调用方负责，组件内部吞掉 Promise 拒绝以避免未处理拒绝，不伪造成功提示。
- 固定定位在视口右下角，使用 `z-40`，不得覆盖 `z-50` 的 Dialog；需考虑移动端安全区域。
- 文案从 `react-i18next` 的 `form.unsavedChanges.*` 获取，Shared 组件不得硬编码文案，也不得导入 `#/integrations/i18n/...`。

## 5. 依赖方向

```text
Feature / 调用方
  ├── hooks/use-unsaved-changes
  └── components/shared/unsaved-changes

Hook / Shared UI
  └── 不得依赖 Feature、业务 Schema、API 或领域模型
```

## 6. 测试要求

- 使用真实 `useForm` / `handleSubmit`，不 mock `formState`。
- 覆盖初始 Clean、修改变 Dirty、恢复原值回 Clean、异步 reset 基准、放弃、校验失败、保存成功/失败、重复提交、保存期间继续编辑、Resolver 转换值、卸载后 Promise 完成。
- 保存期间继续编辑必须用延迟 resolve 的 `onSave` 构造真实时序。
- 组件测试覆盖 `visible` 显隐、保存/放弃回调、二次确认、Saving 禁用、键盘可访问性。

## 7. 明确不做

- 不自动保存、不定时保存、不持久化草稿。
- 不拦截刷新、关闭标签页或路由离开。
- 不新增全局 Dirty Store 或 ConfirmDialog 基础组件。
- 首版不接入登录、注册、修改邮箱/密码弹窗或个人资料页。
