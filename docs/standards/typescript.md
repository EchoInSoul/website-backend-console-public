# TypeScript 类型安全

> 状态：Stage 5.1 规范，待审查
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：`tsconfig.json`、ESLint 类型规则、生成 API 类型
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为准；Stage 5.2 前必须重新审查当前工作区。

## 1. 基本原则

- MUST：保持 TypeScript `strict` 模式。
- MUST NOT：为了让错误消失而关闭 `strict` 或把 `strict` 改为局部豁免。
- MUST：类型应表达真实约束，不用宽泛类型掩盖问题。
- SHOULD：优先让编译器推断；只在公共边界和复杂结构上显式标注。

当前已启用的严格选项：

- `strict`
- `noUnusedLocals`
- `noUnusedParameters`
- `noFallthroughCasesInSwitch`
- `noUncheckedSideEffectImports`

未启用、需要评估后再决定：

- `noUncheckedIndexedAccess`
- `exactOptionalPropertyTypes`

这两项会显著影响现有代码，Stage 5.2 必须提供影响评估、整改范围和验证结果，不能直接开启。

## 2. any 与 unknown

- MUST NOT：在业务代码中随意使用 `any`。
- MUST：不可信输入、异常捕获和第三方边界优先使用 `unknown`，并在边界处校验。
- SHOULD：只有第三方类型缺陷、生成代码适配或临时兼容才允许 `any`，并附说明、限制在最小范围。
- MUST：不得用 `any` 代替领域建模或绕过校验。

示例：

```ts
// 推荐：未知输入先校验
function parsePayload(raw: unknown): Payload {
  if (!isPayload(raw)) {
    throw new Error('Invalid payload')
  }
  return raw
}

// 禁止：直接把外部数据当已校验类型
const payload = raw as Payload
```

## 3. 类型断言与非空断言

- MUST：`as` 只用于已经验证的边界或明确的类型收窄。
- MUST：不得用连续断言 `as unknown as X` 绕过类型系统。
- SHOULD：优先使用类型守卫、`satisfies`、`in`/`typeof`/判别联合。
- MUST：非空断言 `!` 只用于已证明的 invariant；不得用于掩盖可能的 `undefined`。

```ts
// 推荐：判别联合
if ('error' in result) {
  return result.error
}

// 禁止：无依据断言
const user = maybeUser as User
```

## 4. @ts-expect-error 与 @ts-ignore

- MUST NOT：使用 `@ts-ignore`。
- MUST：`@ts-expect-error` 必须说明原因，并确认错误确实来自第三方类型或生成代码。
- SHOULD：优先修复类型、补声明或使用更精确的适配层。

## 5. type 与 interface

- 二者都可以使用，不制造绝对化规则。
- SHOULD：对象契约、可扩展的公共 API 使用 `interface`。
- SHOULD：联合类型、映射类型、函数类型和一次性结构使用 `type`。
- MUST：同一模块内保持风格一致，避免同一概念混用两种声明方式。

## 6. DTO、生成类型、领域类型与 UI 类型

- MUST：Orval 生成的 API 类型只作为传输层契约，不手工复制一份同义 DTO。
- MUST：领域模型与 API DTO 不同时，通过显式 mapper / adapter 转换。
- MUST：UI View Model、表单值、领域类型与 DTO 分离；不要用一个类型承担所有职责。
- SHOULD：只在真实存在差异时新增领域类型，避免为“看起来整洁”重复建模。

```ts
// 传输层：生成类型
type UserDto = GetApiV1UserMe200DataUser

// 领域/UI：需要时显式映射
type UserSummary = {
  id: string
  displayName: string
  role: UserRole
}

function toUserSummary(dto: UserDto): UserSummary {
  // ...
}
```

上述 `GetApiV1UserMe200DataUser` 是当前 Orval 生成代码中的真实类型；实际使用时仍以 Orval 当前导出的类型为准，文档中的类型名仅作示例。

## 7. 联合类型、字面量与枚举

- SHOULD：优先使用字符串字面量联合或 `as const` 对象表达有限集合。
- SHOULD：只有需要运行时枚举、反向映射或与后端协议一致时才使用 `enum`。
- MUST：不得用宽泛 `string` 代替已经确定的业务状态。
- MUST：生成代码中的枚举/联合以契约输出为准，不手工重写。

```ts
// 推荐
const USER_ROLES = ['admin', 'user'] as const
type UserRole = (typeof USER_ROLES)[number]

// 避免：无必要的 enum
enum UserRoleEnum {
  Admin = 'admin',
  User = 'user',
}
```

## 8. 泛型

- MUST：泛型只在存在多个真实类型参数使用时引入。
- SHOULD：泛型名称表达语义（如 `TData`、`TError`），不要用无意义单字母堆叠。
- MUST NOT：为了“复用”构造难以理解的复杂泛型；简单场景优先具体类型或重载。

## 9. 可选、可空与缺失

- MUST：明确区分 `undefined`、`null` 和字段缺失的语义。
- MUST：API JSON 中的 `null` 与可选字段不可混为一谈；边界处按契约处理。
- SHOULD：组件 Props 的可选属性使用 `?`；确实允许 `null` 时显式写 `| null`。
- MUST：不得用 `undefined` 表示 API 明确返回的 `null`。

## 10. 外部数据校验

- MUST：来自网络、Storage、URL、表单或第三方库的数据在进入领域逻辑前校验。
- SHOULD：使用项目当前表单/校验方案（`zod`）或显式类型守卫。
- MUST NOT：把 `response.data` 直接断言成业务类型而不校验。

## 11. 自动化映射

| 规则            | 工具                                               | 当前状态                                                          |
| --------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| 严格类型检查    | `pnpm typecheck`                                   | 已配置                                                            |
| 类型导入        | `@typescript-eslint/consistent-type-imports`       | 已配置                                                            |
| 未使用变量/参数 | TypeScript `noUnusedLocals` / `noUnusedParameters` | 已配置                                                            |
| 无说明 `any`    | `@typescript-eslint/no-explicit-any`               | 未启用；Stage 5.2 决定 warn/error                                 |
| `@ts-ignore`    | `@typescript-eslint/ban-ts-comment`                | Stage 5.2 必须配置为禁止；`@ts-expect-error` 允许有理由的局部使用 |
| 未处理 Promise  | `@typescript-eslint/no-floating-promises`          | 未启用；Stage 5.2 评估类型感知检查                                |
| Promise 误用    | `@typescript-eslint/no-misused-promises`           | 未启用；Stage 5.2 评估类型感知检查                                |

Stage 5.2 必须明确以下事项，不能只保留“待评估”：

- `no-explicit-any` 是否启用，severity 是 warn 还是 error。
- `ban-ts-comment` 必须配置为禁止 `@ts-ignore`；`@ts-expect-error` 允许有充分理由的局部使用，并要求说明原因。
- `no-floating-promises` / `no-misused-promises` 是否使用类型感知检查；`projectService` 覆盖范围、Lint 耗时和现有告警必须先测量。
- `eslint-disable` 是否要求强制说明原因，或仅靠代码审查。

## 12. 检查清单

- [ ] 没有无说明的 `any`。
- [ ] 外部数据经过校验。
- [ ] 没有 `@ts-ignore` 或无依据的 `as` / `!`。
- [ ] DTO 与领域/UI 类型边界清楚。
- [ ] 可选、可空、缺失语义明确。
- [ ] 没有为了通过检查而关闭严格选项。
