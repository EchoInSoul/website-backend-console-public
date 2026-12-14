import { beforeEach, describe, expect, it, vi } from 'vitest'
import { uploadMedia } from '#/integrations/api/generated/media/media'
import { updateCurrentUser } from '#/integrations/api/generated/user/user'
import { updateCurrentUserProfile, uploadAvatarMedia } from './profile-api'
import type {
  MediaDetailResponse,
  User,
  UserResponse,
} from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/media/media', () => ({
  uploadMedia: vi.fn(),
}))

vi.mock('#/integrations/api/generated/user/user', () => ({
  updateCurrentUser: vi.fn(),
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

  it('uploads a public media file and unwraps MediaDetailResponse.data.id', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(uploadMedia).mockResolvedValue({
      data: { id: 'media-1' },
    } as MediaDetailResponse)

    await expect(uploadAvatarMedia(file)).resolves.toBe('media-1')
    expect(uploadMedia).toHaveBeenCalledWith({ file, access: 'public' })
  })
})
