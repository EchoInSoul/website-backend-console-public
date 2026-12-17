import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authKeys } from '#/integrations/auth/auth-keys'
import {
  deleteCurrentUserAvatar,
  updateCurrentUser,
  uploadCurrentUserAvatar,
} from '#/integrations/api/generated/user/user'
import { customInstance } from '#/integrations/api/orval-mutator'
import {
  useChangeAvatarMutation,
  useRemoveAvatarMutation,
  useUpdateNicknameMutation,
} from './profile-mutations'
import type * as GeneratedUserApi from '#/integrations/api/generated/user/user'
import type { QueryClient as QueryClientType } from '@tanstack/react-query'
import type { User } from '#/integrations/api/generated/model'
import type { ReactNode } from 'react'

vi.mock('#/integrations/api/orval-mutator', () => ({ customInstance: vi.fn() }))

vi.mock('#/integrations/api/generated/user/user', async (importOriginal) => {
  const actual = await importOriginal<typeof GeneratedUserApi>()

  return {
    ...actual,
    deleteCurrentUserAvatar: vi.fn(),
    updateCurrentUser: vi.fn(),
    uploadCurrentUserAvatar: vi.fn(),
  }
})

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
    vi.mocked(customInstance).mockImplementation(async (config) => {
      if (config.url === '/api/v1/user/me' && config.method === 'PATCH')
        return vi.mocked(updateCurrentUser)(config.data)
      if (config.url === '/api/v1/user/me/avatar' && config.method === 'POST')
        return vi.mocked(uploadCurrentUserAvatar)({
          file: (config.data as FormData).get('file') as File,
        })
      if (config.url === '/api/v1/user/me/avatar' && config.method === 'DELETE')
        return vi.mocked(deleteCurrentUserAvatar)()
      throw new Error(
        'Unmocked generated request: ' + config.method + ' ' + config.url,
      )
    })
  })

  it('updates the nickname and writes the returned user to the current-user cache', async () => {
    const updatedUser: User = { ...user, nickname: '李四' }
    vi.mocked(updateCurrentUser).mockResolvedValue({
      data: { user: updatedUser },
    })
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useUpdateNicknameMutation(),
      queryClient,
    )

    await act(() => result.current.mutateAsync('李四'))

    expect(updateCurrentUser).toHaveBeenCalledWith({ nickname: '李四' })
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
  })

  it('uploads the avatar directly and writes the returned user to the cache', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const updatedUser: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    vi.mocked(uploadCurrentUserAvatar).mockResolvedValue({
      data: { user: updatedUser },
    })
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useChangeAvatarMutation(),
      queryClient,
    )

    await act(() => result.current.mutateAsync(file))

    expect(uploadCurrentUserAvatar).toHaveBeenCalledWith({ file })
    expect(updateCurrentUser).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(updatedUser)
  })

  it('does not update the cache when avatar upload fails', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    vi.mocked(uploadCurrentUserAvatar).mockRejectedValue(
      new Error('upload failed'),
    )
    const { queryClient } = createWrapper()
    const { result } = renderMutationHook(
      () => useChangeAvatarMutation(),
      queryClient,
    )

    await expect(result.current.mutateAsync(file)).rejects.toThrow(
      'upload failed',
    )

    expect(queryClient.getQueryData(authKeys.currentUser)).toBeUndefined()
  })

  it('clears the cached avatar after a successful avatar deletion', async () => {
    vi.mocked(deleteCurrentUserAvatar).mockResolvedValue(undefined)
    const userWithAvatar: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    const { queryClient } = createWrapper()
    queryClient.setQueryData(authKeys.currentUser, userWithAvatar)
    const { result } = renderMutationHook(
      () => useRemoveAvatarMutation(),
      queryClient,
    )

    await act(() => result.current.mutateAsync())

    expect(deleteCurrentUserAvatar).toHaveBeenCalledWith()
    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual({
      ...userWithAvatar,
      avatar: null,
    })
  })

  it('keeps the cached avatar when deletion fails', async () => {
    vi.mocked(deleteCurrentUserAvatar).mockRejectedValue(
      new Error('delete failed'),
    )
    const userWithAvatar: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/avatar.png' },
    }
    const { queryClient } = createWrapper()
    queryClient.setQueryData(authKeys.currentUser, userWithAvatar)
    const { result } = renderMutationHook(
      () => useRemoveAvatarMutation(),
      queryClient,
    )

    await expect(result.current.mutateAsync()).rejects.toThrow('delete failed')

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(
      userWithAvatar,
    )
  })
})
