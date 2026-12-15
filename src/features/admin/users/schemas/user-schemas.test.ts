import { describe, expect, it } from 'vitest'
import {
  buildAdminUserProfilePatch,
  createAdminUserSchema,
  createEditAdminUserSchema,
  createResetAdminUserPasswordSchema,
  createUpdateAdminUserRoleSchema,
  createUpdateAdminUserStatusSchema,
  hasActualEmailChange,
} from './user-schemas'
import type { TFunction } from 'i18next'

const t = ((key: string) => key) as unknown as TFunction
const createSchema = createAdminUserSchema(t)
const editSchema = createEditAdminUserSchema(t)
const resetSchema = createResetAdminUserPasswordSchema(t)
const updateRoleSchema = createUpdateAdminUserRoleSchema(t)
const updateStatusSchema = createUpdateAdminUserStatusSchema(t)

const validCreate = {
  email: 'neo@example.com',
  nickname: 'Neo',
  password: 'Abcdefg!',
  role: 'user',
  status: 'active',
} as const

function issuesFor(
  result:
    | { success: true }
    | { success: false; error: { issues: { message: string }[] } },
) {
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('admin user schemas', () => {
  it('accepts valid create payloads with selectable role and status', () => {
    expect(createSchema.safeParse(validCreate).success).toBe(true)
    expect(
      createSchema.safeParse({
        ...validCreate,
        role: 'admin',
        status: 'disabled',
      }).success,
    ).toBe(true)
  })

  it('validates create email, nickname, password, role and status', () => {
    const missing = createSchema.safeParse({
      ...validCreate,
      email: '',
      nickname: '',
      password: '',
    })
    expect(issuesFor(missing)).toEqual(
      expect.arrayContaining([
        'admin.users.form.emailMissing',
        'admin.users.form.nicknameMissing',
        'admin.users.form.passwordMissing',
      ]),
    )

    const invalidEmail = createSchema.safeParse({
      ...validCreate,
      email: 'not-an-email',
    })
    expect(issuesFor(invalidEmail)).toContain('admin.users.form.emailInvalid')

    const longEmail = createSchema.safeParse({
      ...validCreate,
      email: `${'a'.repeat(250)}@b.co`,
    })
    expect(issuesFor(longEmail)).toContain('admin.users.form.emailTooLong')

    const invalidNickname = createSchema.safeParse({
      ...validCreate,
      nickname: 'a',
    })
    expect(issuesFor(invalidNickname)).toContain(
      'admin.users.form.nicknameInvalid',
    )

    const shortPassword = createSchema.safeParse({
      ...validCreate,
      password: 'Abc!',
    })
    expect(issuesFor(shortPassword)).toContain(
      'admin.users.form.passwordInvalid',
    )

    const tooLongPassword = createSchema.safeParse({
      ...validCreate,
      password: `A${'b'.repeat(23)}!`,
    })
    expect(issuesFor(tooLongPassword)).toContain(
      'admin.users.form.passwordTooLong',
    )

    const whitespacePassword = createSchema.safeParse({
      ...validCreate,
      password: 'Abc defg!',
    })
    expect(issuesFor(whitespacePassword)).toContain(
      'admin.users.form.passwordWhitespace',
    )

    const wrongCharacters = createSchema.safeParse({
      ...validCreate,
      password: 'Abcdefg密!',
    })
    expect(issuesFor(wrongCharacters)).toContain(
      'admin.users.form.passwordType',
    )

    const invalidRole = createSchema.safeParse({
      ...validCreate,
      role: 'owner',
    })
    expect(issuesFor(invalidRole)).toContain('admin.users.form.roleInvalid')

    const invalidStatus = createSchema.safeParse({
      ...validCreate,
      status: 'deleted',
    })
    expect(issuesFor(invalidStatus)).toContain('admin.users.form.statusInvalid')
  })

  it('validates role update payloads', () => {
    expect(updateRoleSchema.safeParse({ role: 'user' }).success).toBe(true)
    expect(updateRoleSchema.safeParse({ role: 'admin' }).success).toBe(true)
    expect(issuesFor(updateRoleSchema.safeParse({ role: 'owner' }))).toContain(
      'admin.users.form.roleInvalid',
    )
  })

  it('validates status update payloads', () => {
    expect(updateStatusSchema.safeParse({ status: 'active' }).success).toBe(
      true,
    )
    expect(updateStatusSchema.safeParse({ status: 'banned' }).success).toBe(
      true,
    )
    expect(
      issuesFor(updateStatusSchema.safeParse({ status: 'deleted' })),
    ).toContain('admin.users.form.statusInvalid')
  })

  it('validates edit fields and password confirmation', () => {
    expect(
      editSchema.safeParse({
        email: 'neo@example.com',
        nickname: 'Neo',
      }).success,
    ).toBe(true)

    expect(
      resetSchema.safeParse({
        newPassword: 'Abcdefg!',
        confirmPassword: 'Abcdefg!',
      }).success,
    ).toBe(true)

    const mismatch = resetSchema.safeParse({
      newPassword: 'Abcdefg!',
      confirmPassword: 'Different1!',
    })
    expect(issuesFor(mismatch)).toContain('admin.users.form.passwordMismatch')

    const missingConfirm = resetSchema.safeParse({
      newPassword: 'Abcdefg!',
      confirmPassword: '',
    })
    expect(issuesFor(missingConfirm)).toContain(
      'admin.users.form.confirmPasswordMissing',
    )
  })

  it('builds profile patches with only changed fields', () => {
    const user = { email: 'neo@example.com', nickname: 'Neo' }

    expect(
      buildAdminUserProfilePatch(
        { email: ' neo@example.com ', nickname: ' Neo ' },
        user,
      ),
    ).toBeNull()
    expect(
      buildAdminUserProfilePatch(
        { email: 'NEO@EXAMPLE.COM', nickname: 'Neo' },
        user,
      ),
    ).toBeNull()
    expect(
      buildAdminUserProfilePatch(
        { email: 'neo@example.com', nickname: 'Neo Updated' },
        user,
      ),
    ).toEqual({ nickname: 'Neo Updated' })
    expect(
      buildAdminUserProfilePatch(
        { email: 'new@example.com', nickname: 'Neo' },
        user,
      ),
    ).toEqual({ email: 'new@example.com' })
    expect(
      buildAdminUserProfilePatch(
        { email: 'new@example.com', nickname: 'Neo Updated' },
        user,
      ),
    ).toEqual({
      email: 'new@example.com',
      nickname: 'Neo Updated',
    })
  })

  it('compares actual email changes using trimmed lowercased values', () => {
    expect(hasActualEmailChange(' NEO@Example.com ', 'neo@example.com')).toBe(
      false,
    )
    expect(hasActualEmailChange('neo2@example.com', 'neo@example.com')).toBe(
      true,
    )
  })
})
