import { describe, expect, it } from 'vitest'
import { ZodSchemas, requireAtLeastOneApiField } from '#/integrations/api'

const validUser = {
  id: 'user-1',
  username: 'user_name',
  email: 'user@example.com',
  nickname: 'User',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
} as const

const validSession = {
  id: 'session-1',
  isCurrent: true,
  createdAt: 1_700_000_000,
  lastActivityAt: 1_700_000_000,
  expiresAt: 1_700_600_000,
  ipAddress: null,
  userAgent: null,
  device: 'Desktop',
  deviceType: 'desktop',
  browser: 'Chrome',
  os: 'Windows',
  location: null,
} as const

const validMediaListItem = {
  id: 'media-1',
  originalName: 'cat.png',
  mimeType: 'image/png',
  mediaType: 'image',
  size: 1024,
  access: 'public',
  width: 640,
  height: 480,
  createdAt: 1_700_000_000,
  url: '/storage/cat.png',
} as const

const validCreateAdminUser = {
  email: 'neo@example.com',
  nickname: 'Neo',
  password: 'Abcdefg!',
} as const

const validUuid = '550e8400-e29b-41d4-a716-446655440000'

describe('generated Zod runtime contract', () => {
  it('enforces required, optional and nullable semantics', () => {
    expect(ZodSchemas.User.safeParse(validUser).success).toBe(true)
    expect(
      ZodSchemas.User.safeParse({ ...validUser, email: undefined }).success,
    ).toBe(false)
    expect(
      ZodSchemas.User.safeParse({
        ...validUser,
        avatar: { mediaId: 'media-1', url: '/storage/avatar.png' },
      }).success,
    ).toBe(true)
    expect(
      ZodSchemas.User.safeParse({ ...validUser, avatar: null }).success,
    ).toBe(true)
    expect(
      ZodSchemas.User.safeParse({ ...validUser, avatar: 'bad' }).success,
    ).toBe(false)
    expect(
      ZodSchemas.User.safeParse({ ...validUser, avatar: undefined }).success,
    ).toBe(false)

    expect(ZodSchemas.Session.safeParse(validSession).success).toBe(true)
    expect(
      ZodSchemas.Session.safeParse({ ...validSession, ipAddress: undefined })
        .success,
    ).toBe(false)
    expect(
      ZodSchemas.Session.safeParse({ ...validSession, ipAddress: '127.0.0.1' })
        .success,
    ).toBe(true)

    expect(ZodSchemas.UpdateCurrentUserBody.safeParse({}).success).toBe(true)
    expect(
      ZodSchemas.UpdateCurrentUserBody.safeParse({ nickname: 'ab' }).success,
    ).toBe(true)
    expect(
      ZodSchemas.UpdateCurrentUserBody.safeParse({ nickname: 'a' }).success,
    ).toBe(false)
    expect(
      ZodSchemas.UpdateCurrentUserBody.safeParse({ nickname: null }).success,
    ).toBe(false)
  })

  it('enforces enums and rejects unknown enum values', () => {
    for (const role of ['admin', 'user']) {
      expect(ZodSchemas.User.safeParse({ ...validUser, role }).success).toBe(
        true,
      )
    }
    expect(
      ZodSchemas.User.safeParse({ ...validUser, role: 'root' }).success,
    ).toBe(false)

    for (const status of ['active', 'banned', 'disabled']) {
      expect(
        ZodSchemas.UpdateAdminUserStatusBody.safeParse({ status }).success,
      ).toBe(true)
    }
    expect(
      ZodSchemas.UpdateAdminUserStatusBody.safeParse({ status: 'deleted' })
        .success,
    ).toBe(false)
  })

  it('enforces string length, pattern and format constraints', () => {
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        email: 'not-an-email',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        email: `${'a'.repeat(250)}@b.co`,
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        nickname: 'a',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        nickname: 'a'.repeat(20),
      }).success,
    ).toBe(true)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        nickname: 'a'.repeat(21),
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        password: 'Abc!',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        password: 'Abcdefg/',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse(validCreateAdminUser).success,
    ).toBe(true)

    expect(
      ZodSchemas.LoginAdminBody.safeParse({ email: 'x', password: '' }).success,
    ).toBe(false)
    expect(
      ZodSchemas.LoginAdminBody.safeParse({ email: '', password: 'pw' })
        .success,
    ).toBe(false)
    expect(
      ZodSchemas.LoginAdminBody.safeParse({
        email: 'a'.repeat(255),
        password: 'pw',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.LoginAdminBody.safeParse({ email: 'x', password: 'pw' })
        .success,
    ).toBe(true)
    expect(
      ZodSchemas.LoginUserBody.safeParse({
        email: 'not-an-email',
        password: 'pw',
      }).success,
    ).toBe(true)

    expect(
      ZodSchemas.RegisterUserBody.safeParse({
        nickname: 'Neo',
        email: 'neo@example.com',
        password: 'Abcdefg!',
      }).success,
    ).toBe(true)
    expect(
      ZodSchemas.RegisterUserBody.safeParse({
        nickname: 'Neo',
        email: 'neo@example.com',
        password: 'Abc!',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.RegisterUserBody.safeParse({
        nickname: 'a',
        email: 'neo@example.com',
        password: 'Abcdefg!',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.RegisterUserBody.safeParse({
        nickname: 'Neo',
        email: 'not-an-email',
        password: 'Abcdefg!',
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.RegisterUserBody.safeParse({
        nickname: 'Neo',
        email: `${'a'.repeat(250)}@b.co`,
        password: 'Abcdefg!',
      }).success,
    ).toBe(false)
  })

  it('enforces numeric bounds and integer checks', () => {
    expect(
      ZodSchemas.ListAdminUsersQueryParams.safeParse({ page: 0 }).success,
    ).toBe(false)
    expect(
      ZodSchemas.ListAdminUsersQueryParams.safeParse({ page: 1 }).success,
    ).toBe(true)
    expect(
      ZodSchemas.ListAdminUsersQueryParams.safeParse({ page: 1.5 }).success,
    ).toBe(false)
    expect(
      ZodSchemas.ListAdminUsersQueryParams.safeParse({ pageSize: 101 }).success,
    ).toBe(false)
    expect(ZodSchemas.ListAdminUsersQueryParams.parse({}).page).toBe(1)
    expect(ZodSchemas.ListAdminUsersQueryParams.parse({}).pageSize).toBe(20)

    expect(ZodSchemas.MediaListItem.safeParse(validMediaListItem).success).toBe(
      true,
    )
    expect(
      ZodSchemas.MediaListItem.safeParse({ ...validMediaListItem, width: 0 })
        .success,
    ).toBe(false)
    expect(
      ZodSchemas.MediaListItem.safeParse({ ...validMediaListItem, width: null })
        .success,
    ).toBe(true)
    expect(
      ZodSchemas.MediaListItem.safeParse({ ...validMediaListItem, size: -1 })
        .success,
    ).toBe(false)

    expect(
      ZodSchemas.ListMediaQueryParams.safeParse({ createdFrom: null }).success,
    ).toBe(false)
    expect(
      ZodSchemas.ListMediaQueryParams.safeParse({ minSize: null }).success,
    ).toBe(false)
    expect(ZodSchemas.ListMediaQueryParams.safeParse({}).success).toBe(true)
    expect(
      ZodSchemas.ListMediaQueryParams.safeParse({ createdFrom: 0 }).success,
    ).toBe(true)
    expect(
      ZodSchemas.ListMediaQueryParams.safeParse({
        createdFrom: 8_640_000_000_000,
      }).success,
    ).toBe(false)
  })

  it('enforces array bounds and UUID formats', () => {
    expect(
      ZodSchemas.BulkDeleteAdminUsersBody.safeParse({ ids: [] }).success,
    ).toBe(false)
    expect(
      ZodSchemas.BulkDeleteAdminUsersBody.safeParse({ ids: [validUuid] })
        .success,
    ).toBe(true)
    expect(
      ZodSchemas.BulkDeleteAdminUsersBody.safeParse({ ids: ['not-a-uuid'] })
        .success,
    ).toBe(false)
    expect(
      ZodSchemas.BulkDeleteAdminUsersBody.safeParse({
        ids: Array.from({ length: 101 }, () => validUuid),
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.GetAdminUserParams.safeParse({ id: validUuid }).success,
    ).toBe(true)
    expect(
      ZodSchemas.GetAdminUserParams.safeParse({ id: 'not-a-uuid' }).success,
    ).toBe(false)
  })

  it('preserves strict additionalProperties and record schemas', () => {
    expect(
      ZodSchemas.CreateAdminUserBody.safeParse({
        ...validCreateAdminUser,
        extra: true,
      }).success,
    ).toBe(false)
    expect(
      ZodSchemas.ListAdminUsersQueryParams.safeParse({ extra: true }).success,
    ).toBe(false)
    expect(
      ZodSchemas.User.safeParse({ ...validUser, extra: true }).success,
    ).toBe(false)

    expect(
      ZodSchemas.Settings.safeParse({ siteName: 'NeoBlog', count: 2 }).success,
    ).toBe(true)
  })

  it('preserves allOf/intersection semantics for MediaDetail', () => {
    const validMediaDetail = {
      ...validMediaListItem,
      fileName: 'cat.png',
      extension: 'png',
      provider: 'local',
      storageKey: 'cat.png',
      updatedAt: 1_700_000_000,
    }

    expect(ZodSchemas.MediaDetail.safeParse(validMediaDetail).success).toBe(
      true,
    )
    const { fileName: _fileName, ...missingDetailField } = validMediaDetail
    expect(ZodSchemas.MediaDetail.safeParse(missingDetailField).success).toBe(
      false,
    )
    const { id: _id, ...missingBaseField } = validMediaDetail
    expect(ZodSchemas.MediaDetail.safeParse(missingBaseField).success).toBe(
      false,
    )
  })

  it('handles multipart Blob/File schemas', () => {
    const blob = new Blob(['image'], { type: 'image/png' })

    expect(ZodSchemas.UploadMediaBody.safeParse({ file: blob }).success).toBe(
      true,
    )
    expect(
      ZodSchemas.UploadMediaBody.safeParse({ file: blob, access: 'private' })
        .success,
    ).toBe(true)
    expect(
      ZodSchemas.UploadMediaBody.safeParse({ file: blob, access: 'secret' })
        .success,
    ).toBe(false)
    expect(
      ZodSchemas.UploadMediaBody.safeParse({ file: 'not-a-blob' }).success,
    ).toBe(false)
    expect(
      ZodSchemas.UploadMediaBody.safeParse({ file: blob, extra: 1 }).success,
    ).toBe(false)
  })

  it('documents Orval minProperties loss and restores it with the patch helper', () => {
    expect(ZodSchemas.UpdateAdminUserProfileBody.safeParse({}).success).toBe(
      true,
    )
    const patchSchema = requireAtLeastOneApiField(
      ZodSchemas.UpdateAdminUserProfileBody,
      ['email', 'nickname'],
    )
    expect(patchSchema.safeParse({}).success).toBe(false)
    expect(patchSchema.safeParse({ email: 'neo@example.com' }).success).toBe(
      true,
    )
    expect(patchSchema.safeParse({ nickname: 'Neo' }).success).toBe(true)
  })

  it('documents remaining generator and OpenAPI limitations', () => {
    // RegisterUserBody email/nickname constraints are now published in OpenAPI
    // and enforced by the generated Zod schema.
    expect(
      ZodSchemas.RegisterUserBody.safeParse({
        nickname: 'a',
        email: 'not-an-email',
        password: 'Abcdefg!',
      }).success,
    ).toBe(false)

    // OpenAPI declares uniqueItems: true, but Orval 8.53.0 does not emit a
    // uniqueItems check in generated Zod; Backend runtime still enforces
    // duplicate rejection (including case-insensitive duplicates).
    expect(
      ZodSchemas.BulkDeleteAdminUsersBody.safeParse({
        ids: [validUuid, validUuid],
      }).success,
    ).toBe(true)
  })
})
