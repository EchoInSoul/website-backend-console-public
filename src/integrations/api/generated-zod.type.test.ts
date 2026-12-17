import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'
import type {
  ZodSchemas,
  BulkDeleteAdminUsersBody,
  BulkUpdateAdminUserStatusBody,
  ChangeCurrentUserPasswordBody,
  CreateAdminUserBody,
  ListAdminUsersParams,
  ListCurrentUserSessionsParams,
  ListMediaParams,
  LoginAdminBody,
  LoginResponse,
  LoginUserBody,
  MediaDetail,
  MediaDetailResponse,
  MediaListItem,
  MediaListResponse,
  RegisterUserBody,
  ResetAdminUserPasswordBody,
  Session,
  SessionListResponse,
  Settings,
  UpdateAdminUserStatusBody,
  UpdateCurrentUserBody,
  UploadMediaBody,
  User,
  UserAvatar,
  UserListResponse,
  UserResponse,
} from '#/integrations/api'

type Infer<T extends z.ZodType> = z.infer<T>
type InferInput<T extends z.ZodType> = z.input<T>

describe('generated Zod and TypeScript model consistency', () => {
  it('keeps component models exactly compatible with generated Zod output', () => {
    expectTypeOf<Infer<typeof ZodSchemas.User>>().toEqualTypeOf<User>()
    expectTypeOf<
      Infer<typeof ZodSchemas.UserAvatar>
    >().toEqualTypeOf<UserAvatar>()
    expectTypeOf<Infer<typeof ZodSchemas.Session>>().toEqualTypeOf<Session>()
    expectTypeOf<
      Infer<typeof ZodSchemas.UserResponse>
    >().toEqualTypeOf<UserResponse>()
    expectTypeOf<
      Infer<typeof ZodSchemas.LoginResponse>
    >().toEqualTypeOf<LoginResponse>()
    expectTypeOf<
      Infer<typeof ZodSchemas.SessionListResponse>
    >().toEqualTypeOf<SessionListResponse>()
    expectTypeOf<
      Infer<typeof ZodSchemas.UserListResponse>
    >().toEqualTypeOf<UserListResponse>()
    expectTypeOf<
      Infer<typeof ZodSchemas.MediaListItem>
    >().toEqualTypeOf<MediaListItem>()
    expectTypeOf<
      Infer<typeof ZodSchemas.MediaDetail>
    >().toEqualTypeOf<MediaDetail>()
    expectTypeOf<
      Infer<typeof ZodSchemas.MediaDetailResponse>
    >().toEqualTypeOf<MediaDetailResponse>()
    expectTypeOf<
      Infer<typeof ZodSchemas.MediaListResponse>
    >().toEqualTypeOf<MediaListResponse>()
    expectTypeOf<Infer<typeof ZodSchemas.Settings>>().toEqualTypeOf<Settings>()
  })

  it('keeps request DTO models compatible with generated Zod output', () => {
    expectTypeOf<
      Infer<typeof ZodSchemas.LoginAdminBody>
    >().toEqualTypeOf<LoginAdminBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.LoginUserBody>
    >().toEqualTypeOf<LoginUserBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.RegisterUserBody>
    >().toEqualTypeOf<RegisterUserBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.ChangeCurrentUserPasswordBody>
    >().toEqualTypeOf<ChangeCurrentUserPasswordBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.UpdateCurrentUserBody>
    >().toEqualTypeOf<UpdateCurrentUserBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.CreateAdminUserBody>
    >().toEqualTypeOf<CreateAdminUserBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.UpdateAdminUserStatusBody>
    >().toEqualTypeOf<UpdateAdminUserStatusBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.ResetAdminUserPasswordBody>
    >().toEqualTypeOf<ResetAdminUserPasswordBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.BulkUpdateAdminUserStatusBody>
    >().toEqualTypeOf<BulkUpdateAdminUserStatusBody>()
    expectTypeOf<
      Infer<typeof ZodSchemas.BulkDeleteAdminUsersBody>
    >().toEqualTypeOf<BulkDeleteAdminUsersBody>()
  })

  it('documents multipart Blob/File inference differences', () => {
    // The TypeScript model declares `Blob | File`, while Zod's
    // `z.instanceof(Blob)` output type is narrower in its inferred domain.
    expectTypeOf<
      Infer<typeof ZodSchemas.UploadMediaBody>['file']
    >().toMatchTypeOf<UploadMediaBody['file']>()
  })

  it('keeps query parameter input types compatible with models that contain defaults', () => {
    expectTypeOf<
      InferInput<typeof ZodSchemas.ListAdminUsersQueryParams>
    >().toMatchTypeOf<ListAdminUsersParams>()
    expectTypeOf<ListAdminUsersParams>().toMatchTypeOf<
      InferInput<typeof ZodSchemas.ListAdminUsersQueryParams>
    >()
    expectTypeOf<
      InferInput<typeof ZodSchemas.ListCurrentUserSessionsQueryParams>
    >().toMatchTypeOf<ListCurrentUserSessionsParams>()
    expectTypeOf<ListCurrentUserSessionsParams>().toMatchTypeOf<
      InferInput<typeof ZodSchemas.ListCurrentUserSessionsQueryParams>
    >()
    expectTypeOf<
      InferInput<typeof ZodSchemas.ListMediaQueryParams>
    >().toMatchTypeOf<ListMediaParams>()
    expectTypeOf<ListMediaParams>().toMatchTypeOf<
      InferInput<typeof ZodSchemas.ListMediaQueryParams>
    >()
  })

  it('documents the known UpdateAdminUserProfileBody minProperties exception', () => {
    // Orval 8.53.0 drops `minProperties: 1`; the generated Zod object infers
    // optional fields without the model's at-least-one-field union. The
    // requireAtLeastOneApiField helper restores the runtime constraint.
    expectTypeOf<
      Infer<typeof ZodSchemas.UpdateAdminUserProfileBody>
    >().toMatchTypeOf<{
      email?: string
      nickname?: string
    }>()
  })
})
