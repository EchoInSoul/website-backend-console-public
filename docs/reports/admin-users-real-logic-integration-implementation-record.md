# Console 管理员用户管理真实业务接入实施记录

> 日期：2026-12-15
>
> 状态：代码与自动化测试已完成；真实浏览器与本地 Backend 联调待用户环境确认
>
> 计划文档：[admin-users-real-logic-integration-plan.md](../plans/admin-users-real-logic-integration-plan.md)

## 1. 实施范围

按批准计划 v1.3 完成 `/users` 管理员用户管理真实业务接入。首版未修改 Backend 业务代码、API 契约、数据库 Schema、错误码、Repository 或 Orval 生成文件。

- `/users` 从占位页替换为真实用户管理页面，列表、搜索、状态筛选和服务端分页均调用 `GET /api/v1/admin/users`。
- URL 管理 `page`、`search`、`status`；`pageSize` 固定为 20，不接收 URL 覆盖；非法参数回退并规范化，`PAGINATION_OUT_OF_RANGE` 有限回退到第一页。
- 用户详情通过现有 `Sheet` 侧边抽屉展示，详情 Query 通过 `GET /api/v1/admin/users/{id}` 加载并透传 `AbortSignal`。
- 创建用户开放 role（默认 `user`，可选 `user` / `admin`）和初始 status（默认 `active`，可选 `active` / `banned` / `disabled`）。
- 仅 `role === 'user'` 的普通用户目标提供编辑资料、重置密码和状态操作；管理员目标（含当前登录管理员自己）只读查看详情。
- 角色仅只读展示；首版不提供角色变更入口、表单、Mutation 或 `updateAdminUserRole` 调用。
- 用户资料编辑仅提交实际变化的字段；邮箱是否实际变化按 trim + 小写比较，只有实际变化时才提示并说明 Session 撤销后果。
- 密码重置仅提交 `newPassword`，确认密码只在前端校验；列表、详情与 Toast 不展示密码。
- 状态操作通过 `ConfirmDialog` 确认；封禁/停用提示 Session 全部撤销，重复状态操作在菜单中禁用。
- 首版不提供删除用户入口、头像上传/更换、用户会话管理 UI；不实现最后管理员保护或相关 Backend 契约。

共享校验提取：

- 将密码规则从 `src/features/auth/schemas/password-rules.ts` 提取为 `src/lib/validation/password.ts`，提供 `PASSWORD_MIN_LENGTH`、`PASSWORD_MAX_BYTES`、`PASSWORD_CHARACTER_PATTERN` 和 `createPasswordSchema`；auth 的登录/注册 Schema 与 admin/users 表单共用同一事实来源，旧文件已移除。

## 2. 文件变更

### Console 新增

- `src/features/admin/users/index.ts`（Feature 根公共入口）
- `src/features/admin/users/api/users-queries.ts`、`users-mutations.ts`
- `src/features/admin/users/components/users-table.tsx`
- `src/features/admin/users/components/user-avatar.tsx`
- `src/features/admin/users/components/user-detail-sheet.tsx`
- `src/features/admin/users/components/user-create-dialog.tsx`
- `src/features/admin/users/components/user-edit-dialog.tsx`
- `src/features/admin/users/components/user-password-dialog.tsx`
- `src/features/admin/users/components/user-status-dialog.tsx`
- `src/features/admin/users/lib/format-user-timestamp.ts`、`user-display.ts`、`user-errors.ts`
- `src/features/admin/users/pages/users-page.tsx`
- `src/features/admin/users/schemas/user-schemas.ts`
- `src/lib/validation/password.ts`
- 对应共置测试文件，以及 `src/routes/-users-route.integration.test.tsx`。

### Console 修改

- `src/routes/_authenticated/users/index.tsx`：替换占位组件为真实路由；实现 `validateSearch`、默认参数剥离、非法参数规范化和页面回调接线。
- `src/features/auth/schemas/login-schema.ts`、`register-schema.ts`：改用共享密码校验。
- `src/features/auth/schemas/password-rules.ts`：删除（迁移至 `src/lib/validation/password.ts`）。
- `src/integrations/i18n/locales/zh-CN.json`、`en.json`：新增 `admin.users` 中英文文案。
- `src/test/router-test-utils.tsx`：补充默认管理员用户列表响应，避免仅测试 Shell 的用例访问 `/users` 时触发未适配请求。
- `src/test/setup.ts`：补充 jsdom 下 Radix Select 所需的 pointer capture / scrollIntoView 测试桩。
- `src/routes/-console-page.integration.test.tsx`：在 Shell 集成测试中 mock Feature 页面入口。
- `src/routes/-placeholder-routes.test.tsx`：从占位路由清单移除已接入真实逻辑的 `/users`。

## 3. 行为与安全边界

- 所有写操作真实调用 Backend API；Backend 仍是身份授权和业务校验的最终执行者。Console 首版仅面向普通用户目标展示写操作，不改变 Backend 当前授权实现。
- `AUTH_REQUIRED` 与 `ROLE_FORBIDDEN` 交由现有全局认证流程、Axios 适配和 AuthSessionBridge 处理；Feature 不重复 Toast 或导航。
- `EMAIL_TAKEN` 映射到表单邮箱字段并保留其他输入；`VALIDATION_ERROR` 优先按 Backend details 映射字段，无法映射时显示表单级错误；`USER_NOT_FOUND` 提示并在 Mutation 错误处理中失效详情与列表缓存。
- 创建、资料编辑、状态和密码 Mutation 成功后按 Query Key 精准失效列表、详情缓存；密码不进入 Query Cache。
- 危险操作使用同步 ref 锁与 pending 禁用防止快速重复提交；DialogFrame 关闭期间阻止 pending 状态误关闭。
- `ConfirmDialog` 失败路径由调用方 catch、归一化并显示反馈，不静默吞错。
- 详情/列表 Query 透传 `AbortSignal`；无效/空 userId 不发起详情请求。
- Query Key 包含规范化后的 page、pageSize（固定 20）、search、status，与真实请求参数一致。

### 审查修正

针对复核提出的 5 项问题及 1 项观察已完成修正：

1. `buildAdminUserProfilePatch` 复用 `hasActualEmailChange`，仅大小写变化视为未实际变化，不提交邮箱、不显示 Session 提示；补充对应 Schema 与页面测试。
2. 角色/状态选项改为从 Orval 生成的运行时枚举（`CreateAdminUserBodyRole`、`CreateAdminUserBodyStatus`、`ListAdminUsersStatus`）派生；路由状态校验、创建表单、状态筛选和状态提示复用统一的 label key helper。
3. 移除搜索工具栏按 `search` 强制重建的 `key`；搜索框改为非受控输入并以 ref 同步历史导航后的外部值，debounce 定时器由 ref 管理，路由回调使用 `useCallback` 稳定引用；补充路由集成测试验证 debounce 导航与历史回退后输入框保持聚焦和值同步。
4. 前端搜索长度校验改为与 Backend `z.string().trim().max(100)` 一致的 JavaScript 字符串长度口径；补充含代理对字符的超长搜索回退测试。
5. Feature 根 `index.ts` 移除未使用的 `USERS_PAGE_SIZE` 与 `UsersPageProps` 导出，仅保留 Route 实际使用的公共能力。
6. `adminUsersKeys.list` 键加入固定 `pageSize: 20`，与计划 §9.1 的 Query Key 参数约定对齐。
7. 无头像时的 `AvatarFallback` 改用共享 `UserAvatar` 中的 `UserRound` 占位图标，列表与详情 Sheet 不再把用户名或缩写作为头像回退文本。

## 4. 测试与质量门禁结果

- `pnpm check:full`：通过
  - `pnpm format:check`：通过
  - `pnpm lint`（含 Architecture Guard、`--max-warnings 0`）：通过
  - `pnpm typecheck`：通过
  - `pnpm test`：77 个测试文件通过，521 个测试通过
  - `pnpm api:check`：通过（Orval 客户端与 OpenAPI 快照一致，80 个生成文件）
  - `pnpm build`：通过
- 新增测试覆盖：共享密码规则、表单 Schema 与 Patch/邮箱比较、错误映射与字段细节提取、列表/详情 Query 参数/Key/AbortSignal/缓存失效与 USER_NOT_FOUND 处理、用户列表/空态/错误/重试/URL 同步、搜索聚焦与历史同步、Row Action 角色限制、详情 Sheet、创建/编辑/密码/状态对话框、重复提交守卫、状态与邮箱 Session 提示、中英文切换和路由集成。
- 未执行真实浏览器与本地 Backend 联调（需要可用的本地环境与会话）；`AUTH_REQUIRED` / `ROLE_FORBIDDEN` 全局 Bridge 导航、真实 CSRF 重试与窄屏布局仍需联调确认；以上为自动化测试与构建结果。

## 5. 保留与未实现项

- 首版未实现：用户删除 UI、头像上传/更换、角色变更、用户/全站会话管理 UI、最后管理员保护。
- 首版未修改 Backend；工作区中已有的其他 Backend 未提交改动未被修改、覆盖或清理。
