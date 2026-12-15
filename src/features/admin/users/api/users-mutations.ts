import { useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '#/integrations/api/api-error'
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
import type { QueryClient } from '@tanstack/react-query'
import type {
  BulkDeletedUsersResponse,
  BulkUpdatedUsersResponse,
  CreateAdminUserBody,
  UpdateAdminUserProfileBody,
  UpdateAdminUserStatusBodyStatus,
  User,
  UserRole,
} from '#/integrations/api/generated/model'

function invalidateUsersLists(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: adminUsersKeys.lists(),
  })
}

function invalidateAdminUserQueries(
  queryClient: QueryClient,
  userId: string | readonly string[],
) {
  const userIds = typeof userId === 'string' ? [userId] : userId

  return Promise.all([
    ...userIds.map((id) =>
      queryClient.invalidateQueries({
        queryKey: adminUsersKeys.detail(id),
      }),
    ),
    invalidateUsersLists(queryClient),
  ])
}

function invalidateWhenUserNotFound(
  queryClient: QueryClient,
  error: unknown,
  userId: string,
) {
  if (normalizeApiError(error).code === 'USER_NOT_FOUND') {
    return invalidateAdminUserQueries(queryClient, userId)
  }

  return Promise.resolve()
}

export function useCreateAdminUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: CreateAdminUserBody): Promise<User> => {
      const response = await createAdminUser(body)

      return response.data
    },
    onSuccess: async () => {
      await invalidateUsersLists(queryClient)
    },
  })
}

export function useUploadAdminUserAvatarMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      userId,
      file,
    }: {
      userId: string
      file: File
    }): Promise<User> => {
      const response = await uploadAdminUserAvatar(userId, { file })

      return response.data
    },
    onSuccess: async (_user, variables) => {
      await invalidateAdminUserQueries(queryClient, variables.userId)
    },
    onError: async (error, variables) => {
      await invalidateWhenUserNotFound(queryClient, error, variables.userId)
    },
  })
}

export function useDeleteAdminUserAvatarMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (userId: string): Promise<void> => {
      await deleteAdminUserAvatar(userId)
    },
    onSuccess: async (_data, userId) => {
      await invalidateAdminUserQueries(queryClient, userId)
    },
    onError: async (error, userId) => {
      await invalidateWhenUserNotFound(queryClient, error, userId)
    },
  })
}

export function useUpdateAdminUserProfileMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: string
      body: UpdateAdminUserProfileBody
    }): Promise<User> => {
      const response = await updateAdminUserProfile(userId, body)

      return response.data
    },
    onSuccess: async (_user, variables) => {
      await invalidateAdminUserQueries(queryClient, variables.userId)
    },
    onError: async (error, variables) => {
      await invalidateWhenUserNotFound(queryClient, error, variables.userId)
    },
  })
}

export function useDeleteAdminUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (userId: string): Promise<void> => {
      await deleteAdminUser(userId)
    },
    onSuccess: async (_data, userId) => {
      await invalidateAdminUserQueries(queryClient, userId)
    },
    onError: async (error, userId) => {
      await invalidateWhenUserNotFound(queryClient, error, userId)
    },
  })
}

export function useUpdateAdminUserRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string
      role: UserRole
    }): Promise<User> => {
      const response = await updateAdminUserRole(userId, { role })

      return response.data
    },
    onSuccess: async (_user, variables) => {
      await invalidateAdminUserQueries(queryClient, variables.userId)
    },
    onError: async (error, variables) => {
      await invalidateWhenUserNotFound(queryClient, error, variables.userId)
    },
  })
}

export function useUpdateAdminUserStatusMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      userId,
      status,
    }: {
      userId: string
      status: UpdateAdminUserStatusBodyStatus
    }): Promise<User> => {
      const response = await updateAdminUserStatus(userId, { status })

      return response.data
    },
    onSuccess: async (_user, variables) => {
      await invalidateAdminUserQueries(queryClient, variables.userId)
    },
    onError: async (error, variables) => {
      await invalidateWhenUserNotFound(queryClient, error, variables.userId)
    },
  })
}

export function useBulkUpdateAdminUserStatusMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      ids,
      status,
    }: {
      ids: readonly string[]
      status: UpdateAdminUserStatusBodyStatus
    }): Promise<BulkUpdatedUsersResponse> => {
      return bulkUpdateAdminUserStatus({ ids: [...ids], status })
    },
    onSuccess: async (_response, variables) => {
      await invalidateAdminUserQueries(queryClient, variables.ids)
    },
    onError: async (error, variables) => {
      if (normalizeApiError(error).code === 'USER_NOT_FOUND') {
        await invalidateAdminUserQueries(queryClient, variables.ids)
      }
    },
  })
}

export function useBulkDeleteAdminUsersMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (
      ids: readonly string[],
    ): Promise<BulkDeletedUsersResponse> => {
      return bulkDeleteAdminUsers({ ids: [...ids] })
    },
    onSuccess: async (_response, ids) => {
      await invalidateAdminUserQueries(queryClient, ids)
    },
    onError: async (error, ids) => {
      if (normalizeApiError(error).code === 'USER_NOT_FOUND') {
        await invalidateAdminUserQueries(queryClient, ids)
      }
    },
  })
}

export function useResetAdminUserPasswordMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      userId,
      newPassword,
    }: {
      userId: string
      newPassword: string
    }): Promise<void> => {
      await resetAdminUserPassword(userId, { newPassword })
    },
    onSuccess: async (_response, variables) => {
      await invalidateAdminUserQueries(queryClient, variables.userId)
    },
    onError: async (error, variables) => {
      await invalidateWhenUserNotFound(queryClient, error, variables.userId)
    },
  })
}
