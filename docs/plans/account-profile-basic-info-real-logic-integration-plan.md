# Account / Profile 基本信息真实逻辑接入计划

> 版本：v1.2  
> 状态：待审查，未批准实施  
> 项目：E:\full-stack\console + E:\full-stack\backend  
> Console 页面：/account/profile  
> 核心页面：src/features/account/profile/pages/profile-settings-page.tsx  
> 日期：2026-12-15

## 1. 目标与背景

本计划承接已存在的《account-profile-real-data-integration-plan.md》v1.3。该 v1.3 是 Profile 顶部 Header 与 Sessions Summary 的既有实施基线；本计划不重做 Header，也不改变其已接入的真实当前用户信息、有效会话数、最近活动和用户私有 Query 缓存清理逻辑。

本计划只处理 Profile 页面下方“个人资料 → 基本信息”卡片中的五项字段，将当前演示内容替换为当前登录用户的真实数据，并为允许用户修改的字段接入真实写入流程。

**五项字段固定为：昵称、用户名、头像、角色、注册时间。没有第六项。**

目标结果：

1. 五项信息全部来自后端当前登录用户资料，不再出现示例昵称、占位用户名、示例角色或固定注册时间。
2. 昵称可以修改并保存到后端；注册页和 Profile 共用同一份前端昵称校验规则。
3. 头像可以查看、替换和移除；采用现有 Media 上传接口与当前用户资料更新接口组成的两步流程。
4. 头像文件在 Console 前端选择时限制为 **2 MiB（2,097,152 字节）**；该限制仅用于前端交互，不修改 Backend 的 Media 大小配置。
5. 昵称保存、头像上传并绑定、头像移除共用 Profile 页面内部的一把前端并发锁，避免本页面的资料写操作同时执行；不增加 Backend 并发控制机制。
6. 用户名、角色、注册时间按后端规则展示为只读字段，不提供虚假的编辑入口。
7. 昵称或头像保存成功后，当前用户 Query 缓存同步更新，使 Profile Header、基本信息卡片以及其他读取当前用户的组件立即显示相同数据。
8. 不破坏现有 Auth、CSRF、Session、路由守卫、头像媒体引用和 Media 文件验证规则；本计划不新增 Backend API、不修改数据库或 Backend 代码。

## 2. 本次范围与明确不做

### 2.1 本次包含

- 基本信息卡片五个字段的真实展示。
- 阶段 B 的昵称编辑、共享规则校验、保存、取消和保存状态。
- 阶段 C 的头像图片选择、2 MiB 前端大小预检、上传、绑定、替换、移除和失败处理。
- 用户名、角色和注册时间的只读展示。
- 注册表单与 Profile 共用的前端昵称校验模块。
- Profile 所有资料写操作共用一把前端并发锁。
- 使用现有当前用户 Query 的缓存更新。
- Profile 页面、共享昵称校验、Mutation 与并发锁的 Console 测试。
- 复核现有 Backend API 契约和测试，确认两步流程仍遵守现有权限与媒体校验规则；不为本计划修改 Backend 源码。

### 2.2 本次明确不做

- 不修改 Profile 顶部 Header 的视觉结构和已接通的数据逻辑。
- 不修改邮箱、密码、Session、账户安全等其他页面或流程。
- 不开放用户自行修改用户名、角色、注册时间、邮箱、账户状态。
- 不开放管理员资料管理页面的行为或权限。
- 不改造媒体库管理 UI，不增加通用图片管理器。
- 不新增 POST /api/v1/user/me/avatar 等头像协调上传 API。
- 不新增 Media Feature 与 Users Feature 之间的上传协调、公共导出或组合根接线。
- 不修改 Backend 源码、OpenAPI 契约、数据库表结构或迁移。
- 不改变 Backend 的 MEDIA_MAX_IMAGE_SIZE 配置；2 MiB 只作为 Console 前端头像选择限制。
- 不增加 Backend 锁、数据库锁、版本号、跨设备并发控制或其他服务端并发机制。
- 不自动删除被替换或移除的旧头像 Media 记录及物理文件；本轮只更新用户头像引用关系。
- 不手工修改 Orval 生成文件，也不重新生成没有契约变化的 API 文件。
- 不引入新的认证状态、请求客户端或数据请求框架。
- 不在计划批准前改动业务代码。

## 3. 当前代码探索结果

### 3.1 Console 当前页面

文件：src/features/account/profile/pages/profile-settings-page.tsx

顶部 Header 已从 Auth 的 currentUserQueryOptions 读取真实用户信息，并使用 resolveStorageUrl() 处理头像地址；Header 右侧已读取当前用户 Sessions Summary。它们属于 v1.3 既有范围。

下方基本信息卡片当前仍有演示值：

| 字段     | 当前实现                           | 当前问题                             |
| -------- | ---------------------------------- | ------------------------------------ |
| 昵称     | Input 使用 defaultValue="示例用户" | 未绑定当前用户，也没有保存行为       |
| 用户名   | 固定文本 user_placeholder          | 未展示真实 username                  |
| 头像     | 只显示默认 AvatarFallback          | 未展示当前头像，也没有上传或移除入口 |
| 角色     | 固定文本“示例角色”                 | 未展示真实 role                      |
| 注册时间 | 固定文本 2026-01-01 09:00          | 未使用真实 createdAt                 |

现有 Profile 页面测试已覆盖 Header 的真实用户、头像 URL 解析、头像 fallback、Sessions 查询和相关错误状态；但测试仍断言基本信息卡片存在“示例角色”，需要删除该演示断言并增加基本信息卡片测试。另一个路由集成测试 src/routes/-console-page.integration.test.tsx:119 当前通过昵称 textbox 断言资料卡片；阶段 A 将昵称改为只读文本后，该断言会失败，必须同步改为断言真实用户资料文本，不再查找 textbox。

### 3.2 当前用户查询与字段

- 当前用户 API：GET /api/v1/user/me。
- Orval 函数：getCurrentUser()。
- Console 封装：fetchCurrentUser()。
- Query Options：currentUserQueryOptions。
- 公共入口：#/features/auth。
- 当前用户类型已经包含 id、username、email、nickname、avatar、role、status、createdAt、updatedAt。
- avatar 为 null 或 { mediaId, url }。
- role 为 admin 或 user。
- createdAt 为 Unix 秒级时间戳。

Profile 应继续复用 currentUserQueryOptions，不新增重复的“Profile 当前用户”查询。

### 3.3 后端资料更新能力

现有 PATCH /api/v1/user/me 已经支持当前用户自助修改：

- nickname：可选字段，后端会 trim，按 Unicode 码点检查 2–20 个字符，并校验允许的字符集。
- avatarMediaId：可选 UUID 或 null。UUID 表示绑定头像媒体；null 表示清除头像关联。
- 未知字段会被 strict schema 拒绝，因此 username、role、createdAt 不能通过此接口修改。
- 路由要求已登录 Session 和 CSRF；Console 现有 Axios 拦截器负责可信 API 写请求的 CSRF Token，不应在页面组件中手工维护 CSRF。
- 更新成功返回最新 User DTO。

已检查到的相关文件：

- Backend：src/features/users/handler/userHandlers.ts
- Backend：src/features/users/http/authRoutes.ts
- Backend：src/features/users/schemas/userHttpSchemas.ts
- Backend：src/features/users/service/contracts.ts
- Backend：src/features/users/service/accountService.ts
- Backend：src/features/users/service/userAvatarResolver.ts
- Console：src/integrations/api/generated/user/user.ts
- Console：src/integrations/api/generated/model/updateCurrentUserBody.ts

### 3.4 用户名、角色和注册时间规则

- 用户名由后端创建账户时自动生成，当前格式为 user_ 前缀加随机十六进制标识。Users 自助资料更新输入不包含 username，也没有普通用户自助修改用户名的 API。本次只展示 user.username。
- 角色由后端权限系统管理，当前用户自助资料 API 不允许修改。本次只展示 user.role，并映射为“管理员”或“普通用户”。
- 注册时间由后端 user.createdAt 返回，当前用户资料 API 不允许修改。本次只展示 user.createdAt；它是 Unix 秒级时间戳，展示时必须乘以 1000 转成 JavaScript Date。
- 不得把这三项渲染成看似可编辑但保存无效的输入框或按钮。

### 3.5 头像与 Media 当前规则

Backend 已有通用上传 API：POST /api/v1/media。

- 上传采用 multipart/form-data，要求登录 Session 和 CSRF。
- 服务端会验证扩展名、声明 MIME、文件实际内容、图片元数据与大小；SVG 不在允许列表中。
- 当前支持的图片格式包括 JPEG/JPG、PNG（包括以 PNG 形式处理的 APNG）、GIF、WebP。
- 媒体访问级别可选，默认是 public；用户头像解析器明确只接受已存在、mediaType=image 且 access=public 的媒体。因此头像上传必须显式以 access=public 提交，不依赖默认值。
- 上传成功返回 MediaDetail，其中包含 media id 和 /storage/... URL。
- User 资料 DTO 的头像 URL 也是 /storage/... 根相对地址，Console 显示时必须复用 resolveStorageUrl()，不能将根相对 URL 直接交给运行在不同端口的 Console 页面。
- Backend 默认图片大小上限为 10 MiB，但可通过 MEDIA_MAX_IMAGE_SIZE 环境变量覆盖。Backend 的此限制保持不变，仍是服务端最终限制。
- **Console 对 Profile 头像另设 2 MiB 前端限制**：按所选文件的 File.size 判断，最大值为 2 * 1024 * 1024 字节；大于该值时在发出上传请求前阻止并提示。该限制不改变 Media API，也不代表其他调用方受到 2 MiB 限制。
- 即使文件通过 Console 的 2 MiB 检查，服务端仍会执行完整格式、内容、元数据和大小验证；部署配置若将服务端限制设得低于 2 MiB，服务端仍可返回 413，前端必须正常展示该错误。

头像替换与移除的现有后端行为：

- PATCH /api/v1/user/me 更新头像时，会在事务中维护用户与头像 Media 的引用关系。
- 替换头像时，旧头像的用户引用会按现有逻辑移除，再关联新头像。
- 移除头像时，用户头像引用会被移除。
- **旧 Media 数据行和对应物理文件不会因为替换或移除而删除。本计划明确接受这一暂时行为，不增加自动清理、补偿删除或后台回收任务。**
- 普通用户不能调用管理员专用的 DELETE /api/v1/media/{id}。前端不得尝试调用该接口清理旧头像或失败上传的媒体。

相关文件：

- Backend：src/features/media/handler/uploadMediaHandler.ts
- Backend：src/features/media/service/uploadMediaService.ts
- Backend：src/features/media/service/mediaFileValidator.ts
- Backend：src/features/users/service/userAvatarResolver.ts
- Backend：src/features/users/service/accountService.ts
- Console：src/integrations/api/generated/media/media.ts
- Console：src/integrations/api/storage-url.ts

## 4. 五项字段的数据和交互定义

| 字段     | 数据来源              | 是否可编辑 | 预期交互                         |
| -------- | --------------------- | ---------- | -------------------------------- |
| 昵称     | currentUser.nickname  | 是         | 编辑、校验、保存、取消           |
| 用户名   | currentUser.username  | 否         | 只读展示真实系统用户名           |
| 头像     | currentUser.avatar    | 是         | 展示、选择图片、上传并绑定、移除 |
| 角色     | currentUser.role      | 否         | 只读映射“管理员 / 普通用户”      |
| 注册时间 | currentUser.createdAt | 否         | 只读格式化展示                   |

### 4.1 昵称

- 初始值只能来自当前用户 Query 的 nickname。
- 阶段 A 只读展示真实昵称，不保留输入框、编辑按钮或没有保存行为的编辑状态。
- 阶段 B 再加入受控 Input、编辑、取消、保存和 pending 状态。
- 注册与 Profile 必须共用一份前端昵称规则，不能复制正则、长度边界或 Unicode 计数逻辑。
- 共享模块位置固定为 src/lib/validation/user-nickname.ts，对应测试为 src/lib/validation/user-nickname.test.ts。选择 src/lib/validation 是因为 Auth 与 Account/Profile 都需要依赖它；它不属于 Auth 或 Profile 任一业务 Feature，避免跨 Feature 依赖。
- 该模块应提供可复用的昵称 Schema/规则构造能力，并允许调用方注入不同的本地化错误文案。src/features/auth/schemas/register-schema.ts 和 Profile 的昵称 Schema 均从此模块复用规则。
- 共享规则与 Backend 保持一致：先 trim，按 Unicode 码点计数，长度为 2–20；字符集遵循 Backend 当前 requiredNicknameSchema 的 Unicode 字母、组合符号、十进制数字、普通空格及常见姓名分隔符规则，并维持首尾字符约束。
- 中文昵称应当正常支持；例如“张三”是合法的两码点昵称。
- 不要用 JavaScript 字符串 UTF-16 length 代替 Unicode 码点计数；共享模块使用 Array.from(value).length 或经过测试的等价实现。
- 前端共享模块只负责 Console 的注册和 Profile 表单体验；Backend 保留独立的服务端权威校验，本计划不尝试跨仓库共享代码。
- 保存成功后将服务端返回的完整 User 写入当前用户 Query Cache，而不是只在组件本地替换昵称。
- 若 Backend 返回 400 VALIDATION_ERROR，应读取响应 error.details 数组，只将其中 field === 'nickname' 的详情映射到昵称字段错误；其他字段错误或无字段详情的 400 按一般请求错误处理，不能把所有 400 都误报成昵称格式问题。

### 4.2 用户名

- 展示 currentUser.username 的真实值。
- 只读展示，不显示保存按钮、不做本地编辑状态。
- 说明文案可解释这是系统分配的唯一账号标识。
- 如用户名为空或当前用户资料尚未加载，不得用 user_placeholder 等示例文本填充；按加载/错误状态处理。

### 4.3 头像

- 展示 currentUser.avatar；无头像时显示现有 AvatarFallback。
- 当前头像 URL 必须 trim 后通过 resolveStorageUrl() 解析。
- 选择文件时进行前端格式预检，并检查 File.size 是否不超过 2 MiB（2,097,152 字节）；超过时立即阻止上传并提示用户。
- 前端 2 MiB 限制只作用于 Profile 头像选择，不修改 Backend MEDIA_MAX_IMAGE_SIZE。Backend 继续执行完整的权威校验，服务端 413/415 等错误必须正常处理。
- **头像写入固定采用两步流程，不增加后端协调 API**：
  1. 调用 POST /api/v1/media 上传图片，multipart 请求显式传入 access=public，从成功响应中取得 media id。
  2. 调用 PATCH /api/v1/user/me，发送 { avatarMediaId: mediaId }，将新 Media 绑定为当前用户头像。
- 替换头像和移除头像后，现有后端只更新用户头像引用关系；旧 Media 行和物理文件暂时保留，不增加任何清理动作。
- 如果第一步上传失败，不发起第二步，用户原头像保持不变。
- 如果第一步上传成功但第二步绑定失败，新上传的 Media 行和物理文件可能留下未被用户资料引用的记录。这一风险已被接受为当前方案的暂时行为：不自动删除、不尝试调用管理员专用 Media DELETE API；保留原有头像和当前用户 Cache，不把新上传文件显示为已保存头像，并提示用户绑定失败。
- 移除头像通过现有 PATCH /api/v1/user/me 发送 { avatarMediaId: null }。
- 上传后的最终资料必须由服务端返回，不能只把本地临时预览 URL 当成已保存头像。
- 头像替换和移除成功后，Header 和资料卡片应同步显示最新头像；无头像和图片加载失败均应回退到 AvatarFallback。

### 4.4 角色

- 使用 currentUser.role。
- admin 显示“管理员”；user 显示“普通用户”。
- 只读，不增加角色编辑选择器。
- 不能从前端路由、旧缓存或静态默认值推断角色。

### 4.5 注册时间

- 使用 currentUser.createdAt。
- 后端当前返回秒级 Unix 时间戳，转换为毫秒后格式化。
- 日期 Locale 通过页面中的 useLocale()（来自 src/integrations/i18n/use-locale.ts）读取 locale；当前支持 zh-CN 和 en。不要从硬编码语言、系统默认语言或 useTranslation 的翻译函数反推 Locale。
- 时区使用浏览器本地时区，由 Intl.DateTimeFormat().resolvedOptions().timeZone 取得；格式化函数显式接收 unixSeconds、locale 和 timeZone，避免在工具函数内部隐式读取环境设置。
- 不可编辑，不发送任何更新请求。
- 对不合法或缺失时间值显示明确的占位/不可用状态，不显示伪造日期。

## 5. 头像上传的已确认方案：两步调用现有接口

本节是已确定的实施方案，不再保留“新增后端协调上传 API”作为待决策项。

### 5.1 调用顺序

头像更换按以下顺序执行：

1. 前端选取文件，先验证允许的图片类型，再验证文件大小不超过 2 MiB（2,097,152 字节）。
2. 调用 POST /api/v1/media，以 multipart 上传，并显式指定 access=public。
3. 上传成功后取得响应中的 Media ID。
4. 调用 PATCH /api/v1/user/me，发送 { avatarMediaId: mediaId }。
5. 只有资料绑定请求成功，才使用返回的完整 User 更新当前用户 Query Cache，并将界面切换为新头像。

头像移除单独调用 PATCH /api/v1/user/me，发送 { avatarMediaId: null }。

整个头像更换工作流（从上传开始直到绑定成功或失败）必须持有同一把 Profile 前端并发锁，不能在两次 HTTP 请求之间释放。

### 5.2 已接受的失败与残留行为

- Media 上传请求失败：不执行资料绑定；保留旧头像和原 Cache。
- Media 上传成功、资料绑定失败：新 Media 行与物理文件可能保留，但没有被当前用户资料引用；不自动清理，不调用管理员删除 API，不增加 Backend 补偿删除逻辑。
- 绑定失败时，用户资料仍以服务端最后一次成功状态为准；前端不将新文件显示成已保存头像，不写入新 Cache，并提示绑定失败。
- 头像替换成功时，Backend 按现有事务逻辑更新头像引用；旧 Media 行与物理文件暂时保留。
- 头像移除成功时，Backend 移除用户头像引用；旧 Media 行与物理文件暂时保留。
- 不增加自动清理任务、定时回收、跨 Feature 删除调用或前端删除请求。本轮明确接受旧头像和绑定失败的新上传文件可能留存，后续如需媒体回收，另行制定独立计划。

### 5.3 前端与服务端大小限制的边界

- Profile 前端限制：文件大小小于或等于 2 * 1024 * 1024 字节才允许发出上传请求；超过上限时在浏览器本地阻止。
- 该上限是 Console 的 UI/产品限制，不是安全边界，也不改变 Backend 通用 Media API。
- Backend 仍以 MEDIA_MAX_IMAGE_SIZE 的实际部署配置为权威限制（当前默认值为 10 MiB，但可覆盖）。
- 文件通过前端检查后仍必须接受服务端验证。若服务端配置低于 2 MiB 或其他验证不通过，按服务端返回的 413/415/400 等错误展示，不绕过、不重试其他上传路径。

## 6. Console 数据流、Mutation 归属、缓存与并发策略

### 6.1 读取

- 页面继续使用 Auth Feature 公共入口导出的 currentUserQueryOptions。
- Profile 不新增重复的 current-user Query Key 或请求。
- 所有五项字段从同一份 currentUser 数据派生。
- 不新增本地持久化副本，不将用户资料写入 localStorage/sessionStorage。

### 6.2 Mutation 归属：采用方案 B

- 昵称和头像的资料写入逻辑由 Account/Profile Feature 自己拥有，不向 Auth Feature 添加 Profile 专属 Mutation。
- Auth Feature 继续负责当前登录用户查询，并通过其公共入口公开 currentUserQueryOptions。
- Profile Mutation 只通过 #/features/auth 使用公开的 Query Options/Query Key；不得深层导入 src/integrations/auth/auth-keys.ts 或其他 Auth 私有实现。
- Profile Feature 可以在自身 API/Mutation 层调用现有 Orval API：
  - 昵称更新：现有 updateCurrentUser()，请求 PATCH /api/v1/user/me。
  - 头像上传：现有 Media 上传 Orval 函数，对应 POST /api/v1/media。
  - 头像绑定/移除：现有 updateCurrentUser()，分别发送 avatarMediaId UUID 或 null。
- 建议文件：
  - src/features/account/profile/api/profile-api.ts
  - src/features/account/profile/api/profile-mutations.ts
  - src/features/account/profile/schemas/profile-schemas.ts
- 页面组件只处理输入、交互和状态，不直接散落调用生成 API 的业务逻辑。
- Orval customInstance 已经返回 Axios response.data，即它返回的是后端 JSON 响应体，不是原始 AxiosResponse。当前生成的两个响应类型外层结构不同，必须按各自模型解包：
  - updateCurrentUser() 返回 UserResponse（响应体形状为 { data: { user: User } }），因此 User 必须读取为 response.data.user。
  - uploadMedia() 返回 MediaDetailResponse（响应体形状为 { data: MediaDetail }），因此 Media ID 必须读取为 response.data.id。
  - 不得把 uploadMedia() 返回值直接当作 MediaDetail 读取 id，也不得对 customInstance 返回值再额外假设一层 AxiosResponse.data。实现和测试必须显式覆盖这两个不同的响应层级。

### 6.3 Query Cache 同步

- 使用 useQueryClient()。
- 写入成功后以 currentUserQueryOptions.queryKey 为键，将服务端返回的完整 User 写回 Query Cache。
- Query Cache 中的值应为当前查询实际使用的 User 对象（或既有 fetchCurrentUser 对应的 User | null 结构），不能把包装响应对象直接写入 Cache。
- 头像两步流程只有在第二步 PATCH /user/me 成功后才更新 Cache；第一步 Media 上传成功不代表用户资料已经更新。
- 如果头像绑定失败，不写入新 User、不做乐观缓存更新，继续显示服务端最后一次成功的用户资料。
- 让 Header 的昵称、头像、角色和页面基本信息卡片同步更新。
- 不通过手动修改多个组件 state、刷新整个页面或重新实现 Auth 状态来完成同步。
- 登出/Session 失效清理仍由现有 AuthSessionBridge 和 clearUserPrivateQueries 体系负责，本计划不改这条生命周期。
- 保存失败时不提前写入持久化缓存；默认采用服务端成功后更新 Cache 的简单策略。

### 6.4 Profile 页面内部并发锁：只限前端

昵称保存、头像更换（包括上传与绑定两个请求的完整区间）、头像移除，必须共用一把 Profile Feature 内部的写操作锁。

- 一项资料写操作开始时同步取得锁；锁未释放前，其他资料写操作不能发起。
- 锁持有期间，昵称保存、头像选择/更换、头像移除等写入口全部进入禁用或不可提交状态，并提供明确 pending 状态。
- 头像更换的锁必须从 Media 上传开始一直持有到用户资料绑定完成或失败；不能只锁住其中一个请求。
- 通过同一共享锁状态驱动 UI 禁用，并在每个写流程的 finally 中释放锁；还需用同步 ref/等价机制避免 React 状态尚未重新渲染时的快速重复点击绕过锁。
- 该锁只保证当前 Profile 页面这套前端交互不会同时发起资料写操作。它不约束其他浏览器标签页、其他设备、其他 API 客户端，也不是全站或服务端并发保证。
- 不增加 Backend 锁、数据库锁、版本字段或 API 行为。
- 应有测试验证锁持有期间第二个资料写操作不能调用 API，且成功、失败后都会正确释放锁。

### 6.5 状态与错误

- 当前用户 pending：五项资料不显示假值；可用稳定占位。
- 当前用户 error：显示资料暂不可用，不显示旧演示内容。
- 当前用户为 null：受保护路由与既有认证流程负责导航；页面仅提供安全兜底。
- 保存中：并发锁范围内的所有资料写入口均禁用；不只禁用当前按钮。
- 保存失败：保留昵称编辑输入或原头像，显示对应的本地化错误，允许释放锁后重试。
- 保存成功：更新 Cache，退出编辑状态并反馈成功。
- 用户可信 API 401 AUTH_REQUIRED 仍由全局 Axios/AuthSessionBridge 处理；页面 Mutation 不自行清空当前用户或手工跳转。
- 403 CSRF_TOKEN_INVALID 由现有 Axios 拦截器先自动刷新 CSRF Token 并重放一次请求；只有自动刷新/重试链路最终仍失败时，才显示安全校验失败提示。Profile 不自行重复刷新 Token 或无限重试。
- 对昵称的 400 VALIDATION_ERROR，只将 error.details[] 中 field === 'nickname' 的详情映射为昵称字段错误；其他字段错误或无字段详情的 400 按一般请求错误处理，不得统一显示成昵称格式错误。
- 413 即使发生在文件小于等于 2 MiB 时也必须正常提示，因为部署的 Backend 限制可能低于 Console 前端限制。

头像上传与绑定错误必须按 API error.code 优先映射，HTTP status 作为兜底，不得把所有错误压缩成一个“上传失败”：

| API error code / HTTP 状态                                                      | 语义                                                    | Profile UI 行为                                                                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| AVATAR_INVALID（400）                                                           | 绑定的 Media 不存在、不是图片或不是 public image        | 保留旧头像和 Cache；提示所选头像媒体不可用，请重新选择并上传有效图片。                                                                |
| AVATAR_CONFLICT（409）                                                          | 头像引用唯一约束冲突，可能来自其他标签页/设备的并发写入 | 不覆盖本地旧资料；使 currentUser Query 失效并重新读取服务端最新资料，提示用户确认最新头像后再重试。前端并发锁不能防止其他客户端并发。 |
| MEDIA_FILE_REQUIRED（400）                                                      | 缺少文件或文件为空                                      | 不调用绑定 API；提示重新选择有效图片。                                                                                                |
| MEDIA_INVALID_MULTIPART（400）                                                  | multipart 无法解析、字段重复或上传字段结构不合法        | 不调用绑定 API；提示上传请求无效，保留旧头像；不得静默重试。                                                                          |
| MEDIA_FILE_TOO_LARGE（413）                                                     | 单个媒体文件超过 Backend 对应类型的大小限制             | 保留旧头像；提示文件超过服务端允许大小。不要误称前端 2 MiB 检查已失败。                                                               |
| MEDIA_REQUEST_TOO_LARGE（413）                                                  | 整个 multipart 请求超过 Backend body limit              | 保留旧头像；提示上传请求超过服务端限制。即使文件本身不超过 2 MiB，也可能因部署 body limit 更严格而发生。                              |
| MEDIA_UNSUPPORTED_EXTENSION、MEDIA_UNSUPPORTED_MIME_TYPE（415）                 | 文件扩展名或声明 MIME 不受支持                          | 提示选择支持的图片格式（JPEG、PNG、GIF、WebP）。                                                                                      |
| MEDIA_MIME_MISMATCH、MEDIA_CONTENT_MISMATCH（415）                              | 声明 MIME、扩展名与实际文件内容不一致                   | 提示文件类型与实际内容不匹配，重新选择真实图片；保留旧头像。                                                                          |
| UNSUPPORTED_MEDIA_TYPE（415）                                                   | 上传请求不是 multipart/form-data                        | 视为请求构造错误，显示通用上传请求失败提示；不误导用户更换图片。                                                                      |
| MEDIA_IMAGE_METADATA_INVALID、MEDIA_IMAGE_DIMENSIONS_INVALID（400）             | 图片元数据无法读取，或图片尺寸/像素不符合服务端限制     | 提示图片无法读取或尺寸不受支持，建议重新导出/选择图片；不要归类为 2 MiB 文件大小错误。                                                |
| MEDIA_CONTENT_LENGTH_REQUIRED（411）                                            | 上传请求缺少有效 Content-Length                         | 显示上传请求不完整/无法验证的通用错误；不归咎于用户所选图片。                                                                         |
| MEDIA_UNAVAILABLE、MEDIA_STORAGE_WRITE_FAILED、DATABASE_UNAVAILABLE 或 HTTP 503 | Media 存储或依赖服务不可用                              | 保留旧头像和 Cache，提示服务暂不可用，稍后重试。                                                                                      |
| CSRF_TOKEN_INVALID（403）                                                       | CSRF 自动刷新并重放一次后仍然失败                       | 提示安全校验失败，请刷新页面后重试；不在页面内实现额外 Token 逻辑。                                                                   |
| AUTH_REQUIRED（401）                                                            | 当前 Session 已失效或未认证                             | 继续交由全局 AuthSessionBridge 处理认证失效和路由行为；Profile 不显示普通头像错误。                                                   |
| 网络错误或未识别错误码                                                          | 未能取得可识别的后端错误响应                            | 保留旧头像/Cache，显示通用网络或请求失败提示。                                                                                        |

对头像错误的所有分支，失败时不得用本地临时预览或刚上传但尚未绑定的 Media URL 伪装成已保存头像；释放 Profile 写锁后才允许重试。

## 7. UI 行为

### 7.1 阶段 A：只读展示

- 五项字段都使用真实用户数据展示。
- 昵称在阶段 A 只显示文本，不显示 Input、编辑按钮、保存按钮或不可用的编辑交互。
- 用户名、角色、注册时间始终只读。
- 头像展示真实头像和 AvatarFallback；阶段 A 不必提前暴露没有后端写入流程的上传/移除控件。
- 页面不得保留一个看起来可编辑、实际没有保存功能的昵称输入框。

### 7.2 阶段 B：昵称编辑与保存

- 展示真实昵称和“编辑”操作。
- 进入编辑态后显示受控 Input 和保存/取消操作。
- 使用注册与 Profile 共用的昵称 Schema。
- 昵称未变化或不合法时禁用保存。
- 保存时显示 pending 状态，并取得 Profile 共享并发锁；锁持有期间头像更换/移除也不能发起。
- 保存失败保留编辑值；取消才恢复最后一次服务端值。
- 只把服务端返回的最新 User 写入当前用户 Query Cache。

### 7.3 阶段 C：头像更换与移除

- 显示真实 AvatarImage / AvatarFallback。
- 提供“更换头像”文件选择操作。
- 文件类型和 2 MiB 大小前端预检均通过后，才允许发起 Media 上传。
- 文件超过 2 MiB 时不发送网络请求，给出清晰的大小限制提示。
- 头像更换采用 POST /api/v1/media 上传 public image，再用 PATCH /api/v1/user/me 绑定 mediaId 的两步流程。
- 上传、绑定作为一个整体持有 Profile 并发锁；其他资料写入口在完整流程期间禁用。
- 已设置头像时提供“移除头像”操作；移除操作应使用现有确认弹窗体系，避免误触；移除同样持有共享锁。
- 绑定失败时保留原头像，不把未引用的新上传媒体作为当前头像，也不尝试删除该媒体。
- 头像替换或移除成功后同步 Query Cache。旧 Media 行和物理文件按本计划约定暂时保留，不自动清理。

### 7.4 只读字段

用户名、角色和注册时间保持当前 SettingsRow 的展示风格，不显示编辑按钮，不创建无效输入控件。继续沿用既有页面布局和 Settings UI，不为了这次业务接入重做 UI 基础组件。

## 8. 预计修改范围

### 8.1 Console

预计涉及：

- src/features/account/profile/pages/profile-settings-page.tsx
- src/features/account/profile/pages/profile-settings-page.test.tsx
- src/routes/-console-page.integration.test.tsx（更新 Profile 路由集成断言：移除昵称 textbox 断言，改为真实昵称/用户名/角色/注册时间文本断言）
- src/features/account/profile/index.ts（仅在需要导出新公共 API/Hook 时）
- src/features/account/profile/api/profile-api.ts（新建）
- src/features/account/profile/api/profile-mutations.ts（新建）
- src/features/account/profile/api/profile-mutations.test.tsx（如需）
- src/features/account/profile/schemas/profile-schemas.ts（新建或按现有约定组织）
- src/features/account/profile/schemas/profile-schemas.test.ts（如需）
- src/features/account/profile/lib/format-profile-created-at.ts（如需）
- src/integrations/i18n/locales/en.json（新增 Profile 头像/昵称错误提示的英文文案）
- src/integrations/i18n/locales/zh-CN.json（新增 Profile 头像/昵称错误提示的中文文案）
- src/integrations/i18n/locales/locales.test.ts（验证新增翻译键在所有支持语言中保持一致）
- src/features/account/profile/hooks/use-profile-write-lock.ts（如以独立 Hook 实现共享锁；最终位置按 Profile Feature 内部结构决定）
- src/features/auth/schemas/register-schema.ts（改为复用共享昵称校验，不再重复内嵌昵称规则）
- src/features/auth/schemas/register-schema.test.ts（验证注册仍使用共享规则）
- src/lib/validation/user-nickname.ts（新建，Auth 与 Profile 共用的纯前端校验模块）
- src/lib/validation/user-nickname.test.ts（新建，规则边界测试）

原则：

- 只从 Profile Feature 公共入口对外导出必要符号；不深层导入 Auth 或 Sessions 的私有实现。
- src/lib/validation/user-nickname.ts 是被业务 Feature 使用的共享底层模块，不反向依赖 Auth/Profile。
- 昵称规则只在共享模块中维护一份；Auth 注册和 Profile 表单都调用它。
- 不将业务写入逻辑塞进 Settings 基础 UI 组件。

### 8.2 Backend

**本计划不修改 Backend。** 头像使用现有 POST /api/v1/media 与 PATCH /api/v1/user/me；昵称使用现有 PATCH /api/v1/user/me。无需新增 handler、service、route、schema、OpenAPI 操作、数据库迁移或 Orval 生成文件。

实施前只需复核现有 Backend 契约与测试继续满足本计划：Session + CSRF、Media multipart 限制、public image 头像规则、昵称服务端校验、头像引用事务，以及替换/移除不删除旧 Media 行与物理文件。若实际代码与这些前提不一致，应停止并单独提出变更审查，不得在本计划实施中静默扩大 Backend 范围。

## 9. 分阶段实施

### 阶段 0：计划批准与实施前核对

- 用户审查并批准本计划。
- 确认现有 v1.3 Header/Sessions 基线没有被新改动破坏。
- 再次核对当前 Profile 页面、Auth Query 公共入口、现有 Orval API 和 Backend 当前用户/Media 契约。
- 确认 Backend 昵称规则仍与共享前端昵称规则一致；Backend 服务端校验继续作为最终权威。
- 确认 POST /api/v1/media 能显式指定 access=public，返回值能取得 Media ID；确认 PATCH /api/v1/user/me 可绑定 UUID、以 null 移除头像。
- 确认头像两步流程：接受第二步绑定失败时可能留下未引用 Media 行和物理文件；不增加清理或管理员删除调用。
- 确认 Profile 前端头像上限固定为 2 MiB（2,097,152 字节），Backend 的 MEDIA_MAX_IMAGE_SIZE 不修改。
- 确认昵称共享模块路径与 Auth/Profile 的依赖方向：src/lib/validation/user-nickname.ts 被 Auth 和 Profile 共同导入。
- 确认 Profile mutation 归属方案 B：Profile 负责写入，Auth 仅提供公开的 currentUserQueryOptions。
- 确认前端统一并发锁范围仅限当前 Profile 页面资料写操作，不增加 Backend 并发机制。
- 确认阶段 A 只读展示、阶段 B 才加入昵称保存交互。
- 确认文件边界和测试命令。

退出条件：以上规则、调用顺序、风险和范围明确；本计划不再有待决定的头像 API 方案。

### 阶段 A：五项真实资料只读展示

- 继续复用 currentUserQueryOptions。
- 将用户名、角色、注册时间改为真实只读字段。
- 昵称显示真实 nickname，只呈现文本，不保留可编辑 Input。
- 头像卡片展示真实 avatar，按现有 resolveStorageUrl() 规则解析 URL。
- 无头像、加载、错误和图片加载失败状态处理完整。
- 删除示例昵称、占位用户名、示例角色和固定注册日期。
- 更新 src/routes/-console-page.integration.test.tsx：删除对昵称 textbox 的断言，改为对真实昵称、用户名、角色和注册时间只读文本的断言。
- Profile 页面测试包装增加 LocaleProvider；固定测试 Locale，并固定/mock 浏览器时区，使注册时间断言不依赖 CI 机器默认环境。
- 本阶段不加入昵称保存、头像上传/移除写入交互。

退出条件：五项全部真实展示；页面无演示占位值；没有无保存能力的编辑框；Header/Sessions 既有行为不变。

### 阶段 B：昵称编辑与保存

- 在 src/lib/validation/user-nickname.ts 建立共享前端昵称校验模块和测试。
- 将注册 Schema 改为调用共享模块；注册原有错误文案和行为保持一致。
- Profile Schema 使用同一共享模块，不重复实现规则。
- 增加 Profile Feature 自己的 Mutation/API 封装，使用现有 PATCH /user/me。
- 实现编辑、取消、保存中、保存成功、失败重试。
- 只把 error.details[] 中 field === 'nickname' 的服务端校验详情映射到昵称字段。
- 加入 Profile 共享并发锁；昵称保存期间头像写入口也禁用。
- 用服务端响应更新 currentUser Query Cache。
- 验证 Header 和基本信息卡片同步更新。

退出条件：昵称能够持久化修改，刷新页面后仍显示新值；注册与 Profile 共用规则；失败不污染 Cache 或丢失编辑值；锁在成功和失败后都能释放。

### 阶段 C：头像更换与移除

- 使用现有 Media 上传 API 和 User Profile PATCH API，不新增 Backend 路由。
- 头像选择时校验格式与 2 MiB 大小；大于 2 MiB 在前端阻止上传。
- 上传时显式传 access=public，上传成功后再绑定 mediaId。
- 头像上传、绑定作为整体使用 Profile 共享并发锁；头像移除也使用同一把锁。
- 仅在绑定成功后用服务端完整 User 更新 currentUser Query Cache。
- 实现替换、移除、上传状态、成功/失败反馈和 URL 解析。
- 明确处理绑定失败后新 Media 未引用残留；不删除新 Media，不删除旧头像 Media 行或物理文件，不调用管理员 DELETE API。

退出条件：头像上传/绑定成功且刷新后仍存在；移除后服务端 avatar=null；失败时页面不伪装成功；不绕过媒体权限；共享锁始终覆盖完整头像工作流。

### 阶段 D：回归、测试与质量门禁

- 补齐 Profile 页面测试、Profile 路由集成测试、共享昵称 Schema 测试、注册 Schema 回归测试、Mutation 测试、并发锁测试、注册时间格式化测试和 i18n 资源测试。
- 验证当前用户 Cache 同步和 Header 联动。
- 验证登录、登出、Session 失效、CSRF、服务不可用行为没有回归。
- 检查窄屏布局、长用户名、中文昵称、无头像、头像加载失败、日期展示和交互禁用状态。
- 确认本次没有 Backend 源码、OpenAPI 或 Orval 生成文件差异。
- 运行 Console 的格式、Lint、TypeScript、测试、api:check 和 pnpm check；必要时运行 pnpm check:full。
- 如需复核 Backend，运行现有相关测试，但不修改 Backend 文件。
- 完成前检查 Console 与 Backend 两个仓库的 Git 状态和 diff，确保只有计划批准范围内的 Console 改动。

退出条件：所有验收项通过，相关测试通过，工作区 diff 与批准计划一致，已接受的媒体残留行为被准确记录。

## 10. 测试矩阵

### 10.1 Console 展示测试

- currentUser 返回 nickname、username、avatar、role、createdAt 后，五项分别展示真实值。
- admin / user 显示正确角色文案。
- createdAt 秒级时间戳转换后展示正确日期；格式化函数显式接收 Locale 和时区。
- avatar null 时显示 fallback，不渲染错误 URL。
- avatar 根相对地址解析到 API origin。
- avatar 图片加载失败时回退。
- pending/error/null 不展示任何演示资料。
- 阶段 A 昵称以只读文本显示，不存在没有保存能力的 Input 或编辑操作。
- Profile 页面测试使用 LocaleProvider；测试时显式固定 Locale 为 zh-CN，并将 Intl.DateTimeFormat.resolvedOptions().timeZone 固定为 Asia/Singapore。
- 注册时间格式化单元测试显式传入 locale=zh-CN 和 timeZone=Asia/Singapore，不依赖运行器默认时区。
- 路由集成测试通过 renderRouterTestApp 提供的 LocaleProvider 运行，显式固定 locale 和时区，并断言用户资料的四个只读文本字段。
- 页面测试只对相应区域断言，不因 Header 或其他区域出现同名文案误判。

### 10.2 共享昵称校验与保存测试

- src/lib/validation/user-nickname.test.ts 覆盖 trim、空值、2 与 20 Unicode 码点边界、超界、中文、Unicode 字母与组合符号、允许的空格和姓名分隔符、非法首尾字符。
- 注册 Schema 与 Profile Schema 调用同一共享昵称校验规则，不复制正则或长度逻辑。
- 注册表单原有本地化错误文案保持正确，原有密码/邮箱验证不受影响。
- 合法中文昵称可保存，例如“张三”。
- 未修改时不允许无意义提交。
- 保存请求只发送 nickname，不发送 username、role、createdAt。
- 保存成功后缓存更新且 Header 同步。
- 400 VALIDATION_ERROR 中包含 field: 'nickname' 的详情时显示昵称字段错误。
- 其他 400、网络错误、CSRF、503 不得误报为昵称格式错误。
- 保存失败时保留编辑值且不修改 Cache。

### 10.3 头像测试

- 文件大小恰好为 2 MiB 时允许进入上传流程。
- 文件大小大于 2 MiB 时前端阻止上传，确认没有发出 Media API 请求。
- 小于等于 2 MiB 的文件仍可能被较严格的 Backend 配置拒绝；413 时显示明确服务端错误。
- 上传请求显式包含 access=public。
- uploadMedia() 的响应按 MediaDetailResponse 解包，Media ID 读取 response.data.id；测试使用 { data: { id: mediaId, ... } } 包装，确认绑定 PATCH 收到的正是该 id。
- updateCurrentUser() 的响应按 UserResponse 解包，User 读取 response.data.user；不能把两种 Orval 响应形状混为一谈。
- 按 §6.5 错误码表逐项测试 AVATAR_INVALID、AVATAR_CONFLICT、Media 文件/请求大小、格式/内容、元数据/尺寸、CSRF、AUTH_REQUIRED 和服务不可用分支。
- 上传成功后才发出 PATCH /user/me 绑定 Media ID。
- Media 上传失败时不发起 PATCH，原头像和 Cache 不变。
- Media 上传成功但 PATCH 绑定失败时不更新 Cache、不显示新头像、不调用 Media DELETE；记录新 Media 行/物理文件可能未被引用的风险。
- 上传合法图片并绑定后显示服务端返回头像。
- 不支持格式在客户端提示；服务端仍能拒绝伪造 MIME 或文件内容。
- 文件过大、格式不支持、图片内容无效、服务不可用时显示明确错误。
- 移除头像调用 avatarMediaId: null。
- 移除失败时仍显示最后一次持久化头像。
- 替换和移除只更新用户头像引用，不触发旧 Media 行或物理文件删除；不得调用管理员删除 API。

### 10.4 前端并发锁测试

- 昵称保存 pending 时，头像更换和移除入口不可触发网络请求。
- 头像两步流程从上传开始到 PATCH 绑定结束期间，昵称保存和头像移除均不能开始。
- 头像移除 pending 时，昵称保存和头像更换不能开始。
- 快速连续点击不能在 UI 状态重新渲染前绕过锁、发出第二项写请求。
- 第二项写操作在锁被占用时不会调用 Orval API。
- 第一项写操作成功或失败后，锁都能释放，后续操作恢复可用。
- 该测试只验证当前 Profile 前端锁，不测试或声称服务端/跨标签页/跨设备互斥。

### 10.5 路由集成、Locale 与日期时区测试

- 将 src/routes/-console-page.integration.test.tsx 纳入阶段 A 回归范围。
- 原有昵称 textbox 断言必须删除；改为断言真实 currentUser 的 nickname、username、role、createdAt 对应的只读文本展示。
- Locale 来源固定为 useLocale()，该 Hook 必须在 LocaleProvider 内使用。Profile 页面单测的 renderPage 包装增加真实 LocaleProvider；路由集成测试继续使用 renderRouterTestApp 提供的 LocaleProvider。
- Profile 页面测试在渲染前将 console-locale 固定设置为 zh-CN，不能依赖用户机器此前保存的语言设置。
- 页面使用浏览器本地时区；测试通过 mock Intl.DateTimeFormat.prototype.resolvedOptions() 将 timeZone 固定为 Asia/Singapore。注册时间格式化函数测试显式传入 zh-CN 与 Asia/Singapore，断言稳定且不依赖 CI 默认时区。
- 新增或调整 Profile 错误文案时，同步更新 src/integrations/i18n/locales/en.json 与 zh-CN.json；locales.test.ts 必须通过，确保两个 locale 的翻译键和插值占位符一致。

### 10.6 Backend 现有契约复核

Backend 不在本计划修改范围。实施前按现有代码与测试复核：

- PATCH /user/me 需要 Session + CSRF，支持 nickname 与 avatarMediaId UUID/null。
- 未知字段（username、role、createdAt）仍被 strict schema 拒绝。
- Media 上传需要 Session + CSRF、multipart 与现有 body limit/Content-Length 防护。
- Media 上传仍执行图片实际内容、MIME、元数据和大小检查。
- UserAvatarResolver 仍只接受 public image。
- 头像更新事务只调整引用，不删除旧 Media 记录或物理文件。
- Media DELETE 仍为管理员权限；普通用户不能用于清理上传残留。
- Backend 昵称验证仍与共享前端规则一致，并独立作为最终权威。

## 11. 验收标准

- [ ] 基本信息卡片只出现五项真实资料：昵称、用户名、头像、角色、注册时间。
- [ ] 五项字段都来自当前用户后端返回值，不再使用演示常量。
- [ ] 阶段 A 昵称只读展示；没有无保存能力的输入框或编辑入口。
- [ ] 阶段 B 昵称可编辑、取消、校验和保存；刷新后值仍正确。
- [ ] 注册与 Profile 复用 src/lib/validation/user-nickname.ts，不存在两套前端昵称正则或长度逻辑。
- [ ] 昵称接受与 Backend 规则一致的中文及其他合法 Unicode 字符。
- [ ] 昵称服务端校验错误按 error.details[] 中 field === 'nickname' 精确映射，不误报其他 400。
- [ ] 用户名显示当前真实 username，且为只读。
- [ ] 头像显示真实头像；支持按两步流程替换和移除。
- [ ] Profile 头像文件大于 2 MiB 时前端阻止请求；2 MiB 或以下才进入上传流程。
- [ ] 前端 2 MiB 限制不修改 Backend MEDIA_MAX_IMAGE_SIZE；服务端仍可进一步拒绝上传。
- [ ] Media 上传显式使用 access=public，成功后再绑定 mediaId。
- [ ] Orval 返回层级严格按生成类型读取：updateCurrentUser() 使用 response.data.user，uploadMedia() 使用 response.data.id，并有针对包装层级的测试。
- [ ] 上传后绑定失败时原头像与 Cache 不变，新 Media 不被前端删除，残留风险有记录。
- [ ] 头像 URL 使用 trim + resolveStorageUrl()；无头像或加载失败时有 fallback。
- [ ] 头像替换/移除只更新用户引用；旧 Media 行和物理文件暂时保留，不自动清理。
- [ ] 角色根据后端 role 映射，且为只读。
- [ ] 注册时间来自 createdAt，按秒级 Unix 时间戳转换并本地化展示，且为只读。
- [ ] 注册时间 Locale 来源为 useLocale()；Profile 单测包含 LocaleProvider，日期格式化与页面测试固定 Locale 和时区。
- [ ] 昵称/头像更新成功后，currentUser Query Cache 以服务端完整 User 更新。
- [ ] Profile Header 与基本信息卡片在修改后即时同步。
- [ ] 昵称保存、头像上传并绑定、头像移除共用当前 Profile 前端并发锁。
- [ ] 前端并发锁成功/失败均释放；不把它描述为 Backend 或跨设备保证。
- [ ] 不使用 localStorage/sessionStorage 保存资料或复制认证状态。
- [ ] Auth、CSRF、Session Bridge 和现有用户私有缓存清理语义不变。
- [ ] 不调用管理员专用 Media DELETE API 绕过权限。
- [ ] Backend 源码、OpenAPI 和 Orval 生成契约无需因本计划发生变更。
- [ ] src/routes/-console-page.integration.test.tsx 不再查找昵称 textbox，改为验证五项资料中的真实只读文本。
- [ ] 头像错误码按 §6.5 表格区分映射；新增文案同步维护 en.json、zh-CN.json，locales.test.ts 通过。
- [ ] 相关测试、质量门禁和 Git diff 审查通过。

## 12. 风险与审查重点

| 风险                               | 影响                                               | 控制措施                                                                              |
| ---------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Media 上传与资料绑定分成两次请求   | 第二步失败时可能留下未被用户资料引用的新 Media     | 明确接受残留；保留原头像与 Cache，不调用管理员删除 API，不增加补偿删除                |
| 替换/移除头像后保留旧媒体          | Media 行与物理文件可能持续占用存储                 | 本轮明确暂不处理；只更新用户头像引用，不增加自动清理或回收任务                        |
| 前端 2 MiB 限制与 Backend 配置不同 | 文件通过前端检查后仍可能被服务端 413 拒绝          | 2 MiB 仅是 Profile 前端体验限制；Backend 配置仍为权威，前端正确显示 413               |
| 昵称前后端规则不一致               | 客户端接受但服务端拒绝，或误拒合法中文             | 注册与 Profile 共用一份前端校验模块；Backend 独立校验并作为最终权威；通过测试矩阵对齐 |
| Profile 多种写操作同时发出         | 不同请求返回顺序可能使完整 User Cache 被旧响应覆盖 | 当前 Profile 页面共用一把前端锁，写操作串行；锁不扩展到 Backend 或其他客户端          |
| 用户名规则被误认为可修改           | 前端出现无效入口或越权契约                         | 根据后端生成策略只读展示                                                              |
| 角色被前端状态覆盖                 | 用户身份显示与权限事实不一致                       | 只读使用服务端 role                                                                   |
| createdAt 秒/毫秒混淆              | 注册时间错误                                       | 明确 Unix 秒乘以 1000                                                                 |
| 头像 URL 解析错误                  | Console 请求自身 origin 导致图片失败               | 统一 resolveStorageUrl()                                                              |
| Cache 更新形状错误                 | Header 或其他组件拿不到用户数据                    | 写入 response.data.user 对应的完整 User，而不是包装响应                               |
| 认证错误被页面吞掉                 | 已失效 Session 仍显示旧资料                        | 保留 Axios/AuthSessionBridge 全局 401 处理                                            |
| 昵称错误被错误归类                 | 普通 API 400 被提示成昵称格式问题                  | 仅按 error.details[] 的 field === 'nickname' 映射字段错误                             |

## 13. 当前工作区与执行约束

本 v1.2 仍然是一份计划文档，不代表已批准实施：

- 本次只允许修改 docs/plans/account-profile-basic-info-real-logic-integration-plan.md。
- Console 业务源码、测试源码、i18n JSON、Orval 生成文件、Backend 源码、OpenAPI 和数据库均不在本次修订范围。
- 本次计划修订不运行应用测试或构建；只对计划文档执行格式与差异检查。
- Backend 当前检查时工作区为 clean。Console 当前检查时除本计划文档外，还存在另一个未跟踪文件 docs/plans/console-admin-login-access-control-plan.md；该文件不属于本次任务，必须保持不变。本次只修改本计划文档，并在完成后复核其他既有工作区内容未被触碰。
- 本计划与现有 v1.3 Header/Sessions 实施基线分开保存，不覆盖或改写已批准的 v1.3 文档。
- 阶段 0 的契约复核若发现现有接口与本文假设不一致，必须暂停并重新审查，不得自行增加 Backend 实现。

**执行原则：先审查并批准 v1.2；批准后再从阶段 0 开始。未经批准不得修改业务代码。**
