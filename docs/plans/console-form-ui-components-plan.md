# Console 通用表单 UI 组件体系设计与落地计划

> **计划版本：** v1.1
> **状态：** Phase 0–2 已实施并通过完整检查；Phase 3 表单适配兼容性审查与 Phase 4 文档验收待进行。
> **目标项目：** `E:\full-stack\console`
> **计划范围：** 通用表单 UI 基础组件、字段布局组合、现有表单适配边界与组件测试。
> **明确不包含：** 业务表单页面、业务 Schema、API 请求、提交流程、自动保存、脏状态管理、业务级校验规则。
> **设计参考：** Console 现有 Shadcn UI 与主题 Token；`shadcn-admin`、`NextJs_Blog-master` 中可复用的表单布局经验。
> **执行约束：** 按已批准范围分阶段实施。未经单独确认，不安装依赖、不迁移业务页面、不提交 Git。

---

## 1. 背景与现状

Console 已经具备一部分表单基础，但控件和字段布局尚未形成统一、独立的 UI 体系。

当前已确认：

- `src/components/ui/input.tsx`：已有通用 Input，负责原生 input 的样式与属性透传。
- `src/components/ui/label.tsx`：已有基于 `@radix-ui/react-label` 的 Label。
- `src/components/ui/form.tsx`：已有 Shadcn 风格 Form 组合，但内部使用 `react-hook-form` 的 `FormProvider`、`Controller`、`useFormContext` 和 `useFormState`，属于表单状态适配层，并非纯 UI 层。
- 登录、注册页面正在使用 `Form`、`FormField`、`FormItem`、`FormLabel`、`FormControl` 和 `Input`。
- 当前 `components/ui` 尚未发现独立的 Textarea、Select、Checkbox、RadioGroup、Switch、Field 组件文件。
- 当前依赖已包含 React Hook Form、Zod、Radix Label、Radix Slot 等；Select、Checkbox、RadioGroup、Switch 对应的 Radix 独立包尚未列入 Console 的直接依赖。

因此，本次工作不是从零创建表单，而是把已有控件、字段布局和状态适配之间的职责边界梳理清楚，再补齐真正需要的通用能力。

## 2. 建设目标

建立一套可被不同 Feature 复用的通用表单 UI 基础设施：

1. 统一输入控件的视觉表现、尺寸、间距、焦点和禁用状态。
2. 提供通用字段布局能力，让 Label、Control、Description、Error 等元素有稳定的组合方式。
3. 保留原生 HTML 表单语义、键盘交互和可访问性关联。
4. 基础 UI 不依赖 React Hook Form、Zod、Feature、API 或业务领域类型。
5. 现有 React Hook Form 集成继续可用，并通过适配层复用通用 UI。
6. 组件 API 简洁、可组合，不以大量布尔 Props 预设业务场景。
7. 使用 Console 已有的 Tailwind CSS 4、Shadcn 组件组织方式和 CSS Theme Tokens。

## 3. 职责边界与分层

本次采用四层结构，明确区分基础控件、字段布局、表单状态适配和业务逻辑。

```text
业务页面 / Feature（Schema、校验、提交、API）
       |
       +-----------------------------+
       |                             |
       v                             v
通用字段布局                      RHF 表单状态适配
Field / FieldDescription          Form / FormField
FieldError / FieldGroup           FormItem / FormControl
       |                             |
       +--------------+--------------+
                      |
                      v
                基础表单控件
                 Input / Label / Textarea
```

### 3.1 基础表单控件

负责控件自身的外观、尺寸、状态样式、原生属性透传和控件本身必要的交互。

不得负责字段校验、表单提交、API 请求、业务默认值或业务状态。

### 3.2 字段布局组件

负责字段内容的结构、间距和分组。首版 Field 是纯布局容器，不自动识别子组件、不创建字段 Context，也不自动生成或注入 ARIA 关联。

字段布局组件不得读取 React Hook Form Context，不得决定错误文案，也不得自动执行校验。

### 3.3 表单状态适配层

现有 `src/components/ui/form.tsx` 继续承担 React Hook Form 适配职责。

它可以读取字段错误状态并将状态传递给通用字段布局和基础控件，但不应让基础字段组件反向依赖 React Hook Form。

### 3.4 Feature 业务层

Feature 负责 Schema、字段名称、业务校验、默认值、提交状态、请求和成功/失败处理。以上逻辑不进入 `components/ui`。

## 4. 组件范围与候选 API

以下是本轮已确认的首批范围。优先复用现有组件，不为追求组件数量而机械封装。

### 4.1 首批基础控件

| 控件       | 当前状态       | 计划                                                  |
| ---------- | -------------- | ----------------------------------------------------- |
| Input      | 已存在         | 保留现有公开 API，检查并统一状态样式                  |
| Label      | 已存在         | 保留现有实现，检查与 Field 的语义关联                 |
| Textarea   | 未发现         | 评估并补齐多行文本控件                                |
| Select     | 未发现         | 暂不纳入首批；出现真实需求时单独评估原生与 Radix 方案 |
| Checkbox   | 未发现         | 暂不纳入首批；按实际需求评估                          |
| RadioGroup | 未发现         | 暂不纳入首批；按实际需求评估                          |
| Switch     | 未发现         | 暂不纳入首批；按实际需求评估                          |
| 其他控件   | 未发现或未核实 | 暂不扩张范围，出现真实复用需求再纳入                  |

原则：

- Input 和 Label 是兼容性优先项，不随意重命名或破坏现有调用。
- Textarea 纳入首批，使用原生 textarea，不新增依赖。
- 首批只处理 Input、Label、Textarea 和字段布局组件。
- Select、Checkbox、RadioGroup、Switch 明确延后，不进入本轮实现；出现实际页面需求后再独立评估交互、无障碍和依赖成本。
- 不因为参考项目中存在某个控件，就要求 Console 一次性照搬。
- 原生 HTML 控件与 Radix 控件的选择必须在计划确认后、实施前明确，不在未评估时引入新依赖。

### 4.2 字段布局组件

首版采用显式、轻量的组合式 API：

| 组件                | 职责                                                              |
| ------------------- | ----------------------------------------------------------------- |
| Field               | 单个字段的布局容器，不承担字段状态或自动关联                      |
| FieldLabel          | 首版不新增；直接复用现有 Label                                    |
| FieldDescription    | 字段辅助说明                                                      |
| FieldError          | 字段错误信息的展示容器，不负责校验                                |
| FieldGroup          | 多个 Field 的分组与统一间距                                       |
| FieldLegend（可选） | 仅当需要语义化字段组标题时评估，可使用原生 fieldset / legend 方案 |

候选组合示例：

```tsx
<Field>
  <Label htmlFor="display-name">显示名称</Label>
  <Input id="display-name" name="displayName" />
  <FieldDescription>此名称会显示在公开资料中。</FieldDescription>
</Field>
```

带错误状态的组合示例：

```tsx
<Field>
  <Label htmlFor="email">邮箱</Label>
  <Input id="email" aria-invalid="true" aria-describedby="email-error" />
  <FieldError id="email-error">请输入有效的邮箱地址。</FieldError>
</Field>
```

说明：

- 示例说明由调用方显式建立 Label、Control、Description 和 Error 的关联。
- Field 只负责布局，不通过 Context、Slot 或子组件扫描自动推断控件。
- 首版不新增 FieldLabel，直接复用现有 Label。
- 调用方负责为控件提供 id、aria-invalid 和 aria-describedby；FieldError 只负责错误内容的呈现，不自动修改兄弟控件属性。
- 错误状态不得只依靠红色文字传达。
- Field 不应强制要求必须同时存在 Label、Description 或 Error。
- FieldGroup 只负责字段集合的布局，不负责数据分组或业务步骤。

## 5. 视觉规范方向

本次视觉统一遵循 Console 现有主题，不另起一套颜色变量。

### 5.1 基础视觉

- 使用 `--background`、`--foreground`、`--muted-foreground`、`--border`、`--input`、`--ring`、`--destructive` 等现有主题 Token。
- 控件边框、背景、圆角、文字、placeholder、阴影和焦点环保持一致。
- Input、Textarea、Select 等同类控件保持统一高度/内边距基线；多行控件允许自然增高。
- 不在组件内写死浅色或深色专用颜色，除非确实属于主题 Token 的使用方式。
- 不通过全局 CSS 选择器覆盖所有 input/select/textarea 的视觉；控件样式应由各自组件维护。

### 5.2 状态矩阵

| 状态          | 视觉与语义要求                                                                            |
| ------------- | ----------------------------------------------------------------------------------------- |
| Default       | 正常边框、背景、文本与 placeholder                                                        |
| Hover         | 仅对可交互且未禁用控件提供克制反馈                                                        |
| Focus-visible | 清晰且统一的键盘焦点边框/焦点环                                                           |
| Disabled      | 视觉弱化、不可交互，原生 disabled 语义保留                                                |
| Readonly      | 保持可读性，与 Disabled 区分，不伪装成不可访问控件                                        |
| Invalid       | 错误边框/文本反馈，同时设置 aria-invalid                                                  |
| Required      | 使用原生 required 或明确语义；必填标记由调用方或 Field API 决定，不擅自为所有字段添加星号 |
| Description   | 使用 muted-foreground 等辅助文字样式                                                      |
| Error         | 使用 destructive Token，并与对应控件通过 aria-describedby 关联                            |

### 5.3 响应式与移动端

- 保留 Console 当前移动端输入字体大小策略，避免 iOS 自动缩放问题。
- Field 默认纵向排列；如确有横向字段布局需求，再通过明确的 orientation API 或组合 class 扩展。
- 不以 viewport 宽度在组件内部写入 React 状态；优先 CSS / Tailwind 响应式布局。
- 不设置固定字段宽度，让调用页面控制整体宽度。

### 5.4 暗色主题

- 所有基础状态均需检查 Light / Dark 两种主题。
- Invalid、Focus、Disabled 等状态在暗色主题下也必须有足够对比度。
- 不通过复制一套暗色组件实现主题切换。

## 6. 可访问性与 HTML 语义

必须满足：

- 每个需要标签的表单控件都有可访问名称。
- Label 与控件通过 htmlFor / id 正确关联。
- 辅助说明和错误信息通过 aria-describedby 关联到对应控件。
- 错误字段使用 aria-invalid。
- Disabled 与 Readonly 保留原生语义，不以纯 CSS 模拟。
- Checkbox、RadioGroup、Switch、Select 等控件支持键盘操作和可见焦点。
- 需要分组语义时优先使用 fieldset / legend 或对应原语，不以普通 div 伪造语义。
- 不使用颜色作为唯一状态提示。
- 不把按钮嵌套在 Label 等非预期交互结构中。

## 7. 与现有 Form 的兼容策略

这是本次实施的关键约束。

### 7.1 保留现有 Form API

首版不删除、不整体重写 `src/components/ui/form.tsx`，不改变登录/注册表单的工作方式。

现有导出至少保持：

- Form
- FormField
- FormItem
- FormLabel
- FormControl
- FormDescription
- FormMessage
- useFormField

### 7.2 逐步明确职责

- `Form` / `FormField` 继续负责 React Hook Form Provider 与 Controller。
- `FormItem` 当前负责字段 Context 和 ID 生成；后续评估是否内部组合通用 Field，但不能因此改变公开行为。
- `FormLabel` 继续使用现有 Label，并从适配层取得关联 ID 与错误状态。
- `FormControl` 继续把 id、aria-describedby、aria-invalid 等状态注入控件。
- `FormDescription` / `FormMessage` 可以复用通用字段布局的视觉基础，但仍由 Form 适配层决定是否显示错误信息。
- 不要求在首轮把所有现有 Form 子组件改名为 Field 组件；避免为统一名称制造迁移成本。
- 当前 `FormControl` 的 `aria-describedby` 可能在没有实际 Description 节点时仍引用描述 ID；Phase 3 必须检查这一点，并核对调用方 ARIA 属性与适配层注入值的优先级。
- 对 `aria-describedby` 的修正必须以测试确认的问题为依据，避免无必要地改变既有认证表单行为。

### 7.3 认证表单兼容

登录与注册页面当前使用 `FormItem` + `FormLabel` + `FormControl` + `Input`。

验收必须保证：

- 页面可正常渲染。
- 输入值可正常受控更新。
- 提交、校验和 API Mutation 流程不改变。
- 标签和控件关联正确。
- 错误状态和辅助说明的 ARIA 关联正确。
- 不因新增 Field 组件导致双重 ID、重复 aria-describedby 或重复错误提示。

首轮不要求把登录/注册页面迁移到新 Field API；是否迁移留到后续独立任务。

## 8. 目录与文件规划

首选沿用 Console 现有 `src/components/ui/` 目录，不建立新的业务目录。

候选文件：

```text
src/components/ui/
├── input.tsx                 # 现有：保留并统一状态视觉
├── label.tsx                 # 现有：复用
├── form.tsx                  # 现有：保留 RHF 适配层
├── textarea.tsx              # 首批新增
└── field.tsx                 # 首批新增：Field / FieldDescription / FieldError / FieldGroup
```

约束：

- 仅创建最终确认需要的文件，不为目录完整性创建空文件。
- 不创建业务专属的通用表单模板。
- 不在 `components/shared` 中重复放置基础字段组件。
- 不为了每个子组件机械拆文件；相关的 Field 组合组件可以集中在 `field.tsx`。
- 如需增加测试，优先与源码共置，使用 `*.test.tsx`。
- 是否需要独立的 `field.test.tsx`、`input.test.tsx` 等按行为复杂度决定。

## 9. 依赖策略

当前 Console 已有：

- `react-hook-form`
- `zod`
- `@hookform/resolvers`
- `@radix-ui/react-label`
- `@radix-ui/react-slot`

当前尚未发现以下独立 Radix 包作为直接依赖：

- `@radix-ui/react-select`
- `@radix-ui/react-checkbox`
- `@radix-ui/react-radio-group`
- `@radix-ui/react-switch`

依赖原则：

1. 优先使用已有依赖与原生 HTML 能力。
2. 对需要复杂键盘行为、焦点管理或弹出层交互的控件，评估 Radix 原语是否值得引入。
3. 不为一个简单控件引入重量级依赖。
4. 不因为参考项目使用 `radix-ui` 聚合包就将其引入 Console；沿用当前独立 Radix 包的依赖管理方式。
5. 每个新增依赖都必须对应明确的组件需求，并在计划确认前说明原因。
6. 不允许仅为统一文件样式或复制参考项目而修改 lockfile。

## 10. 实施阶段

### Phase 0：设计冻结前复核（已完成）

- 复核当前所有 UI 控件、依赖、引用关系与测试。
- 确认是否存在其他目录中的 Select / Checkbox / Textarea 等实现。
- 对照参考项目，仅提取适合 Console 的视觉和 API 思路。
- 确认首批控件范围与原生 / Radix 实现选择。
- 冻结 Field API、状态表达方式与目录规划。

交付：最终组件清单与 API 决策记录。

### Phase 1：通用 Field 布局（已完成）

- 实现 Field 与必要的子组件。
- 复用现有 Label，不重复造同义组件。
- 实现字段间距、辅助说明、错误提示和组合方式；ARIA 关联由调用方显式建立。
- 添加组件行为与可访问性测试。

交付：不依赖 React Hook Form 的通用 Field UI。

### Phase 2：首批基础控件统一（已完成）

- 审查 Input / Label 当前样式。
- 实现 Textarea，并检查 Input / Label 的现有 API 与视觉状态。
- 统一 Light / Dark、Focus-visible、Disabled、Readonly、Invalid 状态；Input 与 Textarea 使用一致的 Invalid 样式。
- 本阶段不实现 Select、Checkbox、RadioGroup、Switch，不新增与首批无关的 Radix 依赖。

交付：首批基础控件及统一视觉。

### Phase 3：Form 适配与兼容性验证

- 保持现有 Form 公开 API。
- 在不改变行为的前提下复用 Field 的视觉或结构基础。
- 检查 ID、Label、Description、Error 的关联关系。
- 验证登录/注册表单无回归。
- 本阶段不强制迁移业务页面到新 API。

交付：纯 UI 层与 RHF 适配层边界清晰，现有认证流程保持正常。

### Phase 4：规范与最终验收

- 编写通用表单 UI 组件规范，记录组件职责、公开 API、视觉状态和可访问性要求。
- 运行相关组件测试。
- 运行 `pnpm check`。
- 运行 `pnpm build`。
- 检查 Git diff，确认没有业务页面、API、路由或无关配置变更。
- 输出实施报告；不自动提交 Git。

交付：组件、测试、规范和验收报告。

## 11. 测试与验收标准

### 11.1 Field 组件

- 可独立于 FormProvider 使用。
- Field 可在没有 FormProvider 的情况下独立使用。
- Label 与控件由调用方通过 htmlFor / id 关联。
- Description / Error 可选；Field 不生成 ID，也不注入 ARIA 属性。
- 错误信息与控件 aria-describedby 由调用方显式关联。
- Invalid 状态由控件原生 aria-invalid 表达。
- 多个 Field 组合时不会产生内部 ID 冲突。
- className 与原生属性扩展符合现有组件规范。

### 11.2 基础控件

- 支持预期的原生属性与受控 / 非受控使用方式。
- Focus-visible 清晰可见。
- Disabled / Readonly / Invalid 语义和视觉正确。
- Light / Dark 主题下对比度合理。
- 控件不引入无必要的全局副作用。
- 交互型控件支持键盘操作。

### 11.3 Form 兼容

- 登录与注册表单渲染和输入行为正常。
- 现有 RHF 校验、提交与错误处理不变。
- 控件关联 ID 唯一且稳定。
- 不出现重复或错误的 aria-describedby。
- 现有 Form API 不发生未经批准的破坏性变化。

### 11.4 工程质量

- 不引入 Feature 反向依赖。
- `components/ui` 不导入业务 Feature、API 或领域类型。
- 新增组件具备必要的行为测试。
- 所有项目质量命令通过。
- Git diff 仅包含本次批准范围内的文件。

## 12. 明确不做的事情

本次不做：

- 不创建用户资料、用户管理、文章编辑等具体业务表单。
- 不创建业务级 Form Builder 或动态 Schema 表单引擎。
- 不封装自动提交、自动保存、脏状态检测或离开确认。
- 不把 Zod Schema 放入 `components/ui`。
- 不让 Field 组件依赖 React Hook Form。
- 不重写登录/注册业务逻辑。
- 不迁移 Settings 页面或其他 Feature 页面。
- 不改变 Axios、Orval、TanStack Query、路由或认证架构。
- 不进行全局 CSS 大规模重构。
- 不安装与首批组件无直接关系的依赖。
- 不自动创建 Git commit、分支或推送。

## 13. 风险与控制

| 风险                          | 控制措施                                   |
| ----------------------------- | ------------------------------------------ |
| 新 Field 与旧 Form 职责重叠   | 明确纯 UI 与 RHF 适配边界，保留旧 API      |
| 新组件导致认证表单回归        | 认证表单作为兼容性验收对象                 |
| 参考项目依赖与 Console 不一致 | 以 Console 当前依赖为准，逐项评估          |
| 首批控件范围膨胀              | 只实现确认有通用价值的控件                 |
| ARIA 属性重复或冲突           | 为每个控件建立单一 ID / 描述关联来源       |
| 样式覆盖影响其他页面          | 样式局限于基础组件，不新增宽泛全局选择器   |
| 为抽象而抽象                  | 组件必须有清晰职责和可复用 API，不机械拆分 |

## 14. 审查确认项

以下决策已确认，作为本轮实施边界：

- [x] 首批交付范围限定为 Field、FieldDescription、FieldError、FieldGroup、Input、Label、Textarea。
- [x] 初始 Phase 1–2 范围将 Select、Checkbox、RadioGroup、Switch 延后；后续工作区已单独增加通用 Select 与 Checkbox，详见 [表单基础 UI 组件规范](../standards/form-ui-components.md)。RadioGroup 与 Switch 仍未纳入当前组件集合。
- [x] 保留现有 `form.tsx` 作为 React Hook Form 适配层，不将 RHF 引入 Field。
- [x] 首轮不迁移登录/注册页面，只做兼容性验证。
- [x] 不开发任何业务表单页面。
- [x] 不新增依赖，不修改无关全局样式。
- [x] Phase 0 复核、Phase 1 Field 布局与 Phase 2 首批基础控件已完成。

---

**当前状态：Phase 0–2 已完成，Phase 3 待开始。**

已完成 Field 布局、Textarea 与 Input Invalid 状态统一，并通过 `pnpm check`（38 个测试文件、284 项测试）和 `pnpm build`。下一步按计划检查现有 `form.tsx` 的 ARIA 描述关联和登录/注册表单兼容性；不迁移业务页面。

### 后续工作区补充（2026-12-14）

在初始 Phase 1–2 完成后，工作区又增加了独立的 `Select` 与 `Checkbox` 基础 UI：分别基于 `@radix-ui/react-select` 和 `@radix-ui/react-checkbox`，并在 `package.json` / `pnpm-lock.yaml` 中登记依赖。这是后续通用控件扩展，不代表原计划的 Phase 3（现有 Form / React Hook Form 适配与认证表单兼容性审查）已经完成。

当前实际组件 API 与职责以 [表单基础 UI 组件规范](../standards/form-ui-components.md) 为准；Phase 3 仍需独立确认。
