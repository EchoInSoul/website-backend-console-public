import { useQueryClient } from '@tanstack/react-query'
import {
  useBulkDeleteAdminUsers,
  useBulkUpdateAdminUserStatus,
  useCreateAdminUser,
  useDeleteAdminUser,
  useDeleteAdminUserAvatar,
  useResetAdminUserPassword,
  useUpdateAdminUserProfile,
  useUpdateAdminUserStatus,
  useUploadAdminUserAvatar,
} from '#/integrations/api/generated/admin/admin'
import { normalizeApiError } from '#/integrations/api/api-error'
import { adminUsersKeys } from './users-queries'
import type { QueryClient } from '@tanstack/react-query'
import type {
  BulkDeletedUsersResponse,
  BulkUpdatedUsersResponse,
  CreateAdminUserBody,
  UpdateAdminUserProfileBody,
  UpdateAdminUserStatusBodyStatus,
  User,
} from '#/integrations/api'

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
        exact: true,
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
  const mutation = useCreateAdminUser({
    mutation: {
      onSuccess: async () => invalidateUsersLists(queryClient),
    },
  })

  return {
    ...mutation,
    mutateAsync: async (body: CreateAdminUserBody): Promise<User> =>
      (await mutation.mutateAsync({ data: body })).data,
  }
}

export function useUploadAdminUserAvatarMutation() {
  const queryClient = useQueryClient()
  const mutation = useUploadAdminUserAvatar({
    mutation: {
      onSuccess: async (_response, variables) =>
        invalidateAdminUserQueries(queryClient, variables.id),
      onError: async (error, variables) =>
        invalidateWhenUserNotFound(queryClient, error, variables.id),
    },
  })

  return {
    ...mutation,
    mutateAsync: async (input: { userId: string; file: File }): Promise<User> =>
      (
        await mutation.mutateAsync({
          id: input.userId,
          data: { file: input.file },
        })
      ).data,
  }
}

export function useDeleteAdminUserAvatarMutation() {
  const queryClient = useQueryClient()
  const mutation = useDeleteAdminUserAvatar({
    mutation: {
      onSuccess: async (_data, variables) =>
        invalidateAdminUserQueries(queryClient, variables.id),
      onError: async (error, variables) =>
        invalidateWhenUserNotFound(queryClient, error, variables.id),
    },
  })

  return {
    ...mutation,
    mutateAsync: (userId: string) => mutation.mutateAsync({ id: userId }),
  }
}

export function useUpdateAdminUserProfileMutation() {
  const queryClient = useQueryClient()
  const mutation = useUpdateAdminUserProfile({
    mutation: {
      onSuccess: async (_response, variables) =>
        invalidateAdminUserQueries(queryClient, variables.id),
      onError: async (error, variables) =>
        invalidateWhenUserNotFound(queryClient, error, variables.id),
    },
  })

  return {
    ...mutation,
    mutateAsync: async (input: {
      userId: string
      body: UpdateAdminUserProfileBody
    }): Promise<User> =>
      (await mutation.mutateAsync({ id: input.userId, data: input.body })).data,
  }
}

export function useDeleteAdminUserMutation() {
  const queryClient = useQueryClient()
  const mutation = useDeleteAdminUser({
    mutation: {
      onSuccess: async (_data, variables) =>
        invalidateAdminUserQueries(queryClient, variables.id),
      onError: async (error, variables) =>
        invalidateWhenUserNotFound(queryClient, error, variables.id),
    },
  })

  return {
    ...mutation,
    mutateAsync: (userId: string) => mutation.mutateAsync({ id: userId }),
  }
}

export function useUpdateAdminUserStatusMutation() {
  const queryClient = useQueryClient()
  const mutation = useUpdateAdminUserStatus({
    mutation: {
      onSuccess: async (_response, variables) =>
        invalidateAdminUserQueries(queryClient, variables.id),
      onError: async (error, variables) =>
        invalidateWhenUserNotFound(queryClient, error, variables.id),
    },
  })

  return {
    ...mutation,
    mutateAsync: async (input: {
      userId: string
      status: UpdateAdminUserStatusBodyStatus
    }): Promise<User> =>
      (
        await mutation.mutateAsync({
          id: input.userId,
          data: { status: input.status },
        })
      ).data,
  }
}

export function useBulkUpdateAdminUserStatusMutation() {
  const queryClient = useQueryClient()
  const mutation = useBulkUpdateAdminUserStatus({
    mutation: {
      onSuccess: async (_response, variables) =>
        invalidateAdminUserQueries(queryClient, variables.data.ids),
      onError: async (error, variables) => {
        if (normalizeApiError(error).code === 'USER_NOT_FOUND') {
          await invalidateAdminUserQueries(queryClient, variables.data.ids)
        }
      },
    },
  })

  return {
    ...mutation,
    mutateAsync: (input: {
      ids: readonly string[]
      status: UpdateAdminUserStatusBodyStatus
    }): Promise<BulkUpdatedUsersResponse> =>
      mutation.mutateAsync({
        data: { ids: [...input.ids], status: input.status },
      }),
  }
}

export function useBulkDeleteAdminUsersMutation() {
  const queryClient = useQueryClient()
  const mutation = useBulkDeleteAdminUsers({
    mutation: {
      onSuccess: async (_response, variables) =>
        invalidateAdminUserQueries(queryClient, variables.data.ids),
      onError: async (error, variables) => {
        if (normalizeApiError(error).code === 'USER_NOT_FOUND') {
          await invalidateAdminUserQueries(queryClient, variables.data.ids)
        }
      },
    },
  })

  return {
    ...mutation,
    mutateAsync: (ids: readonly string[]): Promise<BulkDeletedUsersResponse> =>
      mutation.mutateAsync({ data: { ids: [...ids] } }),
  }
}

export function useResetAdminUserPasswordMutation() {
  const queryClient = useQueryClient()
  const mutation = useResetAdminUserPassword({
    mutation: {
      onSuccess: async (_response, variables) =>
        invalidateAdminUserQueries(queryClient, variables.id),
      onError: async (error, variables) =>
        invalidateWhenUserNotFound(queryClient, error, variables.id),
    },
  })

  return {
    ...mutation,
    mutateAsync: (input: { userId: string; newPassword: string }) =>
      mutation.mutateAsync({
        id: input.userId,
        data: { newPassword: input.newPassword },
      }),
  }
}
