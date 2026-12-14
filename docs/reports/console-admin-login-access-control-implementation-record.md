# Console 管理员登录准入与全局访问控制实施记录

> 日期：2026-12-15
>
> 状态：代码与自动化测试已完成；真实浏览器联调待用户环境确认
>
> 计划文档：[console-admin-login-access-control-plan.md](../plans/console-admin-login-access-control-plan.md)

## 1. 实施范围

按批准计划 v1.3 完成 Backend 管理员专用登录、Console 登录/路由准入、运行期角色撤销处理及注册回归保护。未修改数据库 Schema、Cookie 名称、Session TTL、CSRF 派生方式或通用登录/注册契约。

## 2. Backend 变更

- `authenticationService.ts`：提取共用登录流程，新增 `loginAdmin(input)`；角色检查位于密码验证、锁内哈希复核和账号状态检查之后，仅 `admin` 创建 Session；普通用户正确密码抛出既有 `RoleForbiddenError`（403 `ROLE_FORBIDDEN`），事务回滚且不插入 Session。
- `contracts.ts` / `usersService.ts` / `usersUnavailableService.ts`：同步 `loginAdmin` 契约与 503 不可用实现。
- `authHandlers.ts`：新增 `POST /admin/auth/login` Route（`operationId: loginAdmin`、tag `admin`、无 Session security）及 Handler；仅成功后设置 Cookie。
- `authRoutes.ts`：挂载 `/admin/auth/login`，中间件为 `noStore → allowMethods('POST') → unavailable preAuth → Handler`，不挂认证与 CSRF。
- 测试：扩展 `authenticationService.test.ts`、`authRoutes.test.ts`、`usersService.test.ts`，补齐 `settingsAdminGuard.test.ts` 等 Facade mock；覆盖管理员成功、普通用户 403 无 Session 无 Cookie、错误密码 401、锁内角色变化、取消/失败状态、405/503/OpenAPI。
- 文档：更新 `docs/users-system-http-api-design.md` 与 `docs/users-system-development-standard.md`。

## 3. Console 变更

- OpenAPI / Orval：从本地 Backend `/api/v1/openapi.json` 同步 `openapi/backend.openapi.json` 并运行 `pnpm api:generate`，生成 `loginAdmin` 请求函数与 `LoginAdminBody`；未手工修改生成文件。
- `axios-instance.ts`：将 `/api/v1/admin/auth/login` 加入 CSRF 豁免；按 `403 + ROLE_FORBIDDEN` 发出独立角色拒绝事件，规范化 pathname 后仅精确排除后台登录路径（覆盖 `/api/v1/media` 等非 `/admin/` 前缀管理员接口）。
- `auth-events.ts`：新增独立 `notifyRoleForbidden()` / `subscribeToRoleForbidden()`。
- `auth-api.ts` / `auth-mutations.ts`：固定 `loginAdmin()` 唯一 Console 登录 API，以 `loginAdminRequest` 别名导入生成函数；失败时不修改 CSRF/currentUser/Session generation/过期提示。
- `login-form.tsx`：增加 `ROLE_FORBIDDEN → auth.login.roleForbidden`；中英文文案同步。
- `auth-route-guards.ts`：新增 `getAdminSessionStatus()` / `requireAdminRoute()`；普通用户先判角色、不请求 CSRF；`isCancelledError` 原样重新抛出。
- `_authenticated/route.tsx` 改用 `requireAdminRoute()`；`_public/route.tsx` 在 `getSessionStatus()` 后读取类型安全的 currentUser Query Cache 角色并分流（admin 重定向、user 留在登录/注册页、缺失/未知角色 Fail Closed）。
- `session-notice.ts` / `public-console-access-denied-notice.tsx` / `public-layout.tsx`：新增独立一次性 Console 准入拒绝提示与 Sonner 展示。
- `auth-session-bridge.tsx`：订阅角色拒绝事件；去重锁 + `clearCsrfToken()` / 移除 csrf Query 缓存使 Session generation 递增并让父路由成功检查缓存失效 + `cancelQueries` / `removeQueries` currentUser + 导航 `/login`；通过 QueryCache 订阅，仅在角色拒绝后新发起的非 manual fetch 成功确认 `admin` 时复位锁；取消通过 `setState` + `fetchStatus: 'idle'` 处理。
- 测试：更新 `auth-api`、`auth-queries`、`auth-forms`、`csrf-interceptor`、`auth-session-bridge`、路由守卫/公开路由测试；`router-test-utils.tsx` 增加角色选项，Console 页面/侧边栏/占位路由集成测试显式使用管理员夹具；新增 `public-console-access-denied-notice` 与 session-notice 测试。

## 4. 质量门禁结果

### Backend

- `pnpm format:check`：通过
- `pnpm lint`：通过
- `pnpm typecheck`：通过
- `pnpm test`：65 个测试文件通过 / 5 个跳过；768 个测试通过 / 72 个跳过
- `pnpm build`：通过
- `pnpm check:architecture`：通过（no dependency violations）
- `pnpm check:dead`：通过

### Console

- `pnpm check`：通过（format / lint / typecheck / 66 个测试文件、433 个测试 / api:check）
- `pnpm build`：通过
- 审查修复：角色拒绝时调用 `clearCsrfToken()` 并移除 csrf Query 缓存，使 Session generation 递增、父路由成功检查缓存失效；补充分支 `baseURL` 前缀下登录路径排除测试和父路由缓存失效验证。
- 审查修复：QueryCache `success` 分支遇到 `action.manual === true` 时直接返回，不清除正在进行的真实 currentUser fetch 的等待标记；补充“真实 fetch 进行中 + 手动写入 + 真实 fetch 返回 admin”并发回归测试。

## 5. 保留与未变更项

- 保留 `/api/v1/user/auth/login` 通用登录语义（user/admin 均可登录）。
- 保留 Console 登录页注册链接、`/register`、注册表单与 `POST /api/v1/user/auth/register`；注册仍创建 `user` 且不自动登录、不创建 Session。
- 未新增 Cookie、JWT、角色或权限表；未修改 Session/Cookie/CSRF 机制和数据库 Schema。
- 未执行真实浏览器联调（需要可用的本地账号与浏览器环境）；其余自动化门禁已通过。
