# 命名规范

> 状态：规范基线 v1.1
>
> 适用范围：本项目 `src/` 下的前端应用代码

## 1. 基本原则

命名应表达业务含义和职责，避免无意义缩写、含糊的 `data` / `info` / `item` / `manager`，以及只反映实现方式而不反映作用的名称。允许在局部循环等上下文使用短变量，但对外导出的符号必须具有明确语义。

## 2. 文件与目录

- 普通源码文件和目录统一使用 `kebab-case`。
- React 组件文件默认使用 `kebab-case` 文件名，组件导出名称使用 PascalCase。
- Hook 文件使用 `use-` 前缀，例如 `use-project-detail.ts`；Hook 函数使用 `useCamelCase`。
- 测试文件使用被测文件名加 `.test.ts` / `.test.tsx`。
- 路由文件遵循 TanStack Router 文件路由约定，特殊 token（`__root`、`$param`、Pathless `_`、`index`、`route`）不得擅自改写。
- 目录按业务名词或能力命名，例如 `projects/`、`members/`、`account/`。

## 3. TypeScript 符号

| 类型             | 规范                                                          | 示例                                    |
| ---------------- | ------------------------------------------------------------- | --------------------------------------- |
| 变量 / 函数      | camelCase                                                     | `projectId`、`loadProject`              |
| React 组件       | PascalCase                                                    | `ProjectDetailPage`                     |
| Hook             | `use` + camelCase                                             | `useProjectDetail`                      |
| Type / Interface | PascalCase                                                    | `ProjectSummary`、`ProjectFormValues`   |
| Enum             | PascalCase；成员按项目统一风格                                | `ProjectStatus`                         |
| 常量             | 根据语义使用 camelCase；真正全局固定值可使用 UPPER_SNAKE_CASE | `defaultPageSize`、`API_TIMEOUT_MS`     |
| 布尔值           | 使用 is / has / can / should 等语义前缀                       | `isPending`、`hasPermission`、`canEdit` |
| 事件回调         | `on` 前缀                                                     | `onSubmit`、`onProjectChange`           |
| 事件处理函数     | `handle` 前缀（局部约定）                                     | `handleSubmit`                          |

禁止给所有常量无差别使用全大写。只有确实具有常量语义、稳定配置或协议值时才使用全大写。

## 4. 类型命名

- 不使用 `I` 前缀区分 interface，例如使用 `Project`，不要使用 `IProject`。
- 类型名称表达用途，例如 `ProjectResponse`、`ProjectFormValues`、`ProjectListItem`。
- DTO 应使用生成器提供的类型命名；不要再造语义相同但名称稍有不同的重复类型。
- 对联合类型使用业务语义名称，例如 `ProjectStatus`，不要使用泛化的 `StatusType`。
- 类型名称不要包含无意义的 `Data`、`Info` 后缀；确实是数据快照、表单值或响应体时可以保留。

## 5. 路由与 URL

- URL 静态段使用小写 kebab-case。
- 动态路由段使用 `$` 加 camelCase 资源名，如 `$projectId`。
- Search Param 使用可读的 camelCase 名称，如 `pageSize`、`sortBy`、`createdAfter`。
- 避免将内部变量名或组件名直接作为 URL 设计依据。

## 6. Query 与 API 命名

- Query Key 应体现资源和查询维度，参数顺序稳定，所有影响数据结果的变量都应纳入 key。
- Query Options 命名应表达资源与操作，例如 `projectDetailQueryOptions`、`projectListQueryOptions`。
- Mutation 命名应表达业务动作，例如 `createProjectMutationOptions`、`archiveProjectMutationOptions`。
- API 生成函数名称遵循 Orval 输出，不手工重命名生成产物；业务适配函数使用明确的领域动作名称。

## 7. 测试命名

测试描述业务行为，而不是照抄实现函数名。推荐：

```ts
describe('ProjectListPage', () => {
  it('shows the empty state when there are no projects', () => {})
})
```

文件名保持与源文件关联，测试用例标题使用清晰、可读的英文或项目统一语言，不使用 `test1`、`works`、`should work` 等无信息量名称。

## 8. 缩写与命名长度

- 使用团队和领域中通用的缩写，例如 `URL`、`API`、`ID`。
- 非通用缩写应优先写全。
- 不为追求短而降低语义清晰度。
- 命名不应重复所在模块已经表达的信息，例如 `features/projects/project-project-card.tsx` 通常过度重复。
