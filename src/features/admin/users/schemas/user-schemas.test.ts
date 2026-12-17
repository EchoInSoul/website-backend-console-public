import { describe, expect, it } from 'vitest'
import { validateZodForm } from '#/lib/validation/form-schema'
import {
  buildAdminUserProfilePatch,
  createAdminUserFormMessageMapper,
  createAdminUserSchema,
  createEditAdminUserSchema,
  createResetAdminUserPasswordSchema,
  createUpdateAdminUserProfilePatchSchema,
  createUpdateAdminUserStatusSchema,
  hasActualEmailChange,
} from './user-schemas'
import type { TFunction } from 'i18next'

import type { z } from 'zod'

const t = ((key: string) => key) as unknown as TFunction
const messageMapper = createAdminUserFormMessageMapper(t)
const createSchema = createAdminUserSchema(t)
const editSchema = createEditAdminUserSchema(t)
const resetSchema = createResetAdminUserPasswordSchema(t)
const updateStatusSchema = createUpdateAdminUserStatusSchema(t)

const validCreate = {
  email: 'neo@example.com',
  nickname: 'Neo',
  password: 'Abcdefg!',
  status: 'active',
} as const

function issuesFor(
  result:
    | { success: true }
    | {
        success: false
        error: { issues: { message: string }[] }
      },
) {
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

function parseCreate(values: unknown) {
  return validateZodForm(
    createSchema,
    values as z.input<typeof createSchema>,
    messageMapper,
  )
}

function parseEdit(values: unknown) {
  return validateZodForm(
    editSchema,
    values as z.input<typeof editSchema>,
    messageMapper,
  )
}

function parseReset(values: unknown) {
  return validateZodForm(
    resetSchema,
    values as z.input<typeof resetSchema>,
    messageMapper,
  )
}

function parseUpdateStatus(values: unknown) {
  return validateZodForm(
    updateStatusSchema,
    values as z.input<typeof updateStatusSchema>,
    messageMapper,
  )
}

describe('admin user schemas', () => {
  it('accepts valid create payloads with selectable status', () => {
    expect(parseCreate(validCreate).success).toBe(true)
    expect(
      parseCreate({
        ...validCreate,
        status: 'disabled',
      }).success,
    ).toBe(true)
  })

  it('validates create email, nickname, password and status', () => {
    const missing = parseCreate({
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

    const invalidEmail = parseCreate({
      ...validCreate,
      email: 'not-an-email',
    })
    expect(issuesFor(invalidEmail)).toContain('admin.users.form.emailInvalid')

    const longEmail = parseCreate({
      ...validCreate,
      email: `${'a'.repeat(250)}@b.co`,
    })
    expect(issuesFor(longEmail)).toContain('admin.users.form.emailTooLong')

    const invalidNickname = parseCreate({
      ...validCreate,
      nickname: 'a',
    })
    expect(issuesFor(invalidNickname)).toContain(
      'admin.users.form.nicknameInvalid',
    )

    const shortPassword = parseCreate({
      ...validCreate,
      password: 'Abc!',
    })
    expect(issuesFor(shortPassword)).toContain(
      'admin.users.form.passwordInvalid',
    )

    const tooLongPassword = parseCreate({
      ...validCreate,
      password: `A${'b'.repeat(23)}!`,
    })
    expect(issuesFor(tooLongPassword)).toContain(
      'admin.users.form.passwordTooLong',
    )

    const whitespacePassword = parseCreate({
      ...validCreate,
      password: 'Abc defg!',
    })
    expect(issuesFor(whitespacePassword)).toContain(
      'admin.users.form.passwordWhitespace',
    )

    const wrongCharacters = parseCreate({
      ...validCreate,
      password: 'Abcdefg密!',
    })
    expect(issuesFor(wrongCharacters)).toContain(
      'admin.users.form.passwordType',
    )

    const invalidStatus = parseCreate({
      ...validCreate,
      status: 'deleted',
    })
    expect(issuesFor(invalidStatus)).toContain('admin.users.form.statusInvalid')
  })

  it('validates status update payloads', () => {
    expect(parseUpdateStatus({ status: 'active' }).success).toBe(true)
    expect(parseUpdateStatus({ status: 'banned' }).success).toBe(true)
    expect(issuesFor(parseUpdateStatus({ status: 'deleted' }))).toContain(
      'admin.users.form.statusInvalid',
    )
  })

  it('validates edit fields and password confirmation', () => {
    expect(
      parseEdit({
        email: 'neo@example.com',
        nickname: 'Neo',
      }).success,
    ).toBe(true)

    expect(
      parseReset({
        newPassword: 'Abcdefg!',
        confirmPassword: 'Abcdefg!',
      }).success,
    ).toBe(true)

    const mismatch = parseReset({
      newPassword: 'Abcdefg!',
      confirmPassword: 'Different1!',
    })
    expect(issuesFor(mismatch)).toContain('admin.users.form.passwordMismatch')

    const missingConfirm = parseReset({
      newPassword: 'Abcdefg!',
      confirmPassword: '',
    })
    expect(issuesFor(missingConfirm)).toContain(
      'admin.users.form.confirmPasswordMissing',
    )
  })

  it('restores the at-least-one-field patch semantics lost by Zod generation', () => {
    const patchSchema = createUpdateAdminUserProfilePatchSchema()

    expect(patchSchema.safeParse({}).success).toBe(false)
    expect(patchSchema.safeParse({ email: 'neo@example.com' }).success).toBe(
      true,
    )
    expect(patchSchema.safeParse({ nickname: 'Neo' }).success).toBe(true)
    expect(
      patchSchema.safeParse({
        email: 'neo@example.com',
        nickname: 'Neo',
      }).success,
    ).toBe(true)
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
