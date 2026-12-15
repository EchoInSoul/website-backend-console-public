# Console 表单脏状态检测与悬浮保存操作栏实施计划

> **计划版本：** v1.5
>
> **状态：** 已作废（2026-12-15）。昵称编辑已改为「文本展示 + 铅笔按钮 + 通用弹窗」方案，`useUnsavedChanges` / `UnsavedChangesBar` 实现及相关文案、测试已移除；本文仅保留作历史记录，不再作为当前实现依据。
>
> **目标项目：** `E:\\full-stack\\console`
>
> **建议分支：** `development`（实施时沿用当前项目分支，不自动切换）
>
> **计划类型：** 独立的通用表单交互能力
>
> **核心目标：** 交付可复用的 RHF 未保存更改 Hook 与固定悬浮操作栏，并通过独立单元/组件测试验证；本版本不接入任何业务页面。
>
> **执行约束：** 本文仅定义方案。未经用户审核批准，不修改业务源码、不安装依赖、不接入业务页面、不提交 Git。

---

## 1. 背景与现状

Console 已经具备基础表单 UI 与表单状态管理依赖：

- React 19。
- React Hook Form 7。
- Zod 4。
- Shadcn 风格 Button。
- Tailwind CSS 4。
- Sonner。
- react-i18next。
- Vitest 与 Testing Library。

当前依赖中已经包含 `react-hook-form`，无需为了脏状态检测引入新的表单库或 Dirty Check 第三方依赖。

### 1.1 现有职责边界

当前项目已经明确区分：

| 层次                         | 当前职责                                                 |
| ---------------------------- | -------------------------------------------------------- |
| Feature 页面                 | 业务字段、初始数据、校验、提交、API 与反馈               |
| `src/components/ui/form.tsx` | React Hook Form Provider、Controller、字段状态和控件适配 |
| `src/components/ui/*`        | Input、Textarea、Select、Checkbox、Field 等基础 UI       |
| Shared 组件                  | 可跨 Feature 复用的通用交互 UI                           |

现有 `docs/standards/form-ui-components.md` 明确规定基础 UI 不负责业务脏状态、自动保存或提交。因此本计划不会把 Dirty State 塞进 Input、Textarea、Select、Checkbox 或 Field。

### 1.2 当前实际使用情况

已检查到：

- 登录、注册表单使用 React Hook Form。
- 修改邮箱、修改密码弹窗使用 React Hook Form。
- 个人资料页面当前昵称输入框仍是原生非受控 Input（`defaultValue`），该页面目前属于 UI 占位，没有真实保存 API。
- 项目中不能假定所有可编辑输入都已统一接入 React Hook Form。

因此，首版以 React Hook Form 为标准接入方式；现有非 RHF 页面需要在其具备真实编辑/保存需求时单独迁移或适配，不为兼容单个原生输入而另造一套状态系统。

---

## 2. 目标与非目标

### 2.1 本次目标

1. 检测表单当前值与最近一次确认基准值是否不同。
2. 修改后又恢复原值时，自动回到 Clean 状态。
3. Dirty 时在视口右下角显示固定悬浮操作栏。
4. 保存按钮调用 Feature 提供的既有保存回调，不由 Shared UI 发起 API 请求。
5. 保存成功后更新基准；保存失败时保留未保存状态。
6. 放弃更改时恢复到最近一次成功保存或初始化完成后的基准值。
7. 处理异步初始数据、重复点击保存和保存期间继续编辑等边界。
8. 提供统一的 Hook / 组件 API、国际化和测试覆盖。
9. 首版仅交付通用 Hook、悬浮栏和对应测试，不接入现有业务页面，不构造模拟业务保存闭环。

### 2.2 明确不包含

- 不实现自动保存、定时保存或草稿持久化。
- 不实现浏览器刷新、关闭标签页或路由离开拦截。
- 不新增全局确认弹窗，不改变现有 Dialog / ConfirmDialog。
- 不接入任何新的后端 API，不修改 OpenAPI、Orval、Axios 或 Query 缓存策略。
- 不把脏状态逻辑放进基础 Input、Textarea、Select、Checkbox 或 Field。
- 不重写全部现有表单，不把登录、注册、修改密码等提交型表单一律加入悬浮保存栏。
- 不在首版支持同一页面多个独立编辑表单同时竞争同一个悬浮操作栏。
- 不在首版迁移或接入任何业务页面；登录、注册、修改邮箱/密码弹窗及个人资料页均不接入。
- 不引入 Redux、Zustand 或新的表单状态库。

---

## 3. 核心概念与状态定义

### 3.1 Clean 与 Dirty

以 React Hook Form 的 `formState.isDirty` 作为 RHF 表单的主要脏状态来源。

| 状态        | 定义                            | 悬浮操作栏                                                |
| ----------- | ------------------------------- | --------------------------------------------------------- |
| Clean       | 当前表单值与 RHF 默认值基准一致 | 隐藏                                                      |
| Dirty       | 当前表单值相对基准存在变化      | 显示                                                      |
| Saving      | 正在执行保存回调                | 保持显示；Loading/禁用表现按第 14.2 节第 2 项确认结果执行 |
| Save Failed | 保存回调失败                    | 保持显示，允许重试                                        |

`dirtyFields` 可用于未来展示字段级提示或诊断，但首版是否显示操作栏只看整体 `isDirty`，不自行维护第二份字段脏状态。

### 3.2 初始基准

基准值必须来自真实表单初始数据，而不是组件首次渲染时随意读取某个尚未加载完成的空对象。

- 同步初始数据：通过 `useForm({ defaultValues })` 建立基准。
- 异步加载数据：加载成功后由 Feature 调用 `form.reset(loadedValues)`，将其设为新基准。
- 数据切换到另一个编辑对象：在明确切换记录时重置表单及基准，避免把上一条记录的 Dirty 状态带入下一条记录。
- 不得在每次渲染时调用 reset，否则用户输入会被覆盖。

### 3.3 Clean 状态的恢复

当用户将值改回基准值时，RHF 应重新计算为 `isDirty === false`，悬浮栏自动隐藏。不能仅以“用户是否触发过 onChange”判断脏状态。

---

## 4. 推荐架构

首版采用「RHF 状态 Hook + 独立悬浮 UI + Feature 负责业务提交」的三层结构。

```text
Feature 页面
  ├─ useForm()：表单值、校验、isDirty、reset
  ├─ useUnsavedChanges()：统一保存/放弃行为
  └─ UnsavedChangesBar：固定悬浮操作 UI
          |
          ├─ 保存按钮 -> Feature 提供的 onSave(values)
          └─ 放弃按钮 -> 恢复最近一次确认的表单基准

React Hook Form
  ├─ isDirty
  ├─ getValues()
  ├─ reset()
  └─ formState.isSubmitting（如由 RHF handleSubmit 管理）
```

### 4.1 目录建议

建议新增：

```text
src/
├── hooks/
│   └── use-unsaved-changes.ts
└── components/
    └── shared/
        └── unsaved-changes/
            ├── unsaved-changes-bar.tsx
            └── index.ts
```

说明：

- `src/hooks/use-unsaved-changes.ts`：项目级可复用 Hook，依赖 React Hook Form 的公开 API，不依赖任何 Feature。
- `src/components/shared/unsaved-changes/unsaved-changes-bar.tsx`：只负责悬浮操作栏外观、按钮，以及按第 14.2 节第 2 项确认结果实现的 Loading/禁用表现。
- `index.ts`：Shared 组件公共出口，具体导出遵守项目模块边界规范。
- 暂不新增全局 Provider、Context 或 ConsoleShell 状态注册中心。首版由页面在自己的表单范围内组合 Hook 与 Bar，避免为了单表单能力引入全局注册系统。

如果后续出现同一页面多个可编辑表单、跨页面编辑或多表单汇总需求，再单独评估注册中心，不在首版预埋复杂架构。

### 4.2 依赖方向

```text
Feature 页面
  ├── hooks/use-unsaved-changes
  └── components/shared/unsaved-changes

Shared Hook / Shared UI
  └── 不得依赖 Feature、业务 Schema、API 或领域模型
```

Hook 可以接收 RHF 的表单方法和类型参数；Shared UI 不直接读取 RHF Context，也不调用 API。

---

## 5. Hook API 设计

建议提供泛型 Hook，绑定一个 RHF 表单实例。类型设计必须区分表单字段原始值与 Resolver 转换后的提交值，不能假定二者始终相同。

候选使用方式：

```tsx
const form = useForm<FormValues>({
  defaultValues: initialValues,
})

const unsavedChanges = useUnsavedChanges({
  form,
  onSave: async (values) => {
    await persistForm(values)
  },
})

return (
  <>
    <form onSubmit={form.handleSubmit(unsavedChanges.onValid)}>
      {/* fields */}
    </form>

    <UnsavedChangesBar
      visible={unsavedChanges.isDirty && !dialogOpen}
      saving={unsavedChanges.isSaving}
      onSave={unsavedChanges.saveCurrent}
      onDiscard={unsavedChanges.discard}
    />
  </>
)
```

以上是 API 方向示意，正式实施前应结合 TypeScript 类型约束确定最终签名。

示例中的 `saving` 直接映射第 14.2 节第 2 项确认的 RHF `formState.isSubmitting`；Hook 暴露 `isSaving` 供悬浮栏展示 Loading 与禁用状态。

`UnsavedChangesBar` 本身不探测 Dialog 状态。`visible` 是调用方控制的显示开关；按第 14.2 节第 4 项确认结果，Dialog/Modal 打开时由调用方传入 `visible={unsavedChanges.isDirty && !dialogOpen}`。组件始终只按 `visible` 渲染，不读取全局 Dialog 状态，也不引入 Dialog Context。

### 5.1 类型与建议输入

Hook 类型应兼容 RHF 的 `UseFormReturn<TFieldValues, TContext, TTransformedValues>` 形式：

- `TFieldValues`：表单内部字段值类型，也是 `getValues()`、`reset()` 和默认值基准使用的类型。
- `TTransformedValues`：Resolver 校验成功后交给业务保存回调的类型；未使用转换时可与 `TFieldValues` 相同。
- `TContext`：沿用 RHF 表单上下文类型；首版不额外维护自己的 Context。

`onSave` 接收 `TTransformedValues`，而保存快照和 Dirty 基准必须使用 `TFieldValues`。禁止把经过 Zod 转换的提交结果直接传给 `reset()`，除非类型明确证明二者相同。

| 参数     | 类型方向                                                        | 说明                                    |
| -------- | --------------------------------------------------------------- | --------------------------------------- |
| `form`   | RHF `UseFormReturn<TFieldValues, TContext, TTransformedValues>` | 当前表单实例                            |
| `onSave` | `(values: TTransformedValues) => Promise<void>`                 | Feature 提供的保存动作；失败必须 reject |

首版不建议把 `isDirty`、`dirtyFields`、`reset` 等状态再作为外部参数传入，避免调用方传入互相矛盾的状态。

### 5.2 保存回调契约

页面与 Hook 必须采用统一、不可含糊的失败表达方式：

- 成功：`onSave` 正常完成（`Promise<void>` resolve）。
- 失败：`onSave` 必须 reject；不得捕获错误后只显示 Toast 却正常结束，否则 Hook 会误判为保存成功。
- 页面负责将 API 错误转换为用户可见反馈；Hook 不吞掉异常，也不自行伪造成功提示。

首版统一采用 `Promise<void>` + reject 表达失败，不额外引入结果联合类型，避免同一 Hook 存在两套成功/失败语义。

### 5.3 建议输出

| 返回值        | 说明                                                                   |
| ------------- | ---------------------------------------------------------------------- |
| `isDirty`     | 当前是否存在未保存修改                                                 |
| `isSaving`    | 直接映射 RHF `formState.isSubmitting`；内部 `ref` 仅作同步并发锁       |
| `onValid`     | 交给 `form.handleSubmit` 的校验成功处理函数，内部调用唯一保存实现      |
| `saveCurrent` | 悬浮栏调用入口，内部通过 `form.handleSubmit(onValid)()` 触发相同校验链 |
| `discard`     | 恢复最近一次基准值                                                     |

表单原生提交通过 `form.handleSubmit(onValid)` 进入保存流程；悬浮栏通过 `saveCurrent` 调用同一个 `form.handleSubmit(onValid)()`。二者必须汇入同一个内部保存实现，不能复制保存逻辑、重复请求或绕过校验。

### 5.4 校验要求

- 悬浮栏点击保存必须执行 RHF 校验。
- 校验失败时不得调用 `onSave`。
- 校验错误应继续由现有 Form / Field 错误展示体系处理。
- 通过校验后，分别捕获表单原始值快照 `submittedFieldValues`（用于基准与并发编辑处理）以及 Resolver 输出的提交值（传给 `onSave`）。
- 保存回调 Promise reject 时，保留 Dirty 状态并允许重试。
- 防止同一表单重复并发提交。
- RHF 的 `formState.isDirty` 必须通过 Hook 内实际订阅来读取，不能只在某次渲染中解构一个未订阅或过期的快照；实现时应按 RHF 官方订阅语义使用 `formState` / `useFormState`。

---

## 6. 保存、放弃与基准更新规则

### 6.1 保存成功

1. 通过 RHF 校验。
2. 在调用保存回调前，捕获当前表单原始值快照 `submittedFieldValues`；Resolver 输出的提交数据单独传递给 `onSave`。
3. 执行 Feature 的 `onSave(transformedValues)`。
4. 只有保存回调按约定明确成功后，才将 `submittedFieldValues` 设为新的确认基准。
5. 如果保存期间用户没有继续编辑，表单进入 Clean，悬浮栏隐藏。
6. 如果保存期间用户又编辑了字段，必须保留这些后续编辑，并继续显示 Dirty。

### 6.2 保存失败

- 不更新默认值基准。
- 不调用会清除 Dirty 状态的 reset。
- 保留当前用户输入。
- 保存按钮恢复可用，允许再次提交。
- 失败提示由 Feature 的既有错误处理负责；Hook 不擅自吞掉错误或伪造成功 Toast。
- Feature 不得在 `onSave` 内捕获失败后正常返回；若需要在页面层捕获并显示反馈，处理后必须重新抛出原错误。

### 6.3 保存期间继续编辑（重点）

不能在异步保存结束后直接执行 `form.reset()`，否则可能把保存开始后用户新输入的内容覆盖掉。

推荐处理原则：

- 保存前捕获表单原始值快照 `submittedFieldValues`；不要使用 Resolver 转换后的业务提交对象作为 RHF 默认值。
- 保存成功后先把 `submittedFieldValues` 设为新的默认基准。
- 再读取当前表单原始值 `currentFieldValues`。
- 若当前值与提交快照不同，则在保留新默认基准的前提下恢复当前值，并让 RHF 重新计算 Dirty。
- 可评估使用 `reset(submittedFieldValues)` 后配合 `reset(currentFieldValues, { keepDefaultValues: true })` 的 RHF 语义；实施时必须通过测试验证，而不能仅依赖 API 名称推断。还必须验证该操作对 errors、touchedFields、isSubmitted、submitCount、isSubmitting 等状态的影响。具体保留或清理策略以第 14.2 节用户确认结果为准。
- 比较和快照必须正确处理嵌套对象、数组、日期等项目实际使用的字段类型；不得用 `JSON.stringify` 作为通用深比较方案（例如键顺序、特殊值和非 JSON 类型会造成问题）。优先使用 RHF 对默认值/脏状态的机制，只有确有必要时才引入经过测试的比较策略。
- 对于保存服务端会规范化字段值的情况，首版要求 Feature 的保存回调只返回成功/失败，不自动推断服务端规范化后的新表单值。若未来需要服务端返回规范化数据，再扩展 `onSave` 返回值及基准合并策略。

### 6.4 放弃更改

- 放弃操作在用户确认交互方案后，按选定方式恢复最近一次已确认的基准值。
- 放弃后 Dirty 变为 false，悬浮栏隐藏。
- 放弃不调用 API，不显示“保存成功”。
- 是否需要二次确认尚未由用户决定，列为实施前待确认项；不得把“无需确认”写成既定产品决策。首版实现前应由用户明确选择直接放弃或复用现有 `ConfirmDialog`。

### 6.5 首版编辑对象范围

- 首版 Hook 绑定单个 RHF 表单实例，不提供 `recordKey`、请求代次或多记录并发切换管理。
- 本版本没有业务页面接入，因此不实现也不测试“保存 A 期间切换到 B”的业务场景。
- 将来业务页面确实需要在同一组件生命周期内切换编辑对象时，页面必须在对象切换时调用 `form.reset(newValues)` 建立新基准；届时另行设计请求竞态保护并补充对应测试。
- Hook 卸载后不得继续订阅或更新已卸载表单的 UI 状态；异步回调只更新仍然有效的 Hook 状态。

---

## 7. 悬浮操作栏 UI 规范

### 7.1 位置

采用固定定位，锚定浏览器视口右下角，不随页面滚动：

```css
position: fixed;
right: 24px;
bottom: 24px;
z-index: 40;
```

具体 Tailwind 类以项目现有写法为准。悬浮栏使用低于 Dialog 内容层级的 `z-40`，不得覆盖 `z-50` Dialog。若第 14.2 节第 4 项最终确认 Dialog/Modal 打开时隐藏悬浮栏，则由调用方通过 `visible` 控制隐藏，避免背景页面操作与弹窗交互冲突；未确认前不把隐藏行为作为组件硬性要求。还需核对 Sonner Toaster 与 Sidebar 层级，确保 Toast 不被悬浮栏遮挡。

### 7.2 组成

建议从简，只包含：

- 一句未保存更改提示（如「存在未保存的更改」）。
- 「放弃更改」普通次要/outline 按钮。
- 「保存更改」普通主按钮。

不新增彩色 Badge，不引入新的按钮风格，不设计复杂卡片。直接复用 `#/components/ui/button` 的 `Button` 与项目主题 Token。

### 7.3 状态表现

| 状态        | 表现                                                                   |
| ----------- | ---------------------------------------------------------------------- |
| Clean       | 不渲染或隐藏操作栏                                                     |
| Dirty       | 显示提示、放弃和保存按钮                                               |
| Saving      | 按第 14.2 节第 2 项确认的状态来源与并发策略决定 Loading/禁用表现       |
| Save Failed | 按第 14.2 节第 2 项确认的状态方案结束 Loading；保留操作栏和 Dirty 状态 |
| Discard     | 恢复基准，操作栏隐藏                                                   |

不在首版加入自动消失动画、拖动、折叠、手动关闭或多种布局变体。

### 7.4 响应式与安全区域

- 桌面端右下角留出合理边距。
- 小屏幕下允许操作栏收缩或接近全宽，避免两个按钮挤压。
- 考虑移动端 `env(safe-area-inset-bottom)` 与 `env(safe-area-inset-right)`。
- 不能遮挡页面主要操作；首版不做全局内容区自动预留高度，因为悬浮栏仅在 Dirty 时出现且固定在视口层。

### 7.5 无障碍

- 使用真实 Button 元素。
- 若第 14.2 节第 2 项最终确认采用 Loading 表现，则保存中提供可读的 Loading 状态。
- 不仅依靠颜色传达未保存状态。
- 保持键盘可聚焦和清晰的 focus-visible 样式。
- 操作栏出现时不强制抢夺焦点，不使用 Dialog 模态语义。

---

## 8. 与 Console 页面和路由的集成边界

- 不把悬浮栏直接放入 ConsoleShell 并假定所有页面都存在同一个表单。
- 不在 ConsolePage 里创建全局 Dirty Store。
- 不自动拦截 TanStack Router 导航。
- 页面卸载时 Hook 随页面生命周期销毁，不保留过期的表单引用。
- 若未来产品明确要求离开页面时提醒，再独立设计 Router Blocker / 浏览器 beforeunload 行为，并处理刷新、返回、外链和多表单场景。

这样既能实现视口右下角悬浮，也不会把页面业务状态提升成不必要的全局状态。

---

## 9. 国际化

新增文案必须同时更新：

- `src/integrations/i18n/locales/zh-CN.json`
- `src/integrations/i18n/locales/en.json`

建议键名方向：

```json
{
  "form": {
    "unsavedChanges": {
      "message": "存在未保存的更改",
      "discard": "放弃更改",
      "save": "保存更改",
      "saving": "正在保存..."
    }
  }
}
```

英文资源提供语义一致的对应翻译。最终键名应先检查现有命名空间，避免重复定义。

Shared 悬浮栏直接从 `react-i18next` 导入并使用 `useTranslation` 获取文案；不得从 `#/integrations/i18n/...` 导入，以遵守 `components/shared -> integrations` 的架构依赖限制。基础 Shared 组件不硬编码中文或英文。

---

## 10. 测试计划

采用 Vitest + Testing Library，重点验证用户可观察行为和 RHF 状态语义。

### 10.1 Hook 单元/集成测试

必须使用真实 RHF `useForm` / `handleSubmit` 流程测试 Hook 行为，而不是只 mock `formState`。至少覆盖：

| 场景                             | 预期                                                                 |
| -------------------------------- | -------------------------------------------------------------------- |
| 初始数据未变化                   | `isDirty=false`                                                      |
| 修改一个字段                     | `isDirty=true`                                                       |
| 修改后恢复原值                   | `isDirty=false`                                                      |
| 异步数据加载后 reset             | 新数据成为 Dirty 基准                                                |
| 放弃更改                         | 恢复最近一次基准                                                     |
| 校验失败                         | 不调用保存回调                                                       |
| 保存成功                         | 提交快照成为新基准                                                   |
| 保存失败                         | 保留输入与 Dirty                                                     |
| 保存期间重复点击                 | 只执行一次保存                                                       |
| **保存期间继续编辑其他字段**     | 保存成功后，提交快照成为新基准；请求期间新增的编辑仍保留且保持 Dirty |
| **保存期间修改后又改回提交快照** | 保存成功后正确进入 Clean，不残留错误 Dirty                           |
| **Resolver 转换字段值**          | `onSave` 收到转换后的值；reset/基准使用原始 `TFieldValues`           |
| 保存成功后的 RHF 状态策略        | 按用户最终确认的 reset 状态策略验证 errors/touched/submit 状态       |
| 组件卸载后保存 Promise 才完成    | 不更新已卸载 Hook 的 UI 状态                                         |

保存期间继续编辑测试必须通过延迟 resolve 的 `onSave` 构造真实时序：先触发保存并捕获提交快照，再在 Promise 未完成时修改字段，最后 resolve 并断言值与 Dirty 状态。Resolver 测试应使用输入/输出类型确实不同的 Schema（例如字符串输入经 Resolver 转为数字输出），分别断言 `onSave` 参数和 RHF 默认值/当前值，不能只测试两者类型相同的普通表单。

### 10.2 悬浮组件测试

| 场景                                    | 预期                                                         |
| --------------------------------------- | ------------------------------------------------------------ |
| `visible=false`                         | 不显示                                                       |
| `visible=true`                          | 显示提示及两个按钮                                           |
| 调用方传入 Dirty 且 Dialog 未打开的状态 | 通过 `visible` 显示操作栏                                    |
| 若确认 Dialog 打开时隐藏                | 调用方传入 `visible=false`，操作栏隐藏；未确认时不要求此行为 |
| 点击保存                                | 调用 `onSave`                                                |
| 点击放弃                                | 调用 `onDiscard`                                             |
| Saving                                  | Loading/禁用及防重复触发表现按第 14.2 节第 2 项确认结果验证  |
| 键盘操作                                | 按钮可正常聚焦和触发                                         |

### 10.3 质量检查

实施完成后按项目既有流程执行：

1. 对新增 Hook 和 Shared UI 编写测试。
2. 对 i18n 中英文键进行一致性验证。
3. 执行 `pnpm format:check`。
4. 执行 `pnpm lint`。
5. 执行 `pnpm typecheck`。
6. 执行 `pnpm test`。
7. 执行 `pnpm api:check`（确认本次未影响生成 API）。
8. 执行 `pnpm build`。
9. 检查 `git diff`，确认没有修改计划外文件。

---

## 11. 实施阶段

### Phase 0：实施前复核

- [ ] 复核当前 RHF 版本的 `isDirty`、`isSubmitting`、`reset`、`keepDefaultValues` 行为。
- [ ] 复核项目 Hooks、Shared 组件和 i18n 的实际目录/导出规范。
- [x] 确认首版不接入业务页面，只交付 Hook、悬浮栏和测试。
- [ ] 明确首版只支持 RHF 管理的表单。
- [x] 确认放弃更改是否需要二次确认：复用 `ConfirmDialog` 二次确认。
- [x] 确认 Saving UI 状态来源及并发锁策略：RHF `formState.isSubmitting` + 内部 ref 并发锁。
- [x] 确认保存成功后的 RHF 状态重置策略：清除 `errors`、`touchedFields`、`isSubmitted`、`submitCount`。
- [x] 确认 Dialog 打开时是否隐藏悬浮栏：隐藏，由调用方通过 `visible={isDirty && !dialogOpen}` 控制。

### Phase 1：实现 Dirty State Hook

- [ ] 新增泛型 `useUnsavedChanges`。
- [ ] 连接 RHF 的 `isDirty`、`getValues`、`reset` 和校验提交流程；Saving 直接映射 `formState.isSubmitting`。
- [ ] 使用内部 `ref` 作为同步并发锁，不维护第二份 Saving React 状态。
- [ ] 实现保存快照、成功更新基准、失败保留状态。
- [ ] 实现放弃更改（按 Phase 0 确认的交互执行）。
- [ ] 处理保存期间继续编辑及重复提交。
- [ ] 区分 `TFieldValues` 与 `TTransformedValues`，确保保存快照与 reset 基准使用原始字段值。
- [ ] 统一采用 `Promise<void>` 正常完成表示成功、reject 表示失败的保存回调契约。
- [ ] 保存成功后清除 `errors`、`touchedFields`、`isSubmitted`、`submitCount`，并保留保存期间新增的字段值。
- [ ] 编写 Hook 测试，覆盖上述状态与边界。

**交付：** 独立 Hook，可在测试中验证完整生命周期。

### Phase 2：实现悬浮 UI

- [ ] 新增 `UnsavedChangesBar`。
- [ ] 复用现有 Button。
- [ ] 实现固定右下角定位、响应式布局与安全区域。
- [ ] 使用 Hook 暴露的 `isSaving`（映射 `formState.isSubmitting`）展示 Loading。
- [ ] Dialog 打开时由调用方通过 `visible={isDirty && !dialogOpen}` 控制悬浮栏；组件不自行探测 Dialog。
- [ ] 实现无障碍属性。
- [ ] 增加中英文翻译（Shared 组件直接使用 `react-i18next` 的 `useTranslation`）。
- [ ] 编写组件测试，覆盖 `visible` 显示/隐藏、Saving、键盘操作；Dialog 组合状态由调用方测试 `visible` 计算。

**交付：** 与业务无关的可复用悬浮操作栏。

### Phase 3：质量验收与文档

- [ ] 完成 Hook 与悬浮栏的单元/组件测试。
- [ ] 验证中英文翻译键一致性。
- [ ] 完成格式、类型检查、Lint、测试和构建。
- [ ] 更新相关组件规范或新增 Dirty State 规范。
- [ ] 复核 Git diff 和工作区状态，确认没有业务页面或后端文件变更。
- [ ] 向用户汇报交付范围、测试结果和遗留事项。

**交付：** 可复用 Hook、悬浮 UI、自动化测试及维护文档；没有业务页面集成。

---

## 12. 风险与控制

| 风险                          | 控制措施                                                 |
| ----------------------------- | -------------------------------------------------------- |
| 把 Dirty 逻辑塞进基础 Input   | Hook 绑定表单实例，基础控件保持纯 UI                     |
| 保存失败却清除脏状态          | 仅在保存 Promise 成功后更新基准                          |
| 保存时覆盖用户新输入          | 捕获提交快照，保存后恢复并重新计算后续编辑               |
| Resolver 转换值被误用作默认值 | 分离原始字段值与转换后的提交值，只有原始值参与 RHF reset |
| 保存回调吞掉异常              | 契约要求 reject 表示失败；Hook 不将失败误判为成功        |
| 异步初始数据误判 Dirty        | 加载完成后由表单所有者调用 reset 建立基准                |
| 同一页面多个表单互相覆盖      | 首版限制一个主要编辑表单，不做全局注册中心               |
| 保存按钮绕过 Schema 校验      | 统一通过 RHF handleSubmit                                |
| Shared UI 依赖业务 API        | 保存回调由调用方注入，UI 不请求 API                      |
| 移动端遮挡或层级冲突          | 检查安全区域、Sidebar、Dialog 和 Toaster 层级            |
| 首版范围膨胀到业务接入        | 明确本版本不接入业务页面，业务集成另立后续任务           |

---

## 13. 验收标准

本版本不接入业务页面，因此验收以 Hook 单元/集成测试和悬浮组件测试为准；不要求真人在业务页面看到实际悬浮栏，也不包含业务页面端到端验收。

- [ ] Hook 测试验证初始 Clean、修改后 Dirty、恢复原值后 Clean。
- [ ] Hook 测试验证放弃更改恢复最近一次基准。
- [ ] Hook 测试验证保存成功更新基准、保存失败保留输入与 Dirty。
- [ ] Hook 测试验证保存期间继续编辑不会被覆盖，且按提交快照正确计算后续 Dirty。
- [ ] Hook 测试验证 Resolver 转换值传给 `onSave`，原始 `TFieldValues` 用于保存快照和 reset 基准。
- [ ] Hook 测试验证校验失败不调用保存回调、重复触发不会并发保存。
- [ ] RHF reset 状态副作用按已确认策略（清除 `errors`、`touchedFields`、`isSubmitted`、`submitCount`）测试。
- [ ] 组件测试验证 `visible=false` 不渲染、`visible=true` 显示操作栏。
- [ ] 组件测试验证保存、放弃回调和键盘可访问性；Saving 的 Loading/禁用表现按 `isSubmitting` 映射验证。
- [ ] Dialog 打开时调用方通过 `visible={isDirty && !dialogOpen}` 控制悬浮栏，并对该状态组合编写测试；组件本身不负责检测 Dialog。
- [ ] UI 复用项目 Button，不引入新的按钮风格。
- [ ] Shared UI 不依赖 Feature 或 API，翻译直接使用 `react-i18next`。
- [ ] 中文与英文翻译完整。
- [ ] 测试、类型检查、Lint 和构建通过。
- [ ] 本版本只交付 Hook、Shared 悬浮 UI、i18n、测试和文档，不接入业务页面或后端。

---

## 14. 已确认决策与实施前待确认项

### 14.1 已确认决策

1. **首版交付范围：** 只交付通用 `useUnsavedChanges` Hook、`UnsavedChangesBar` 组件及对应测试，不接入任何业务页面。
2. **表单范围：** 首版仅支持 React Hook Form 管理的表单；原生非受控表单不自动兼容。
3. **页面表单数量：** 首版设计按一个页面一个主要编辑表单，不建设全局多表单注册中心。
4. **导航保护：** 本次只实现视口右下角保存/放弃操作栏，不做刷新、关闭页面和路由离开提醒。
5. **业务范围排除：** 登录、注册、修改邮箱/密码弹窗和个人资料页均不接入；不使用本地模拟保存回调制造业务闭环。

### 14.2 实施前决策（已确认）

以下四项已由用户确认，Phase 1/2 按确认结果实施：

1. **放弃更改的交互：** 复用现有 `ConfirmDialog` 二次确认；用户确认后才执行 `discard`。
2. **保存状态来源：** 以 RHF `formState.isSubmitting` 作为 UI Loading 的唯一状态；Hook 仅使用内部 `ref` 作为同步并发锁，不维护第二份 Saving React 状态。
3. **保存成功后的 RHF 状态策略：** 清除 `errors`、`touchedFields`、`isSubmitted` 和 `submitCount`；同时保留保存期间用户继续编辑的字段值，并在新基准下重新计算 Dirty。
4. **Dialog 显示期间：** Dialog/Modal 打开时隐藏悬浮栏；由调用方维护 `dialogOpen` 并通过 `visible={isDirty && !dialogOpen}` 控制。`UnsavedChangesBar` 只按 `visible` 渲染，不探测 Dialog 状态，也不依赖全局 Dialog Context。

以上决策已在 Phase 1/2 开始前确认，并同步体现在实施任务与验收标准中。当前版本不包含业务页面集成阶段。

---

**计划状态：v1.5 已批准实施，Phase 0 四项决策已确认。当前版本不包含业务页面集成。**
