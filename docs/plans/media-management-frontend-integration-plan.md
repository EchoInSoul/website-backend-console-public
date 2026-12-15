# 媒体管理前端接入实施计划

> 文档类型：实施计划（待评审，尚未实施）
> 目标项目：E:\full-stack\console
> 配套后端：E:\full-stack\backend
> 基线分支：development
> 本次范围：Console 媒体管理页面、媒体列表、上传、详情/预览、单项删除及导航接入。
> 核心 UI 决策：**使用项目现有 TanStack DataTable V9 表格布局，不采用文件管理器式缩略图网格作为主列表。**

---

## 1. 目标与总体方案

在 Console 中增加独立的后台媒体管理模块，使管理员可以查看媒体、筛选和分页、上传新媒体、查看详情/预览，以及删除单项媒体。

页面沿用 Console 已有应用外壳、页面 Header、工具栏、TanStack DataTable V9、表单、DialogFrame、ConfirmDialog、Toast、国际化和 API 数据层，不另起一套媒体管理 UI。

数据流固定为：

Media Page → Media Feature Query/Mutation → Orval Generated API → Axios → Backend

- Orval 生成文件是 API 契约来源，禁止手工修改。
- TanStack Query 管理服务端数据、缓存、请求取消和 Mutation 状态。
- TanStack DataTable V9 负责表格行列模型及交互；业务页面负责筛选条件、工具栏和媒体操作。
- React Hook Form + Zod 负责上传表单 UX 校验；后端仍是文件格式、大小和内容安全校验的最终权威。
- Console 只运行 SPA，通过 Axios 调用后端，不引入 SSR、BFF、Server Functions 或 Server Routes。

## 2. 已核对的项目现状

### 2.1 Console 现有基础设施

| 能力        | 当前实现/位置                                            | 本次策略                                 |
| ----------- | -------------------------------------------------------- | ---------------------------------------- |
| 表格        | src/components/ui/data-table/ 中的 TanStack DataTable V9 | 直接复用                                 |
| 表单        | React Hook Form + Zod + 项目 Field/Form 组件             | 上传表单复用                             |
| 弹窗        | DialogFrame、ConfirmDialog                               | 上传与删除确认复用                       |
| API         | Axios + Orval                                            | 使用生成的媒体 API                       |
| 服务端状态  | TanStack Query                                           | Media Feature 自己维护 Query Key / Hooks |
| 路由        | TanStack Router authenticated 路由组                     | 新增受保护媒体页面                       |
| 国际化      | src/integrations/i18n/locales/zh-CN.json、en.json        | 新增文案双语                             |
| Storage URL | src/integrations/api/storage-url.ts 的 resolveStorageUrl | 复用                                     |
| 头像上传    | Account Profile 已使用媒体上传 API                       | 参考接线，不依赖 Account Feature         |

目前尚未发现 src/features/admin/media 媒体管理业务模块和独立媒体管理页面。

侧边栏定义位于 src/app/layouts/console-sidebar/console-sidebar-data.ts，已有 Account 与 Users 项；媒体管理需要增加独立导航项，并同步更新 ConsoleSidebarTo 类型和中英文文案。

### 2.2 已生成的媒体 API

已核对 Orval 文件 src/integrations/api/generated/media/media.ts，生成函数包括：

| 函数                                    | HTTP                       | 用途           |
| --------------------------------------- | -------------------------- | -------------- |
| listMedia(params?, options?)            | GET /api/v1/media          | 分页列表       |
| uploadMedia(body, options?)             | POST /api/v1/media         | multipart 上传 |
| getMedia(id, options?)                  | GET /api/v1/media/{id}     | 详情           |
| deleteMedia(id, options?)               | DELETE /api/v1/media/{id}  | 删除单项       |
| getStorageObject(storageKey, options?)  | GET /storage/{storageKey}  | 读取 Blob      |
| headStorageObject(storageKey, options?) | HEAD /storage/{storageKey} | 读取内容响应头 |

已核对生成类型：

- MediaListResponse：data 包含 items、total、page、pageSize、totalPages。
- MediaListItem：id、originalName、mimeType、mediaType、size、access、width、height、createdAt、url。
- MediaDetail：列表字段加 fileName、extension、provider、storageKey、updatedAt。
- ListMediaParams：page、pageSize、mediaType、originalName、createdFrom、createdTo、minSize、maxSize、sortBy、sortOrder。
- UploadMediaBody：file: Blob | File，可选 access。

这些类型只作为当前生成契约基线。实施前若 Backend OpenAPI 或 Orval 生成结果有变化，应以最新生成结果为准，不复制 DTO 到业务 Feature。

### 2.3 Backend 媒体能力

媒体模块位于 backend/src/features/media，目前已有：

| Method | Path                   | 功能           |
| ------ | ---------------------- | -------------- |
| POST   | /api/v1/media          | 上传           |
| GET    | /api/v1/media          | 分页列表       |
| GET    | /api/v1/media/{id}     | 详情           |
| DELETE | /api/v1/media/{id}     | 删除           |
| GET    | /storage/{storage_key} | 读取媒体内容   |
| HEAD   | /storage/{storage_key} | 读取媒体响应头 |

媒体类型：image、video、audio、document；访问模式：public、private。上传 access 可选，默认行为以当前服务实现为准，前端不得自行假定。

列表参数约束：

- page 从 1 开始。
- pageSize 为 1–100。
- mediaType 为媒体类型筛选。
- originalName 长度 1–255。
- createdFrom、createdTo 使用 Unix 秒。
- minSize、maxSize 使用非负字节数。
- sortBy 当前固定 createdAt。
- sortOrder 为 asc / desc，默认 desc。

上传使用 multipart/form-data，file 必需，access 可选。后端通过流式解析、文件实际格式识别、MIME/大小及图片元数据校验进行最终验证。前端校验只用于尽早反馈，不构成安全边界。

删除为物理删除：数据库记录删除，相关 media_meta 引用按后端既有策略处理；底层文件删除失败不会回滚已经完成的数据库删除。因此 UI 必须明确这是不可逆操作，不应暗示有回收站或恢复能力。

---

## 3. 阻塞性安全前置条件

### 3.1 上传接口缺少管理员权限中间件

已直接核对 backend/src/features/media/http/mediaRoutes.ts：

- 列表、详情使用 userAuth + adminGuard。
- 删除使用 userAuth + adminGuard + userCsrf。
- 上传当前使用 userAuth + userCsrf + multipart/content-length/concurrency，**没有挂载 adminGuard**。

因此，仅凭 Console 页面位于 authenticated/admin 路由组，并不能保证上传 API 只允许管理员调用。前端路由守卫不是 API 授权机制。

**处理要求：**

1. 在前端媒体上传功能对真实环境开放前，必须由 Backend 单独确认并修复上传路由的管理员授权契约，或提供有明确安全依据的等价设计。
2. 修复应在 Backend 项目独立实施、测试和审查；本 Console 计划不直接修改 Backend。
3. Backend 应补充非管理员上传被拒绝的路由集成测试，并核对 OpenAPI 对应 401/403 契约。
4. Console 阶段 0 记录该问题；阶段 3 可先在 mock/测试环境开发，但不得把当前缺少管理员保护的上传接口视为满足上线安全条件。
5. 最终验收必须确认 Backend 修复已合并并部署到目标环境；否则上传入口保持禁用。不能以隐藏按钮或前端角色判断代替修复。

### 3.2 私有媒体读取

私有媒体内容不能简单依赖原生 img/video src 处理需要 Session/CSRF 的请求。媒体内容预览必须先通过现有 Axios API Client 请求，再使用返回 Blob 创建临时 Object URL。

实施前需核对 mediaContentRoutes.ts、读取 Handler 与 OpenAPI 对私有内容的鉴权/CSRF 要求，尤其是 GET/HEAD 对私有媒体是否需要 CSRF Header。前端按后端实际契约调用，不猜测。

Object URL 必须有明确生命周期：媒体切换、请求取消、预览关闭、组件卸载时撤销；不能把临时 Object URL 写入 Query Cache 或持久化存储。

---

## 4. 本次范围与明确不做

### 4.1 第一版要做

1. 媒体管理路由和侧边栏入口。
2. 媒体列表 DataTable V9：服务端分页、媒体类型筛选、文件名搜索、创建时间排序。
3. 上传 Dialog：文件选择、媒体访问模式选择、基础校验、上传状态和错误反馈。
4. 媒体详情/预览：展示元数据；支持图片预览，其他类型按浏览器能力提供预览或下载/打开入口。
5. 单项删除：ConfirmDialog 确认、Mutation、列表缓存失效。
6. zh-CN / en 双语。
7. Query、Mutation、表格、上传表单、预览资源生命周期和页面状态测试。

### 4.2 第一版不做

- 不做文件资源管理器式缩略图网格作为主视图；缩略图可作为表格文件名列的辅助内容。
- 不做批量删除：Backend 当前没有批量删除 API。
- 不做媒体重命名、修改访问权限、编辑元数据：当前没有对应 API。
- 不做文件夹、目录树、标签管理、拖拽移动。
- 不做回收站、恢复、软删除或删除保护；当前后端删除语义是物理删除。
- 不做媒体引用关系编辑、文章/页面媒体选择器或全站资源选择器。
- 不做断点续传、分片上传、并行多文件上传、上传队列管理。
- 不做服务端不存在的排序字段；当前只允许按 createdAt 排序。
- 不引入第二套上传库、数据请求库或表格库。
- 不修改通用 DataTable、Dialog、Form 组件以容纳媒体业务逻辑。
- 不修改 Backend 代码；后端安全前置修复另行安排。
- 不修改用户当前工作区中的其他业务改动。

---

## 5. Feature 结构与职责

建议新增以下最小结构，实际以阶段 0 核对结果为准，不为凑目录创建空文件：

src/features/admin/media/

- public.ts
- api/media-queries.ts
- api/media-mutations.ts
- api/media-keys.ts（若与 queries 合并更简单，可不单独创建）
- components/media-table.tsx
- components/media-table-columns.tsx（仅在列定义确需拆分时创建）
- components/media-toolbar.tsx
- components/media-upload-dialog.tsx
- components/media-preview.tsx
- components/media-detail-content.tsx
- pages/media-page.tsx
- schemas/media-upload-schema.ts
- utils/media-formatters.ts（仅放确有复用价值的纯函数）

遵守当前 Feature Architecture Guard：

- 业务路由只从 #/features/admin/media 公共入口导入。
- Feature 内部组件、Query、Mutation 可在本 Feature 内部引用。
- 不从其他 Feature 深层导入内部实现。
- 不让 components/ui、components/shared、lib 反向依赖 Media Feature。
- 不让 Media Feature 依赖 Account Profile Feature；直接使用生成的媒体 API。
- 生成 API 类型从 #/integrations/api/generated/model 导入。
- API 函数从生成的 media API 模块导入，最终路径以当前导出约定核实。
- 不复制 Orval DTO，不手工编辑 generated 文件。

公共入口只导出路由需要的页面组件或必要公开类型，不把内部文件全部导出。

---

## 6. 页面布局与表格交互

### 6.1 页面结构

媒体管理页面与现有 Users 管理页使用同一层级和视觉约定：

1. ConsoleShell 提供全局导航和主内容区。
2. 页面 Header：左侧主标题与简短说明；右侧只放有实际价值的辅助信息。
3. Table Toolbar：搜索文件名、媒体类型筛选、上传按钮；更多筛选按实际使用频率决定。
4. TanStack DataTable V9：媒体数据表格。
5. 详情/预览采用现有 Dialog/Sheet 体系；阶段 0 对照当前组件能力后确定，不新增基础组件。

主列表使用表格而不是大面积缩略图网格。图片缩略图可在文件名列中作为小尺寸辅助预览；非图片类型显示对应类型图标或通用文件标识。

### 6.2 建议列

| 列        | 字段                    | 说明                                     |
| --------- | ----------------------- | ---------------------------------------- |
| 媒体      | originalName、mediaType | 文件名为主，类型标识为辅                 |
| MIME 类型 | mimeType                | 可按窄屏策略隐藏                         |
| 文件大小  | size                    | 统一格式化为 B / KiB / MiB               |
| 访问权限  | access                  | Public / Private，颜色只表达真实权限语义 |
| 尺寸      | width、height           | 有值时展示，无值显示占位符               |
| 创建时间  | createdAt               | Unix 秒转换为本地化日期时间              |
| 操作      | id                      | 详情/预览、删除                          |

列默认可见性、窄屏隐藏规则和排序 UI 应遵循当前 TanStackDataTable V9 实际 API，不使用旧 V8 的 useReactTable 等接口。

### 6.3 列表查询和筛选

- 使用后端分页；Query Key 包含规范化后的完整请求参数。
- 搜索使用 originalName，先 trim；空字符串不传 API。
- 媒体类型筛选对应 mediaType。
- 排序只允许 createdAt，传递 sortBy: createdAt 与 sortOrder。
- 时间范围使用 Unix 秒；日期选择器转换边界时明确时区和包含/不包含语义，避免把毫秒误传为秒。
- 大小筛选单位统一为字节；UI 可提供可理解单位，但 API 参数必须转换成整数 bytes。
- 后端返回 page、pageSize、total、totalPages，分页器展示服务端元数据。
- 请求接收 TanStack Query AbortSignal 并传入 Orval API options。
- 搜索/筛选变化时回到第一页；URL 是否承载筛选条件需阶段 0 对照 Users 路由约定后决定，不另造路由状态规范。
- 对分页越界错误按项目现有模式校正页码并有限重试，错误码以实际契约为准。

### 6.4 行操作

每行只提供当前 API 支持的操作：查看详情/预览、删除。不出现编辑、重命名、移动、复制链接权限设置等没有后端契约的操作。

---

## 7. 上传流程

### 7.1 表单内容

使用现有 DialogFrame + React Hook Form + Zod：

- 文件：必填，单文件。
- 访问模式：public / private；默认值必须先核对后端默认规则。
- 提交按钮：提交中禁用，避免重复上传。
- 关闭行为：上传进行中是否允许关闭遵循现有 Dialog 规范；若允许关闭，应中止请求并处理后端取消语义，不得假装上传已完成。

### 7.2 前端校验

- 文件不能为空。
- 根据后端公开的允许类型、大小限制做 UX 级提示。
- 图片可读取尺寸用于提示，但不能将前端 MIME、扩展名或文件名作为真实格式判断。
- 不硬编码部署环境可能调整的最大文件大小；若后端没有向前端暴露运行时限制配置，则首版只做基础提示，最终限制以服务端响应为准。
- 浏览器 multipart 请求由 Axios/浏览器负责生成 boundary。Orval 当前生成函数设置 multipart Content-Type，实施时用真实浏览器请求验证 boundary；如需调整，应在 API client/mutator 层按项目规范处理，不手改 generated 文件。

### 7.3 Mutation 与反馈

- 使用生成的 uploadMedia。
- 使用统一 API 错误归一化，不在组件内重复解析 Axios 错误结构。
- 成功后关闭 Dialog、重置表单，并失效媒体列表 Query。
- 新上传媒体默认不自动跳转，避免额外打断流程。
- 失败保留用户已选文件，显示可理解的字段级或表单级错误。
- 上传取消/网络中断不能误报成功；取消按取消状态处理，不当作普通未知错误 Toast。
- 不在日志、Toast 或持久化状态中记录文件内容或敏感私有 URL。

---

## 8. 详情、预览与 Storage URL

### 8.1 详情数据

点击行详情时调用 getMedia(id)，详情 Query 使用独立 Query Key。列表项可先展示基础信息，最终详情以详情 API 为准。

展示：原始文件名、媒体类型、MIME、文件大小、访问模式、图片宽高、创建时间、更新时间、扩展名等元数据。Storage Provider 内部实现细节不作为主要用户信息。

### 8.2 public/private 媒体读取

- public 媒体可使用 resolveStorageUrl(url) 解析后端返回的 root-relative /storage/... URL。
- private 媒体使用 Axios 生成 API 的 getStorageObject(storageKey, { signal }) 获取 Blob，再创建 Object URL。
- private 读取复用 Axios Session/CSRF 机制；具体 GET 是否要求 CSRF，以 Backend 内容路由实际中间件为准。
- 不将 private Storage URL 直接作为原生元素 src 来绕开 Session 请求机制。
- 图片使用 img 展示；视频/音频只有在实际浏览器 MIME 和后端 Range 支持验证通过后才提供原生播放器。若 Blob 全量读取不适合大文件或 Range 无法复用，第一版提供下载/新窗口打开或明确不支持内嵌预览。
- document 不假设所有格式都能安全内嵌；浏览器不支持或风险较高的文档提供下载/打开入口。
- 预览失败显示可理解状态：无权限、资源不存在、资源不可用、浏览器不支持等；实际映射以错误码为准。

### 8.3 Object URL 生命周期

必须实现并测试：

1. 开始新预览时取消旧请求。
2. 新 Blob 生成 Object URL 后，仅由当前预览实例持有。
3. 切换媒体、关闭预览、组件卸载时调用 URL.revokeObjectURL。
4. 旧请求晚于新请求返回时，不得覆盖当前预览，也不得泄漏 Object URL。
5. Query Cache 只缓存媒体元数据，不缓存 Object URL。
6. 不把 Blob 或 Object URL 放进 Zustand、localStorage、sessionStorage 或 URL query。

---

## 9. 删除流程

- 使用现有 ConfirmDialog。
- 确认文案明确文件会被永久删除，且当前后端没有回收站/恢复能力。
- 只有用户明确确认后才调用 deleteMedia(id)。
- 删除 pending 时禁用重复确认。
- 成功后关闭确认框并失效媒体列表、对应详情 Query。
- 若当前预览媒体被删除，关闭预览并撤销 Object URL。
- 若返回资源不存在，刷新列表并显示资源已不存在的反馈。
- 删除失败不得静默吞错；ConfirmDialog 的 rejection 行为遵循项目约定，在调用侧捕获、归一化并显示。
- 不提供批量删除 UI。

---

## 10. Query Key、Mutation 与错误处理

### 10.1 Query Key

建议包含 mediaKeys.all、mediaKeys.lists()、mediaKeys.list(params)、mediaKeys.details()、mediaKeys.detail(id)。

参数先规范化，Query Key 与实际 API 参数使用同一份规范化结果，避免空字符串、默认值和参数顺序导致缓存重复。

### 10.2 Mutation 缓存策略

| Mutation          | 成功后                                         |
| ----------------- | ---------------------------------------------- |
| 上传              | invalidate 媒体列表                            |
| 删除              | invalidate 媒体列表；移除/失效对应详情         |
| 详情读取          | 不触发其他缓存写入                             |
| Storage Blob 读取 | 不进入 Query Cache，由预览组件管理资源生命周期 |

优先精准失效，不为简单列表刷新编写复杂的多页缓存手动拼接逻辑。

### 10.3 错误反馈原则

使用项目现有 normalizeApiError() / ApiError 机制，不新建 HTTP 错误解析体系。

至少覆盖：

- AUTH_REQUIRED：交给全局认证处理，不在 Media Feature 重复 Toast 或导航。
- ROLE_FORBIDDEN：交给全局权限拒绝处理；同时作为后端上传授权前置验证重点。
- CSRF_TOKEN_INVALID：交由现有 CSRF 拦截器处理；最终失败显示统一反馈。
- RATE_LIMITED：提示操作过于频繁，可稍后重试。
- VALIDATION_ERROR：映射文件/表单字段或表单级错误。
- UNSUPPORTED_MEDIA_TYPE、媒体文件过大等实际错误码：提示文件类型/大小不符合要求。
- 文件缺失、multipart 无效、Content-Length 缺失：提示重新选择文件或检查上传请求。
- MEDIA_UNAVAILABLE / 503：服务暂不可用，提供重试。
- 媒体不存在或实际对应错误码：提示资源已不存在并刷新列表。
- 网络错误、取消请求和未知错误：区分用户取消与真实失败，不暴露服务端内部细节。

错误码名称以 Backend 实际错误定义及 Console ApiError 映射为准；实施阶段必须核对 backend/src/features/media/errors/mediaErrors.ts 和 Console 当前错误映射后补齐，不凭本计划中的示例拼写直接写代码。

---

## 11. 路由、导航和国际化

### 11.1 路由

新增 authenticated 媒体管理路由，预期 URL 为 /media（阶段 0 核对当前路由命名和权限守卫后确定）。

- 路由放在现有 authenticated route group。
- 使用现有管理员访问守卫，不创建第二套角色状态。
- 页面组件从 #/features/admin/media 公共入口导入。
- 不修改生成的 src/routeTree.gen.ts 手工内容；由 TanStack Router 生成流程更新。

### 11.2 侧边栏

调整 src/app/layouts/console-sidebar/console-sidebar-data.ts：增加 Media 导航项和 ConsoleSidebarTo 类型，并补充侧边栏测试（如有）。使用项目已有 Lucide 图标，不引入重复图标依赖。

### 11.3 国际化

所有用户可见文案进入：

- src/integrations/i18n/locales/zh-CN.json
- src/integrations/i18n/locales/en.json

建议命名空间 admin.media.*，覆盖页面标题、说明、上传按钮、搜索、筛选、表格列、空态、加载/错误态、文件类型、访问权限、大小/时间格式、上传状态、详情/预览、下载/打开、删除确认和导航名称。

不得在组件内写死唯一语言文案，不得只更新一个 Locale。

---

## 12. 预计文件变更范围

以下是计划范围，不代表所有文件必然新增；阶段 0 以当前仓库真实目录、路由约定和导出方式为准。

### 12.1 新增

- src/features/admin/media/**：Media Feature。
- src/routes/_authenticated/media.tsx 或当前项目约定的等价路由文件。
- 对应 Feature API、组件、Schema、页面测试。
- 必要的路由测试。

### 12.2 修改

- src/app/layouts/console-sidebar/console-sidebar-data.ts：导航项和 To 类型。
- zh-CN.json、en.json：媒体管理文案。
- 如有必要，调整现有 Storage API 封装或 Axios mutator；仅在验证证明存在问题时修改。
- 如有必要，更新媒体 API 错误映射；优先复用现有错误体系。

### 12.3 明确不修改

- Orval 生成文件（除非从 Backend OpenAPI 重新生成，且生成流程独立、可审查）。
- src/routeTree.gen.ts 手工内容。
- 通用 DataTable V9 核心实现，除非阶段 0 发现确实缺少可泛化的必要能力；若需扩展另行评审。
- 通用 Dialog/Form 基础组件。
- Backend 代码。
- 当前工作区中已有的用户管理、Account、i18n 等未提交修改，除非媒体接入确实需要且经过单独核对；不得覆盖或回滚这些改动。

---

## 13. 分阶段实施步骤

### 阶段 0：只读核对与契约冻结

1. 核对 TanStackDataTable 实际导出、列定义、分页、排序、空态和行操作 API；不按旧 V8 API 设计。
2. 核对 Users Feature 目录、Query/Mutation、页面 Header、Toolbar 和表格接线方式。
3. 核对 authenticated 路由文件命名、权限守卫调用方式和 route path。
4. 核对 DialogFrame、ConfirmDialog、Sheet、Form、Field、File Input/Dropzone 是否已有可复用实现。
5. 核对 Axios mutator 对 multipart boundary、AbortSignal、Blob responseType 的处理。
6. 核对 Backend 媒体错误码、Storage GET/HEAD 对 public/private 的 Session/CSRF 中间件。
7. 核对上传管理员权限缺失的 Backend 修复状态；未解决则记录为上线阻塞。
8. 核对 i18n JSON 当前结构，避免与用户当前未提交的 i18n 变更冲突。
9. 输出阶段 0 核对记录后再开始实现；本阶段不改 Backend。

验收：API 字段、错误码、鉴权要求、路由约定、表格 API 和上传请求行为都有明确依据。

### 阶段 1：Media Feature 数据层

1. 创建 src/features/admin/media 最小 Feature 结构和 public.ts。
2. 定义 Media Query Key 和参数规范化函数。
3. 实现列表 Query，传递 signal，返回生成类型的 data。
4. 实现详情 Query，传递 signal。
5. 实现上传 Mutation，接入生成的 upload API。
6. 实现删除 Mutation，接入生成的 delete API。
7. 使用现有 ApiError 归一化能力；仅在确有缺口时增加媒体错误映射。
8. 为 Query Key、参数规范化、signal、Mutation 缓存失效和错误映射补测试。

验收：数据层不依赖页面，不复制 DTO，不跨 Feature 深层导入；Query/Mutation 可独立测试。

### 阶段 2：媒体列表页面与 DataTable V9

1. 新增 Media 页面骨架并接入现有页面 Header 布局。
2. 使用 TanStack DataTable V9 定义列。
3. 接入后端分页，正确显示 total、page、pageSize、totalPages。
4. 接入 originalName 搜索、mediaType 筛选和 createdAt 排序。
5. 时间和大小筛选若实现，必须有正确的 Unix 秒/字节转换和清晰交互。
6. 接入加载、空列表、首次加载失败、后台刷新失败状态。
7. 增加行详情/预览、删除操作入口。
8. 处理窄屏列可见性，不把页面改成缩略图网格。

验收：分页、搜索、筛选、排序都真实作用于 API；Query Key 与请求参数一致；无客户端假分页；表格风格与 Users 管理一致。

### 阶段 3：上传 Dialog

1. 复用 DialogFrame、RHF、Zod 和现有表单字段组件。
2. 实现单文件选择和访问模式字段。
3. 添加前端 UX 校验，但不复制后端格式校验作为安全依据。
4. 验证 multipart boundary、Content-Length、AbortSignal 和真实浏览器上传行为。
5. 实现提交 pending、成功关闭/重置、失败保留输入和取消处理。
6. 成功后失效媒体列表 Query。
7. 测试图片、视频、音频、文档类别的可接受样本与后端拒绝样本。
8. 只有 Backend 上传管理员权限修复已经确认时，才允许把该入口作为可上线功能启用。

验收：上传请求经过现有 Axios Client；成功后列表刷新；取消/失败不误报成功；上传权限由 Backend 强制保证。

### 阶段 4：详情与预览

1. 实现详情 Query 与详情 UI。
2. public 资源使用 resolveStorageUrl。
3. private 资源使用 Axios Blob API，按实际后端要求带 Session/CSRF。
4. 为图片实现预览；视频/音频/文档按验证结果决定原生预览或下载/打开。
5. 实现 Object URL 创建、切换、取消和 revoke 生命周期。
6. 测试请求竞态、预览关闭、卸载、错误状态和资源不存在。

验收：私有资源不绕过 Axios Session 机制；Object URL 无泄漏；不支持的媒体类型有明确回退。

### 阶段 5：删除

1. 接入 ConfirmDialog。
2. 删除文案说明物理删除且不可恢复。
3. 接入 delete Mutation。
4. 成功后刷新列表和详情缓存。
5. 删除当前预览项时关闭预览并撤销 URL。
6. 测试重复点击、失败、资源已不存在和列表分页边界。

验收：仅在用户确认后发送请求；失败有反馈；不存在批量删除入口。

### 阶段 6：路由、导航、国际化和集成验证

1. 注册 authenticated 媒体管理路由。
2. 增加侧边栏入口和 To 类型。
3. 补齐 zh-CN / en 文案。
4. 验证管理员与非管理员访问页面及 API 的行为。
5. 运行相关单元/组件/路由测试。
6. 运行项目完整质量检查。
7. 检查 git diff，确保变更范围只包含媒体接入相关文件和必要的共享 API 修复。

验收：页面可从侧边栏进入；刷新路由正常；中英文完整；管理员授权由后端保障；全量检查通过。

---

## 14. 测试与质量门禁

### 14.1 单元测试

- Query Key 参数规范化：默认值、空字符串、边界值。
- Query：请求参数映射、AbortSignal 传递、响应 data 解包。
- Mutation：上传/删除成功后的缓存失效。
- Formatter：字节单位、Unix 秒、空宽高。
- Schema：无文件、UX 限制、允许访问模式。
- Error mapping：实际媒体错误码映射。

### 14.2 组件测试

- 列表加载、空态、错误态、分页、搜索和媒体类型筛选。
- 不同媒体类型行内容展示。
- 上传 Dialog 的选择、校验、pending、成功、失败、取消。
- 详情数据展示。
- public/private 预览路径。
- Object URL 切换、卸载与 revoke。
- 删除确认、取消、成功、失败。
- 侧边栏导航与路由。

### 14.3 集成/手动验证

1. 管理员登录后访问媒体列表。
2. 非管理员不能通过 API 上传、列表、详情或删除媒体。
3. 上传 public 图片并在列表/预览显示。
4. 上传 private 图片并通过 Session 请求预览。
5. 不支持格式、超限文件、错误 multipart 请求有明确反馈。
6. 搜索、类型筛选、服务端分页和排序行为正确。
7. 删除后列表和详情状态同步。
8. 页面刷新、直接访问 /media、返回导航均正常。
9. 中英文切换后无缺失文案。
10. 取消上传/预览不会产生误报或 Object URL 泄漏。

### 14.4 项目质量检查

按项目当前脚本执行，至少包括相关 Vitest 测试、TypeScript 类型检查、ESLint、Prettier、pnpm check、pnpm build，以及项目已有的 Orval/API 生成一致性检查。

如果检查失败，区分本次变更引入的问题与基线已有问题，不通过修改无关文件掩盖问题。

---

## 15. 风险与决策记录

| 风险                                  | 影响                           | 处理                                                |
| ------------------------------------- | ------------------------------ | --------------------------------------------------- |
| 上传路由当前缺少 adminGuard           | 非管理员可能调用上传 API       | Backend 安全修复为上线阻塞条件                      |
| 私有媒体读取鉴权/CSRF 细节未完整冻结  | 预览可能 401/403               | 阶段 0 核对 Storage 路由和中间件                    |
| Orval multipart Content-Type/boundary | 上传可能因 boundary 缺失失败   | 浏览器真实请求验证，必要时修正 mutator 层           |
| 大视频/音频使用 Blob 全量读取         | 内存占用和预览体验问题         | 第一版优先支持图片预览，其他类型按验证结果下载/打开 |
| 上传大小可能随部署配置变化            | 前端硬编码与服务端不一致       | 不把 UX 限制当安全边界，以后端响应为准              |
| 删除是物理删除且文件清理尽力执行      | 删除不可恢复，物理文件可能残留 | 确认文案准确，不承诺回收站/恢复                     |
| 当前工作区存在用户未提交修改          | 可能覆盖用户工作               | 只新增本计划；实施前重新检查 git status             |

### 已确认决策

- 主列表使用 TanStack DataTable V9，不做缩略图网格主视图。
- 复用现有表单、DialogFrame、ConfirmDialog 和 Query/API 体系。
- 首版只做单项删除，不做批量删除。
- 首版不做重命名、编辑、移动、文件夹、权限更新。
- private 资源预览走 Axios Blob，不直接依赖原生跨域 URL 请求。
- 不修改 Backend；上传管理员授权缺失作为独立 Backend 安全前置条件。
- 先评审计划，再开始实施；本文件不代表授权直接修改业务代码。

---

## 16. 当前工作区保护与实施约束

本计划写入前确认 Console 当前分支为 development，工作区已有多项未提交修改，涉及 Users、Account、i18n、Router 和测试文件。

后续实施必须：

1. 不执行 git reset、git checkout --、git clean 等会覆盖或清理用户工作区的命令。
2. 不切换分支。
3. 不修改与媒体接入无关的现有变更。
4. 每阶段开始前检查 git status --short 和目标文件当前内容。
5. 若需修改当前已被用户修改的文件（例如 i18n JSON 或侧边栏），先读取并基于当前工作区内容做最小增量修改。
6. 不手工修改生成文件。
7. 计划获批后再开始阶段 0；在阶段 0 完成并复核之前，不批量创建业务代码文件。

**本次文档写入范围仅为：**

docs/plans/media-management-frontend-integration-plan.md
