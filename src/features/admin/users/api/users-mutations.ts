import { useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '#/integrations/api/api-error'
import {
  createAdminUser,
  resetAdminUserPassword,
  updateAdminUserProfile,
  updateAdminUserStatus,
} from '#/integrations/api/generated/admin/admin'
import { adminUsersKeys } from './users-queries'
import type { QueryClient } from '@tanstack/react-query'
import type {
  CreateAdminUserBody,
  UpdateAdminUserProfileBody,
  UpdateAdminUserStatusBodyStatus,
  User,
} from '#/integrations/api/generated/model'

function invalidateUsersLists(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: adminUsersKeys.lists(),
  })
}

function invalidateAdminUserQueries(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: adminUsersKeys.detail(userId),
    }),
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
