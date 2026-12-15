import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  deleteCurrentUserAvatar,
  updateCurrentUser,
  uploadCurrentUserAvatar,
} from '#/integrations/api/generated/user/user'
import {
  deleteCurrentUserAvatar as deleteCurrentUserAvatarRequest,
  updateCurrentUserProfile,
  uploadCurrentUserAvatar as uploadCurrentUserAvatarFile,
} from './profile-api'
import type { User, UserResponse } from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/user/user', () => ({
  deleteCurrentUserAvatar: vi.fn(),
  updateCurrentUser: vi.fn(),
  uploadCurrentUserAvatar: vi.fn(),
}))

const user: User = {
  id: 'user-1',
  username: 'zhang_san',
  email: 'zhang@example.com',
  nickname: '张三',
  avatar: null,
  role: 'admin',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_000,
}

describe('profile API wrappers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('unwraps the current user from UserResponse', async () => {
    vi.mocked(updateCurrentUser).mockResolvedValue({
      data: { user: { ...user, nickname: '李四' } },
    } satisfies UserResponse)

    await expect(
      updateCurrentUserProfile({ nickname: '李四' }),
    ).resolves.toMatchObject({ nickname: '李四' })
    expect(updateCurrentUser).toHaveBeenCalledWith({ nickname: '李四' })
  })

  it('uploads the avatar file through the dedicated endpoint and unwraps the user', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const updatedUser: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    vi.mocked(uploadCurrentUserAvatar).mockResolvedValue({
      data: { user: updatedUser },
    } satisfies UserResponse)

    await expect(uploadCurrentUserAvatarFile(file)).resolves.toEqual(
      updatedUser,
    )
    expect(uploadCurrentUserAvatar).toHaveBeenCalledWith({ file })
    expect(deleteCurrentUserAvatar).not.toHaveBeenCalled()
  })

  it('deletes the current avatar through the dedicated endpoint', async () => {
    vi.mocked(deleteCurrentUserAvatar).mockResolvedValue(undefined)

    await expect(deleteCurrentUserAvatarRequest()).resolves.toBeUndefined()
    expect(deleteCurrentUserAvatar).toHaveBeenCalledWith()
  })
})
