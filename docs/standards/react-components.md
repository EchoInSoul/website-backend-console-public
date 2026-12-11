# React 组件规范

> 状态：Stage 5.1 规范；Stage 5.3 已完成代码整改
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：Stage 2 [代码组织规范](code-organization.md)、[项目结构规范](project-structure.md)
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为历史基线；Stage 5.2 已复核当前工作区，Stage 5.3 已完成代码整改；后续以实际工作区为准。

## 1. 适用范围

适用于现有和未来的页面组件、业务组件、基础 UI 组件和应用级 Provider。当前工作区已包含登录/注册 UI；Stage 5.2 已复核现有实现，Stage 5.3 已按边界规范调整切换组件归属，但组件行为测试仍需在后续功能开发中补充。

## 2. 组件分层

| 层       | 位置                           | 职责                                                                     |
| -------- | ------------------------------ | ------------------------------------------------------------------------ |
| 页面组件 | Feature 的 `pages/` 或路由入口 | 页面组合、数据读取、状态与错误分支                                       |
| 业务组件 | Feature 的 `components/`       | 单一业务能力的 UI 与交互                                                 |
| 基础 UI  | `components/ui/`               | 无业务语义的通用原语                                                     |
| 共享组件 | `components/shared/`           | Stage 2 目标结构中定义的跨业务通用组件目录；按需创建，准入严格按 Stage 2 |

- MUST：`components/ui/` 不导入 Feature、领域类型、业务 API 或业务权限逻辑。
- MUST：业务组件不得放入 `components/ui/` 或 `components/shared/` 规避 Feature 边界。
- MUST：`components/shared/` 出现在 Stage 2 的目标结构中，但不是必须提前创建的强制约定；只放跨业务、无领域语义的通用组件，找不到归属的业务代码不得放入。
- MUST：Stage 5 不为单一消费者新建 `components/shared`；当前主题/语言切换只在认证布局使用，暂留在 `app/layouts`。确有跨业务消费者时再按 Stage 2 创建 `components/shared`。
- MUST：`components/shared` 不得依赖 `integrations`；需要主题、语言等 integration 状态时，由应用层组合，shared 组件只接收 props。

## 3. 组件职责与拆分

- SHOULD：一个组件围绕单一清晰职责组织。
- SHOULD：按职责和变化原因拆分，不使用机械行数阈值。
- MUST NOT：为了“组件化”把每段 JSX 拆成独立组件。
- MUST NOT：组件需要了解多个 Feature 的内部状态才能工作时，先重新评估归属和上层组合。

## 4. Props 设计

- MUST：Props 使用显式类型，不使用隐式 `any`。
- SHOULD：回调使用 `onX` 命名，处理函数使用 `handleX` 命名。
- SHOULD：默认值明确；可选 Props 使用 `?`，允许 `null` 时显式写 `| null`。
- MUST NOT：用大量布尔开关堆叠组件行为；优先组合或拆分子组件。
- SHOULD：`children` 用于组合，不用来传递复杂配置对象。

```tsx
// 推荐
type ProjectCardProps = {
  project: ProjectSummary
  onOpen?: (projectId: string) => void
}

// 避免
type ProjectCardProps = {
  showAvatar: boolean
  showStatus: boolean
  compact: boolean
  withActions: boolean
}
```

## 5. 受控与非受控组件

- SHOULD：表单字段优先受控；需要非受控时明确说明原因。
- MUST：可编辑的受控表单字段，`value` 与 `onChange` 应成对出现。
- MUST：明确只读或禁用的控件可以仅提供 `value`，并使用 `readOnly` / `disabled` 语义。
- MUST：受控/非受控模式不得在同一组件生命周期中混用。

## 6. 状态与派生数据

- MUST：能从 Props 或现有状态计算的数据不重复存入 state。
- SHOULD：优先在渲染期间派生，不用 `useEffect` 同步派生状态。
- MUST：组件本地 state 只管理组件自己的交互状态，不复制 TanStack Query 的服务端数据。
- MUST：跨页面共享的服务端状态由 Query 管理，不放进组件 Context 或本地 state。

## 7. Effects

- MUST：Effect 只用于与外部系统同步（订阅、DOM、计时器、浏览器 API）。
- MUST：Effect 必须声明完整依赖并清理订阅/计时器/监听器。
- MUST NOT：用 Effect 处理本可以在事件处理器或渲染期间完成的计算。
- MUST NOT：用 Effect 重复请求 TanStack Query 已经管理的服务端数据。

## 8. 表单

- SHOULD：使用项目当前表单方案（`react-hook-form` + `zod` 解析）处理校验和提交状态。
- MUST：表单校验规则与后端契约不矛盾；未知规则先记录，不自行猜测。
- MUST：提交中、成功、失败和字段错误状态明确呈现。
- MUST NOT：在表单组件中直接拼接 API URL 或创建 Axios 实例。

## 9. 列表、Dialog 与异步状态

- MUST：列表项使用稳定 `key`，不使用数组索引作为可变列表的 key。
- SHOULD：Dialog / Drawer / Dropdown 优先复用 `components/ui/` 的既有原语，不重复实现焦点管理与 Escape 行为。
- MUST：异步区域明确处理 loading、error、empty、success 分支。
- SHOULD：错误与空状态使用用户可理解的文案；不显示服务端堆栈或内部细节。

## 10. 可访问性

- MUST：使用语义 HTML；交互元素具备可访问名称。
- MUST：表单字段有关联 label；键盘可操作；焦点可见。
- SHOULD：复杂交互（Dialog、菜单、Tabs）复用经过验证的基础组件。
- 当前未启用 `jsx-a11y`，Stage 5.2 / 5.3 均未引入；先按人工审查执行。

## 11. React 19

- SHOULD：只在实际需要且当前依赖版本支持时使用 React 19 特性。
- MUST NOT：为了演示新 API 而改写稳定实现。
- MUST：引入新特性前确认与 TanStack Start / Router / Query 当前版本兼容。

## 12. 组件目录与导出

- MUST：基础 UI 组件通过 `components/ui/` 的既有模式导出。
- SHOULD：业务组件通过 Feature 公开入口导出，不跨 Feature 深层导入。
- MUST：不创建空的 `index.ts` 或全面 barrel 导出。

## 13. 自动化与人工检查

| 规则                           | 工具                                           | 当前状态            |
| ------------------------------ | ---------------------------------------------- | ------------------- |
| Hooks 调用规则                 | `eslint-plugin-react-hooks` 官方 `recommended` | 已配置（Stage 5.2） |
| JSX 可访问性                   | `jsx-a11y` 或人工                              | 暂不启用            |
| 组件边界                       | 代码审查                                       | 人工                |
| 业务 UI 不进入 `components/ui` | 代码审查                                       | 人工                |
| 异步状态完整                   | 代码审查 + 组件测试                            | 部分缺失            |

## 14. 检查清单

- [ ] 组件归属正确，没有把业务组件放进基础 UI。
- [ ] Props 类型明确，没有布尔开关爆炸。
- [ ] 没有重复派生状态或不必要的 Effect。
- [ ] 服务端数据来自 Query，没有复制到本地 state。
- [ ] 表单、列表、Dialog 和异步状态处理完整。
- [ ] 基本可访问性满足。
