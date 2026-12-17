# Hooks 规范

> 状态：Stage 5.1 规范；Stage 5.3 已完成代码整改
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：`eslint-plugin-react-hooks`、TanStack Query、Stage 2 [代码组织规范](code-organization.md)
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为历史基线；Stage 5.2 已复核当前工作区，Stage 5.3 已完成代码整改；后续以实际工作区为准。

## 1. 适用范围

适用于 `src/hooks/`、Feature 内部 Hook，以及组件内使用 React Hooks 的代码。

## 2. Rules of Hooks

- MUST：只在 React 函数组件或自定义 Hook 顶层调用 Hooks。
- MUST NOT：在条件分支、循环、嵌套函数或普通函数中调用 Hooks。
- MUST：自定义 Hook 名称以 `use` 开头。
- MUST：已启用 `eslint-plugin-react-hooks` 的官方 `recommended` Flat Config（Stage 5.2）。
- MUST NOT：启用实验性的 `recommended-latest`，除非经过单独评估和批准。
- 使用官方 `recommended` 不代表只启用 `rules-of-hooks` 和 `exhaustive-deps`。Stage 5.2 已审查当前安装版本的推荐规则范围，当前代码没有新增错误诊断；对不兼容代码或第三方库先调查原因，不得通过大范围关闭规则解决。

当前已启用 React Hooks ESLint 规则；人工审查仍需覆盖规则无法判断的 Hook 设计问题。

## 3. 自定义 Hook 的职责

- MUST：一个 Hook 围绕一个清晰行为或资源。
- SHOULD：仅在以下情况抽取 Hook：
  - 同一行为在多个组件复用；
  - 组件逻辑复杂到影响可读性；
  - 需要封装订阅、Effect 或外部系统同步；
  - 需要为 Router Loader 和组件共享查询能力。
- MUST NOT：为了减少一行代码机械抽取 Hook。
- MUST NOT：把多个无关业务逻辑塞进一个“通用” Hook。

## 4. 参数与返回值

- SHOULD：参数使用对象形式，便于扩展和命名。
- SHOULD：返回值超过两个字段时使用对象，不使用长元组。
- MUST：返回值语义稳定，避免暴露不必要的内部 state。
- SHOULD：Hook 返回值应具备清晰、稳定的语义。只有当返回值的引用稳定性会影响消费者的 Memo、Effect 或性能时，才考虑使用 `useMemo` 等手段稳定引用；不得为了形式上的引用稳定而机械增加 Memo。

```ts
// 推荐
export function useProjectDetail(projectId: string) {
  return useQuery(projectDetailQueryOptions(projectId))
}

// 避免：无意义的单行包装
export function useNothing() {
  return 1
}
```

## 5. Effect 设计

- MUST：Effect 依赖完整；不得通过 `eslint-disable` 隐藏缺失依赖。
- MUST：订阅、计时器、事件监听和异步请求具备清理逻辑。
- MUST NOT：用 Effect 同步派生状态；优先在渲染期间计算。
- MUST NOT：用 Effect 重复 TanStack Query 已管理的服务端请求。
- SHOULD：异步 Effect 使用取消标记或 AbortSignal，避免卸载后更新状态。

## 6. 服务端状态与 Query

- MUST：服务端数据通过 TanStack Query 的 Query Options / Hooks 读取。
- MUST NOT：在 Hook 中用 `useEffect` + Axios 再建一套加载状态和缓存。
- MUST：Query Key / Query Options / Mutation 归属对应 Feature；全局 `hooks/` 只放跨 Feature 的通用能力。
- MUST：Router Loader 需要预取时复用 Feature 暴露的 Query Options；不在 Loader 中重复维护业务数据。

## 7. 当前基础设施 Hooks

当前工作区包含以下基础设施 Hook：

- `src/integrations/i18n/use-locale.ts`：订阅 Locale Zustand Store 的兼容 Hook。
- `src/integrations/theme/use-theme.ts`：订阅 Theme Zustand Store 的兼容 Hook。

这些 Hook 的规则：

- MUST：Theme / Locale Hook 保持既有返回结构，通过 Zustand selector 选择原始值或稳定动作引用，不在 selector 中返回新对象。
- MUST：Provider 仍承担应用级初始化、副作用同步与启动门控；Store 类型明确，不使用隐式 `any`。
- SHOULD：Store、兼容 Hook 与 Provider 放在同一职责边界内，位于对应 `integrations/` 目录。
- MUST NOT：不要为 `useTranslation` 增加只返回 `{ t }` 的一行包装 Hook；组件直接使用 `useTranslation`。

## 8. Hook 归属

- MUST：只被一个 Feature 使用的 Hook 放在该 Feature 内。
- MUST：跨多个 Feature、无业务语义的 Hook 才放全局 `hooks/`。
- MUST NOT：把业务权限、领域格式化或 Feature API 放进全局 Hook。
- MUST：Hook 不得绕过 Feature 公开接口访问其他模块内部实现。

## 9. 测试

- SHOULD：复杂 Hook 使用组件测试或 `renderHook` 验证可观察行为。
- MUST：测试不依赖真实后端或生产凭据。
- MUST：异步 Hook 的 loading / error / success 分支至少覆盖关键路径（有测试基础设施后）。

## 10. 自动化映射

| 规则           | 工具                                           | 当前状态 |
| -------------- | ---------------------------------------------- | -------- |
| Hook 调用规则  | `eslint-plugin-react-hooks` 官方 `recommended` | 已配置   |
| 依赖完整性     | 同一规则集                                     | 已配置   |
| 类型检查       | TypeScript                                     | 已配置   |
| 服务端状态归属 | 代码审查 + 测试                                | 人工     |

## 11. 检查清单

- [ ] Hooks 调用位置合法。
- [ ] Hook 名称以 `use` 开头。
- [ ] 抽取有明确理由，不是机械包装。
- [ ] Effect 依赖完整并有清理。
- [ ] 没有重复维护 Query 已负责的服务端状态。
- [ ] Hook 归属 Feature 或全局通用层正确。
