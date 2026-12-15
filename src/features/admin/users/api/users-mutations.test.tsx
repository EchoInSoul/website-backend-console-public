import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  bulkDeleteAdminUsers,
  bulkUpdateAdminUserStatus,
  createAdminUser,
  deleteAdminUser,
  deleteAdminUserAvatar,
  resetAdminUserPassword,
  updateAdminUserProfile,
  updateAdminUserRole,
  updateAdminUserStatus,
  uploadAdminUserAvatar,
} from '#/integrations/api/generated/admin/admin'
import { adminUsersKeys } from './users-queries'
import {
  useBulkDeleteAdminUsersMutation,
  useBulkUpdateAdminUserStatusMutation,
  useCreateAdminUserMutation,
  useDeleteAdminUserAvatarMutation,
  useDeleteAdminUserMutation,
  useResetAdminUserPasswordMutation,
  useUpdateAdminUserProfileMutation,
  useUpdateAdminUserRoleMutation,
  useUpdateAdminUserStatusMutation,
  useUploadAdminUserAvatarMutation,
} from './users-mutations'
import type { ReactNode } from 'react'
import type { User, UserDataResponse } from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/generated/admin/admin', () => ({
  bulkDeleteAdminUsers: vi.fn(),
  bulkUpdateAdminUserStatus: vi.fn(),
  createAdminUser: vi.fn(),
  deleteAdminUser: vi.fn(),
  deleteAdminUserAvatar: vi.fn(),
  resetAdminUserPassword: vi.fn(),
  updateAdminUserProfile: vi.fn(),
  updateAdminUserRole: vi.fn(),
  updateAdminUserStatus: vi.fn(),
  uploadAdminUserAvatar: vi.fn(),
}))

const user: User = {
  id: 'user-2',
  username: 'neo',
  email: 'neo@example.com',
  nickname: 'Neo',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_100,
}

const dataResponse: UserDataResponse = { data: user }

function axiosError(status: number, code: string) {
  return {
    isAxiosError: true,
    message: code,
    response: {
      status,
      data: { error: { code, message: code } },
    },
  }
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

describe('admin user mutations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a user with selected role and status and invalidates lists', async () => {
    vi.mocked(createAdminUser).mockResolvedValue(dataResponse)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useCreateAdminUserMutation(), {
      wrapper: Wrapper,
    })
    const body = {
      email: 'neo@example.com',
      nickname: 'Neo',
      password: 'Abcdefg!',
      role: 'admin',
      status: 'disabled',
    } as const

    await act(async () => {
      await result.current.mutateAsync(body)
    })

    expect(createAdminUser).toHaveBeenCalledWith(body)
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('updates only the patch and invalidates detail and list queries', async () => {
    vi.mocked(updateAdminUserProfile).mockResolvedValue(dataResponse)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useUpdateAdminUserProfileMutation(), {
      wrapper: Wrapper,
    })

    await act(async () => {
      await result.current.mutateAsync({
        userId: user.id,
        body: { nickname: 'Neo Updated' },
      })
    })

    expect(updateAdminUserProfile).toHaveBeenCalledWith(user.id, {
      nickname: 'Neo Updated',
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('uploads and deletes a target user avatar and invalidates affected queries', async () => {
    const updatedUser: User = {
      ...user,
      avatar: { mediaId: 'media-1', url: '/storage/avatars/new.png' },
    }
    vi.mocked(uploadAdminUserAvatar).mockResolvedValue({ data: updatedUser })
    vi.mocked(deleteAdminUserAvatar).mockResolvedValue(undefined)
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const uploadHook = renderHook(() => useUploadAdminUserAvatarMutation(), {
      wrapper: Wrapper,
    })
    const deleteHook = renderHook(() => useDeleteAdminUserAvatarMutation(), {
      wrapper: Wrapper,
    })

    await act(() =>
      uploadHook.result.current.mutateAsync({ userId: user.id, file }),
    )
    await act(() => deleteHook.result.current.mutateAsync(user.id))

    expect(uploadAdminUserAvatar).toHaveBeenCalledWith(user.id, { file })
    expect(deleteAdminUserAvatar).toHaveBeenCalledWith(user.id)
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('updates status and resets password with only the new password', async () => {
    vi.mocked(updateAdminUserStatus).mockResolvedValue(dataResponse)
    vi.mocked(resetAdminUserPassword).mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const statusHook = renderHook(() => useUpdateAdminUserStatusMutation(), {
      wrapper: Wrapper,
    })
    const passwordHook = renderHook(() => useResetAdminUserPasswordMutation(), {
      wrapper: Wrapper,
    })

    await act(async () => {
      await statusHook.result.current.mutateAsync({
        userId: user.id,
        status: 'banned',
      })
    })
    await act(async () => {
      await passwordHook.result.current.mutateAsync({
        userId: user.id,
        newPassword: 'Abcdefg!',
      })
    })

    expect(updateAdminUserStatus).toHaveBeenCalledWith(user.id, {
      status: 'banned',
    })
    expect(resetAdminUserPassword).toHaveBeenCalledWith(user.id, {
      newPassword: 'Abcdefg!',
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('updates role and invalidates detail and list queries', async () => {
    vi.mocked(updateAdminUserRole).mockResolvedValue({
      data: { ...user, role: 'admin' },
    })
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useUpdateAdminUserRoleMutation(), {
      wrapper: Wrapper,
    })

    await act(async () => {
      await result.current.mutateAsync({
        userId: user.id,
        role: 'admin',
      })
    })

    expect(updateAdminUserRole).toHaveBeenCalledWith(user.id, {
      role: 'admin',
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('deletes a user and invalidates detail and list queries', async () => {
    vi.mocked(deleteAdminUser).mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useDeleteAdminUserMutation(), {
      wrapper: Wrapper,
    })

    await act(() => result.current.mutateAsync(user.id))

    expect(deleteAdminUser).toHaveBeenCalledWith(user.id)
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('bulk updates status and bulk deletes users and invalidates affected queries', async () => {
    vi.mocked(bulkUpdateAdminUserStatus).mockResolvedValue({
      data: { updatedCount: 2 },
    })
    vi.mocked(bulkDeleteAdminUsers).mockResolvedValue({
      data: { deletedCount: 2 },
    })
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const statusHook = renderHook(
      () => useBulkUpdateAdminUserStatusMutation(),
      { wrapper: Wrapper },
    )
    const deleteHook = renderHook(() => useBulkDeleteAdminUsersMutation(), {
      wrapper: Wrapper,
    })

    await act(() =>
      statusHook.result.current.mutateAsync({
        ids: ['user-2', 'user-3'],
        status: 'disabled',
      }),
    )
    await act(() => deleteHook.result.current.mutateAsync(['user-4', 'user-5']))

    expect(bulkUpdateAdminUserStatus).toHaveBeenCalledWith({
      ids: ['user-2', 'user-3'],
      status: 'disabled',
    })
    expect(bulkDeleteAdminUsers).toHaveBeenCalledWith({
      ids: ['user-4', 'user-5'],
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-2'),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-3'),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-4'),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('invalidates detail and list queries when the target is not found', async () => {
    vi.mocked(updateAdminUserStatus).mockRejectedValue(
      axiosError(404, 'USER_NOT_FOUND'),
    )
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useUpdateAdminUserStatusMutation(), {
      wrapper: Wrapper,
    })

    await act(async () => {
      await result.current
        .mutateAsync({
          userId: user.id,
          status: 'disabled',
        })
        .catch(() => undefined)
    })

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: adminUsersKeys.detail(user.id),
      })
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: adminUsersKeys.lists(),
      })
    })
  })
})
