import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { customInstance } from '#/integrations/api/orval-mutator'
import { adminUsersKeys } from './users-queries'
import {
  useBulkDeleteAdminUsersMutation,
  useBulkUpdateAdminUserStatusMutation,
  useCreateAdminUserMutation,
  useDeleteAdminUserAvatarMutation,
  useDeleteAdminUserMutation,
  useResetAdminUserPasswordMutation,
  useUpdateAdminUserProfileMutation,
  useUpdateAdminUserStatusMutation,
  useUploadAdminUserAvatarMutation,
} from './users-mutations'
import type { ReactNode } from 'react'
import type { User, UserDataResponse } from '#/integrations/api/generated/model'

vi.mock('#/integrations/api/orval-mutator', () => ({
  customInstance: vi.fn(),
}))

const customInstanceMock = vi.mocked(customInstance) as unknown as {
  mockResolvedValue: (value: unknown) => void
  mockRejectedValue: (reason: unknown) => void
  mockResolvedValueOnce: (value: unknown) => MockApi
  mockRejectedValueOnce: (reason: unknown) => MockApi
}
type MockApi = typeof customInstanceMock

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

  it('creates a user with selected status and invalidates lists', async () => {
    customInstanceMock.mockResolvedValue(dataResponse)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useCreateAdminUserMutation(), {
      wrapper: Wrapper,
    })
    const body = {
      email: 'neo@example.com',
      nickname: 'Neo',
      password: 'Abcdefg!',
      status: 'disabled',
    } as const

    await act(async () => {
      await result.current.mutateAsync(body)
    })

    expect(customInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/admin/users',
        method: 'POST',
        data: body,
      }),
      undefined,
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('updates only the patch and invalidates detail and list queries', async () => {
    customInstanceMock.mockResolvedValue(dataResponse)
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

    expect(customInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `/api/v1/admin/users/${user.id}`,
        method: 'PATCH',
        data: { nickname: 'Neo Updated' },
      }),
      undefined,
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
      exact: true,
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
    customInstanceMock.mockResolvedValue({ data: updatedUser })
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

    expect(customInstance).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        url: `/api/v1/admin/users/${user.id}/avatar`,
        method: 'POST',
        data: expect.any(FormData),
      }),
      undefined,
    )
    expect(customInstance).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        url: `/api/v1/admin/users/${user.id}/avatar`,
        method: 'DELETE',
      }),
      undefined,
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('updates status and resets password with only the new password', async () => {
    customInstanceMock.mockResolvedValue(dataResponse)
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

    expect(customInstance).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        url: `/api/v1/admin/users/${user.id}/status`,
        method: 'PATCH',
        data: { status: 'banned' },
      }),
      undefined,
    )
    expect(customInstance).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        url: `/api/v1/admin/users/${user.id}/password`,
        method: 'POST',
        data: { newPassword: 'Abcdefg!' },
      }),
      undefined,
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('deletes a user and invalidates detail and list queries', async () => {
    customInstanceMock.mockResolvedValue(undefined)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useDeleteAdminUserMutation(), {
      wrapper: Wrapper,
    })

    await act(() => result.current.mutateAsync(user.id))

    expect(customInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `/api/v1/admin/users/${user.id}`,
        method: 'DELETE',
      }),
      undefined,
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail(user.id),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('bulk updates status and bulk deletes users and invalidates affected queries', async () => {
    customInstanceMock
      .mockResolvedValueOnce({ data: { updatedCount: 2 } })
      .mockResolvedValueOnce({ data: { deletedCount: 2 } })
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

    expect(customInstance).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        url: '/api/v1/admin/users/bulk/status',
        method: 'PATCH',
        data: { ids: ['user-2', 'user-3'], status: 'disabled' },
      }),
      undefined,
    )
    expect(customInstance).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        url: '/api/v1/admin/users/bulk/delete',
        method: 'POST',
        data: { ids: ['user-4', 'user-5'] },
      }),
      undefined,
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-2'),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-3'),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-4'),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.detail('user-5'),
      exact: true,
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: adminUsersKeys.lists(),
    })
  })

  it('invalidates detail and list queries when the target is not found', async () => {
    customInstanceMock.mockRejectedValue(axiosError(404, 'USER_NOT_FOUND'))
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
        exact: true,
      })
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: adminUsersKeys.lists(),
      })
    })
  })
})
