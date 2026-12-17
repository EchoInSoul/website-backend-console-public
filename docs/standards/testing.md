# 测试规范

> 状态：Stage 5.1 规范；Stage 5.3 已完成代码整改
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：Stage 2 [代码组织与测试规范](code-organization.md)、Vitest 配置
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为历史基线；Stage 5.2 已复核当前工作区，Stage 5.3 已完成代码整改；后续以实际工作区为准。

## 1. 测试分层

| 类型     | 范围                               | 当前策略                                      |
| -------- | ---------------------------------- | --------------------------------------------- |
| 单元测试 | 纯函数、领域规则、映射、错误归一化 | 优先                                          |
| 组件测试 | 交互、异步状态、表单、可访问性     | 现有登录/注册 UI 已存在；组件行为测试尚未补充 |
| 集成测试 | Feature + Query + API 适配         | 关键路径                                      |
| E2E      | 浏览器端完整流程                   | 暂不引入                                      |

- MUST：测试验证用户可观察行为或业务结果，不绑定不必要的内部实现。
- MUST NOT：为纯类型声明或无运行逻辑的文件机械添加测试。
- MUST NOT：为了让测试通过而在生产代码中加入仅测试用的分支。

## 2. 文件位置与命名

- SHOULD：单元测试和组件测试与被测源码共置。
- MUST：文件使用 `*.test.ts` / `*.test.tsx`。
- SHOULD：跨模块集成测试放在明确的 `tests/` 或 `src/test/` 范围，不成为业务源码收纳区。
- Stage 5.0 已提交示例：`src/lib/utils.test.ts`。当前工作区另有 `src/integrations/i18n/locales/locales.test.ts`，已在 Stage 5.2 纳入当前测试基线。

## 3. 测试环境

- MUST：使用 Vitest；当前配置为 jsdom + `src/test/setup.ts`。
- MUST：测试环境与应用运行环境区分清楚。
- MUST：测试不依赖真实生产后端、真实数据库或个人凭据。
- MUST：测试数据显式、稳定、可读。

## 4. Mock 边界

- SHOULD：优先隔离外部依赖（HTTP、时间、随机数、浏览器 API）。
- MUST NOT：过度 Mock 被测逻辑本身。
- MSW 已安装，但尚未接入。Stage 5.2 已评估其与现有 Vitest 测试环境的适配情况；当前没有 HTTP 边界测试需求，暂不建立统一 Mock 方案。
- MUST：不得为了让已安装依赖发挥作用而强制所有测试使用 MSW；纯函数、配置和简单工具测试优先使用轻量单元测试。
- MUST：Mock 数据与契约一致；契约变化时同步更新。
- SHOULD：避免散落的全局 Mock；在测试文件或统一 setup 中管理。

```ts
// 推荐：显式、局部
vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))

// 避免：全局覆盖且不恢复
vi.mock('some-module')
```

## 5. 时间与随机性

- MUST：依赖当前时间或随机数的逻辑必须可注入或可在测试中控制。
- SHOULD：使用 `vi.setSystemTime`、固定随机种子或 fake timer。
- MUST：测试之间不共享可变全局状态。
- MUST：使用 Zustand 等模块单例 Store 时，测试必须通过公开 Store API 或显式重置动作重置状态，并清理浏览器存储、DOM class 与全局 stub；不得依赖测试执行顺序，也不得把生产代码中的 Provider hydration 当作唯一隔离手段。

## 6. 异步与状态测试

- SHOULD：覆盖 loading、error、empty、success 分支。
- SHOULD：表单测试覆盖校验失败、提交中、成功和失败。
- MUST：异步断言等待明确状态，不使用任意 sleep。
- SHOULD：取消/卸载场景验证不会产生未处理更新。

### 6.1 测试超时

- MUST NOT：仅为少数慢测试设置全局 testTimeout，以免无必要地放宽所有测试的失败边界。
- SHOULD：优先使用 Vitest 默认单测试超时。
- MUST：确实需要更长时间的测试，应通过 test / it 的局部 timeout 参数设置，并让超时只覆盖该用例。
- SHOULD：局部超时应对应明确的慢操作（例如启动独立 CLI 子进程），使用具名常量并添加原因注释；不得用超时掩盖测试中的任意等待或性能退化。
- MAY：只有当测试环境本身普遍需要更长时间，且有数据证明默认值不适用时，才配置全局超时，并在本节记录原因。

## 7. API 数据层测试

- MUST NOT：逐函数重复测试 Orval 生成代码。
- MUST：重点验证：
  - 自定义 mutator 的请求配置与返回值；
  - Axios 实例的 baseURL 解析、`withCredentials`、错误处理；
  - `normalizeApiError` 的各类分支；
  - Feature 的 Query Key、缓存失效和 Mutation 行为。
- MUST：API 测试不调用真实后端；优先使用单元测试，HTTP 边界需要时再评估 MSW。
- SHOULD：Stage 5.3 已补充 mutator 请求配置与返回值、Axios `resolveBaseUrl` 各路径、`normalizeApiError`（含无 response 网络错误）和 AbortSignal 透传测试；后续继续覆盖 Feature 的 Query Key、缓存失效和 Mutation 行为。

### 7.1 Architecture Guard 测试

- Stage 5.5.3 已增加 `src/test/architecture.test.ts` 和 `tests/architecture/fixtures/`。
- 每个用例会启动独立 ESLint 子进程，因此只对这两个用例单独设置 15 秒 timeout；不得将该限制提升为全局 testTimeout。
- fixture 覆盖 Route -> 公开入口、同 Feature 内部导入、跨 Feature 深层导入、相对路径、`import type`、`export *`、字面量动态导入和反向依赖。
- 测试断言 `import/no-restricted-paths` 的实际错误，不只检查 ESLint 退出码；被导入目标必须真实存在，避免 resolver 失败导致规则跳过。
- 测试 fixture 不进入正常 ESLint 扫描；测试文件只关闭 Architecture Guard 规则，其他 ESLint 规则继续执行。

## 8. 生成代码

- MUST：不手工修改 Orval 生成代码。
- MUST：生成一致性由 `pnpm api:check` 保证，不由测试重复覆盖。
- SHOULD：契约变化后运行 `api:generate`、`api:check` 和相关 Feature 测试。

## 9. 命令

当前：

```bash
pnpm test        # vitest run，非 watch，适合验收
pnpm test:watch  # 本地监听
```

要求：

- MUST：`pnpm test` 一次性执行并返回正确退出码。
- MUST NOT：让默认 `test` 进入 watch 模式。
- MUST：本地完整验收必须使用非 watch 命令，确保命令可以执行完毕并返回正确退出码。

## 10. 覆盖率

- 当前不设置覆盖率门槛。
- SHOULD：等测试量和业务风险足够时再评估 `@vitest/coverage-v8`。
- MUST NOT：为了数字设置无依据的高门槛或大量低价值测试。
- 覆盖率输出目录（若启用）必须被 Git、ESLint、Prettier 忽略。

## 11. 测试质量

- MUST：测试标题描述业务行为，不使用 `test1`、`works`。
- SHOULD：一个测试聚焦一个行为；避免超大集成测试掩盖失败原因。
- MUST：测试失败信息可定位问题，不吞掉错误。
- SHOULD：删除长期失效或只验证实现细节的测试。

## 12. 自动化与人工检查

| 规则            | 工具            | 当前状态                               |
| --------------- | --------------- | -------------------------------------- |
| 测试执行        | Vitest          | 已配置                                 |
| 非 watch 退出码 | `pnpm test`     | 已配置                                 |
| 组件测试        | Testing Library | 已安装，未使用                         |
| 架构约束        | ESLint fixture  | 已配置（Stage 5.5.3）                  |
| HTTP Mock       | MSW（待评估）   | 已安装，未接入；暂无 HTTP 边界测试需求 |
| 覆盖率          | Vitest coverage | 未配置                                 |
| 测试质量        | 代码审查        | 人工                                   |

## 13. 检查清单

- [ ] 测试验证行为，不绑定内部实现。
- [ ] 文件命名和位置符合约定。
- [ ] Mock 边界合理，没有依赖真实后端。
- [ ] 时间、随机数可控。
- [ ] 异步和错误分支覆盖关键路径。
- [ ] API 层关键行为有测试。
- [ ] `pnpm test` 非 watch 且退出码正确。
