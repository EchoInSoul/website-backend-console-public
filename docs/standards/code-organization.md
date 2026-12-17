# 代码组织与测试规范

> 状态：规范基线 v1.1
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 组件组织

### 1.1 组件职责

组件应围绕单一清晰职责组织。页面负责组合区域和状态；业务组件负责对应业务 UI；基础组件负责通用视觉或交互原语。

- 只在单个页面使用、结构简单的组件可以就近定义。
- 被同一 Feature 多处使用或具有明确独立行为的组件放入该 Feature 的 `components/`。
- 只有真正跨 Feature 且无业务语义的组件才进入 `components/shared/`。
- 基础 UI 原语进入 `components/ui/`。
- 不要为了“组件化”把每一段 JSX 都拆成独立组件。
- 不要把多个业务区域的组件放在一个全局 `components/` 根目录。

### 1.2 组件边界

组件可以接收必要的数据与回调，但不应为了复用暴露大量与自身职责无关的开关。若组件需要了解多个 Feature 的内部状态才能工作，应重新检查组件归属和上层组合方式。

### 1.3 UI 与业务分离

`components/ui/` 不应导入领域类型、业务 API、业务权限 Hook 或 Feature。基础 UI 只处理通用交互和外观；业务含义由 Feature 层组合。

## 2. Hook 组织

- Hook 优先就近放入其所属 Feature。
- 只有跨多个 Feature 且无业务语义的 Hook 才放全局 `hooks/`。
- Hook 必须遵守 React Hooks 规则，不得在条件分支、循环或普通非 Hook 函数中调用。
- Hook 应封装可复用行为，不应仅为缩短组件代码而把一行表达式机械抽成 Hook。
- 同一行为不得在多个 Feature 中复制一套略有差异的全局 Hook。
- Hook 的返回值应稳定、语义清晰，避免暴露不必要的内部状态。

## 3. 类型与 Schema

- API Request / Response / Parameter / Enum 类型与基础 Zod Schema 由 OpenAPI 经 Orval 生成并维护；生成目录 `src/integrations/api/generated` 与 `src/integrations/api/generated-zod` 禁止手改。
- Feature 与 Route 通过 `#/integrations/api` 公共入口获取生成类型、枚举和 Zod Schema；除 Feature `api/` 适配层和测试外，生产代码不得深层导入生成目录。
- 业务领域类型放在对应 Feature 的 `types/`；若仅局部使用，直接就近定义。
- 表单输入校验 Schema 放在对应 Feature 的 `schemas/`，并必须以生成的 API Schema 为基础派生（`pick` / `omit` / `extend` / 组合 / `refine`），不得重写 API 基础字段约束；API 字段可选但表单必填时使用 `requireApiField`，`minProperties` Patch 语义使用 `requireAtLeastOneApiField`。
- 跨 Feature 共享且 OpenAPI 无法直接表达的业务规则放在 `src/lib/validation`；登录与注册密码策略分离，昵称共享规则只补充 trim / pattern 等未在 OpenAPI 表达的语义。
- 表单错误文案通过 `src/lib/validation/form-schema.ts` 的映射型 resolver 呈现，不在 Feature 重复字段 Schema。
- 领域模型与表单值、API DTO、UI View Model 不应混为同一个类型；表单提交前显式构造 API DTO，不把 Form Values 整体传入 Mutation。
- 需要在不同模型之间转换时，通过显式 mapper / adapter 完成，不要在页面中散落转换逻辑。
- 不要为每个类型单独创建一个文件，文件边界应服务于职责和维护性。

## 4. API 与 Query 组织

### 4.1 API 调用

- Axios 实例只在 `integrations/api/` 维护。
- Orval 生成代码禁止手动编辑；`generated`（Axios + TS Models）与 `generated-zod`（API Zod Schemas）由双配置从同一份 OpenAPI 生成，并由 `pnpm api:check` 逐文件比对。
- Feature 不得自行创建 Axios 实例或直接在组件中拼接请求 URL。
- 业务 API 适配可放在对应 Feature 的 `api/`，可调用生成请求函数并导入所需 DTO 类型；需要 Schema 时从 `#/integrations/api` 获取，不得深层导入 `generated-zod`。
- Feature 的 components / pages / schemas / lib / hooks / utils 以及 `src/routes` 不得深层导入生成目录；只通过 `#/integrations/api` 使用类型、枚举与 Schema。
- 不得重复实现生成器已经提供的纯传输能力，也不得在 Feature 中复制 API DTO 结构。

### 4.2 Query Options 与 Hooks

- Query Key、queryFn、Query Options 应按业务资源归属 Feature。
- 所有影响响应结果的变量必须进入 Query Key。
- Query Key 必须稳定、可序列化，避免把函数、实例等非序列化值放入 key。
- Router Loader 若需预取，应复用 Feature 暴露的 Query Options，并经由 Router Context 中的 QueryClient。
- 同一资源在 Loader 和组件中必须使用相同 Query Key 体系。
- 不允许通过组件自己的 `useEffect` + Axios 请求另建一套缓存和加载状态，除非是确实不属于服务端状态的特殊一次性副作用。

### 4.3 Mutation

- Mutation 的业务语义放在 Feature。
- 成功后按业务影响更新或失效相关 Query。
- 不要不加区分地清空整个 Query Cache。
- 乐观更新必须定义失败回滚路径，并考虑并发修改与数据一致性。
- 传输层错误由 API 集成层归一化，用户反馈由 Feature 或统一交互层决定。

## 5. 状态管理

状态归属应遵循以下顺序：

1. 能通过 URL 表达并需要分享/恢复的状态放 Search Params。
2. 远端服务端数据由 TanStack Query 管理。
3. 单组件短生命周期状态放 React 本地 State。
4. 表单编辑与校验状态由表单实例及所属 Feature 管理。
5. 只有确有跨页面、非服务端共享需求时，才引入额外全局客户端状态；当前获批实现为对应 `integrations/` 目录下的 Zustand Store。

禁止将 Query Cache 中的服务端数据整体复制到全局 Store。禁止把仅在一个组件使用的状态提升到应用根部。跨页面 Store 的边界、selector 与测试隔离规则见 [状态管理规范](state-management.md)。

## 6. 错误与用户反馈

- HTTP 状态和响应结构在 Axios 集成层统一解析为稳定的错误信息。
- Query 保留 loading/error 状态，不直接依赖全局 Toast 决定页面是否可用。
- Feature 根据业务含义决定错误展示、重试、回退或表单字段提示。
- 不得在 Axios 响应拦截器中对每一个错误无条件弹出 Toast。
- 不得吞掉错误或用默认空数据掩盖服务端失败。
- 对预期业务错误应有明确分支；对意外错误应保留可诊断信息，但不得向用户暴露敏感内部细节。

## 7. 样式组织

- 组件局部样式尽量与组件职责相邻。
- 全局样式文件只维护 Design Tokens、基础重置、全局字体和真正全局的样式规则。
- 业务组件样式跟随 Feature，不把业务样式集中堆入全局 CSS。
- Tailwind utility class 不应以牺牲可读性为代价无限增长；重复且具有稳定语义的组合可封装为组件或局部样式抽象。
- 不得在 Feature 内重复定义项目级全局主题变量。

## 8. 测试规范

### 8.1 文件位置与命名

- 单元测试和组件测试优先与被测源码共置。
- 文件使用 `*.test.ts` 或 `*.test.tsx`。
- 不为只有类型声明、无运行逻辑的文件机械添加测试。
- 跨模块集成测试可根据规模放置于明确的 `tests/` 目录，但不得让测试目录成为业务源码收纳区。

### 8.2 测试重点

优先验证可观察行为和关键边界：

- Feature 领域规则及数据映射。
- 表单校验、提交成功和失败分支。
- Query Key 对关键参数的区分。
- 路由 Search Params 校验与默认值。
- 认证状态下公开 / 认证区域的导航行为。
- 关键组件的交互、空状态、加载和错误状态。

避免过度测试实现细节，例如内部私有函数调用次数或与用户行为无关的组件结构。

### 8.3 测试隔离

- 测试不得依赖真实生产后端或个人环境凭据。
- 网络请求应使用项目统一的 mock / 测试适配方式。
- 测试数据应显式、稳定且可读。
- 不得为了让测试通过而在生产代码中加入仅服务于测试的业务分支。

## 9. 可访问性与交互质量

基础 UI 和业务组件必须遵守语义 HTML、键盘可操作、可见焦点、表单标签和适当的 ARIA 语义。弹窗、下拉菜单、抽屉等复合交互应优先复用项目已有且经过验证的 UI 原语，不得各自重写焦点管理和 Escape 行为。

## 10. 工程质量门禁

代码提交前至少应按仓库现有脚本运行适用检查：

- TypeScript 类型检查（包含生成 Zod 与 Orval Model 的类型兼容断言）。
- ESLint / 项目 Lint（包含 Architecture Guard 生成目录深层导入边界）。
- 单元与组件测试（包含生成 Schema 运行时契约测试与 Feature 表单映射测试）。
- API 生成一致性检查：`pnpm api:check` 同时校验 Axios / TypeScript 与 Zod 两套生成产物。
- Production Build。
- 路由生成与生成文件一致性检查（如果项目工具链提供）。

具体命令必须以当前 `package.json` 脚本为准，不得在规范中虚构脚本名称。当前统一入口为 `pnpm check`（format、lint、typecheck、test、api:check）和 `pnpm check:full`（再执行 build）；若当前仓库缺少某项门禁，应在独立实施任务中补齐，不能假设其已经存在。

## 11. 代码评审清单

- [ ] 代码归属正确的 Feature 或基础层。
- [ ] 没有把业务代码放进基础 UI / shared / lib。
- [ ] 跨 Feature 只通过公开接口访问。
- [ ] 没有循环依赖或隐藏的反向依赖。
- [ ] 服务端状态由 Query 管理，没有重复缓存。
- [ ] HTTP 请求经过统一 Axios / Orval 集成。
- [ ] Loading、Empty、Error、Success 分支合理。
- [ ] 类型与 Schema 的归属清晰，没有重复 DTO。
- [ ] 测试覆盖关键用户行为和业务边界。
- [ ] 可访问性与键盘交互没有明显回退。
