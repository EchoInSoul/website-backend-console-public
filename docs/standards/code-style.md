# 格式与通用代码风格

> 状态：Stage 5.1 规范，待审查
>
> 强制性：MUST / SHOULD 按条目说明
>
> 关联：Prettier、ESLint、生成文件规则
>
> 审查基线：当前状态结论以 Stage 5.0 审查快照为准；Stage 5.2 前必须重新审查当前工作区。

## 1. 适用范围

Prettier 适用于项目中由开发者维护且属于 Prettier 支持范围的文件，包括源码、工程配置和项目文档。自动生成代码、依赖、锁文件、OpenAPI 契约快照和构建产物按照忽略规则排除。

## 2. Prettier 是唯一格式化标准

- MUST：代码格式由 Prettier 决定。
- MUST NOT：使用 ESLint 规则控制分号、引号、缩进、尾逗号、换行等排版。
- MUST：`pnpm format` 只执行 Prettier。
- MUST：`pnpm format:check` 只检查格式，不修改文件。
- SHOULD：提交前运行 `pnpm format:check`。

当前配置：

```js
{
  semi: false,
  singleQuote: true,
  trailingComma: 'all',
}
```

`printWidth`、`tabWidth`、`endOfLine` 当前使用默认值（80 / 2 / LF）。Stage 5.2 在确认团队偏好后再决定是否显式写入；Stage 5.1 不修改配置。

## 3. 格式化与 Lint 的职责

| 工具       | 职责                                            | 禁止                           |
| ---------- | ----------------------------------------------- | ------------------------------ |
| Prettier   | 空格、缩进、换行、引号、分号、尾逗号            | 不负责类型、导入顺序、语义规则 |
| ESLint     | 正确性、类型安全、Hook 规则、导入规则、架构限制 | 不负责排版                     |
| TypeScript | 类型检查                                        | 不负责格式化                   |

`pnpm format` 与 `pnpm lint:fix` 不得互相调用。

## 4. 注释

- SHOULD：注释解释“为什么”，不重复代码已经表达的“是什么”。
- MUST：公共函数、复杂边界和临时兼容逻辑需要说明原因。
- MUST NOT：保留大段被注释掉的代码；需要保留时放入版本控制或说明原因。
- SHOULD：TODO / FIXME 只用于确实待处理的工作，并写清可执行内容。

示例：

```ts
// 允许：解释边界原因
// 后端历史数据可能缺少 timezone，这里按 UTC 解析后再格式化。
export function parseLegacyTimestamp(value: string) {}

// 禁止：无信息量注释
// 设置值
setValue(value)
```

## 5. TODO / FIXME

- MUST：TODO 注明待办事项和触发条件；不要只写 `// TODO`。
- SHOULD：能在当前任务完成的临时逻辑不要留 TODO。
- MUST NOT：用 TODO 代替错误处理或类型检查。

## 6. eslint-disable 与类型禁用

- MUST：禁用规则必须局部化到最小行或最小代码块。
- MUST：禁用注释必须说明原因。
- MUST NOT：使用文件级 `/* eslint-disable */` 或全局关闭来逃避整改。
- MUST NOT：使用 `@ts-ignore`。
- MUST：`@ts-expect-error` 必须附带原因，并确认错误来自第三方类型或生成代码。
- SHOULD：优先修正代码或补充类型，而不是禁用规则。

示例：

```ts
// 允许：局部、有原因
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- third-party types are incomplete
const result = thirdParty.get()

// 禁止：无说明、范围过大
/* eslint-disable @typescript-eslint/no-explicit-any */
```

## 7. Markdown 与 JSON

- MUST：Markdown 由 Prettier 格式化；表格、列表、代码块保持可读。
- MUST：生成契约 `openapi/backend.openapi.json` 不参与 Prettier 格式化。
- SHOULD：文档中的命令与 `package.json` 保持一致，不虚构脚本。

## 8. 生成文件

- MUST：`src/routeTree.gen.ts` 与 `src/integrations/api/generated/**` 不手工修改、不手工格式化。
- MUST：生成文件保持在 ESLint / Prettier 忽略范围内。
- MUST：契约变化后运行 `pnpm api:generate`，再用 `pnpm api:check` 验证。

## 9. 自动化映射

| 规则               | 工具                               | 当前状态                              |
| ------------------ | ---------------------------------- | ------------------------------------- |
| 代码格式           | Prettier                           | 已配置                                |
| 格式检查不修改文件 | `format:check`                     | 已配置                                |
| 禁止 `@ts-ignore`  | ESLint `ban-ts-comment` + 代码审查 | Stage 5.2 必须配置为禁止 `@ts-ignore` |
| 生成文件忽略       | ESLint / Prettier ignores          | 已配置                                |
| 禁用注释可审查     | 代码审查                           | 人工                                  |

## 10. 检查清单

- [ ] 代码已由 Prettier 格式化。
- [ ] 没有用 ESLint 控制排版。
- [ ] 没有无理由的 `eslint-disable` 或 `@ts-ignore`。
- [ ] 生成文件没有被手工修改或格式化。
- [ ] TODO / FIXME 有明确内容。
