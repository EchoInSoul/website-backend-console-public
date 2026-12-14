import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authKeys } from '#/integrations/auth/auth-keys'
import { updateCurrentUserProfile, uploadAvatarMedia } from './profile-api'
import {
  useChangeAvatarMutation,
  useRemoveAvatarMutation,
  useUpdateNicknameMutation,
} from './profile-mutations'
import type { QueryClient as QueryClientType } from '@tanstack/react-query'
import type { User } from '#/integrations/api/generated/model'
import type { ReactNode } from 'react'

vi.mock('./profile-api', () => ({
  updateCurrentUserProfile: vi.fn(),
  uploadAvatarMedia: vi.fn(),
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

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return { queryClient, Wrapper }
}

function renderMutationHook<T>(hook: () => T, queryClient: QueryClientType) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return renderHook(hook, { wrapper: Wrapper })
}

describe('profile mutations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('updates the nickname and writes the returned user to the current-user cache', async () => {
    const updatedUser: User = { ...user, nickname: '李四' }
    vi.mocked(updateCurrentUserProfile).mockResolvedValue(updatedUser)
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useUpdateNicknameMutation(),
      queryClient,
    )

    await act(() => result.current.mutateAsync('李四'))

    expect(updateCurrentUserProfile).toHaveBeenCalledWith({
      nickname: '李四',
    })
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
  })

  it('uploads and binds an avatar before updating the current-user cache', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const updatedUser: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    vi.mocked(uploadAvatarMedia).mockResolvedValue('media-1')
    vi.mocked(updateCurrentUserProfile).mockResolvedValue(updatedUser)
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useChangeAvatarMutation(),
      queryClient,
    )

    await act(() => result.current.mutateAsync(file))

    expect(uploadAvatarMedia).toHaveBeenCalledWith(file)
    expect(updateCurrentUserProfile).toHaveBeenCalledWith({
      avatarMediaId: 'media-1',
    })
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
  })

  it('does not bind or update the cache when media upload fails', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(uploadAvatarMedia).mockRejectedValue(new Error('upload failed'))
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useChangeAvatarMutation(),
      queryClient,
    )

    await expect(result.current.mutateAsync(file)).rejects.toThrow(
      'upload failed',
    )

    expect(updateCurrentUserProfile).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
  })

  it('does not update the cache when avatar binding fails after upload', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(uploadAvatarMedia).mockResolvedValue('media-1')
    vi.mocked(updateCurrentUserProfile).mockRejectedValue(
      new Error('bind failed'),
    )
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useChangeAvatarMutation(),
      queryClient,
    )

    await expect(result.current.mutateAsync(file)).rejects.toThrow(
      'bind failed',
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
  })

  it('removes the avatar with avatarMediaId null and updates the cache', async () => {
    const updatedUser: User = { ...user, avatar: null }
    vi.mocked(updateCurrentUserProfile).mockResolvedValue(updatedUser)
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useRemoveAvatarMutation(),
      queryClient,
    )

    await act(() => result.current.mutateAsync())

    expect(updateCurrentUserProfile).toHaveBeenCalledWith({
      avatarMediaId: null,
    })
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
  })
})
