import { useQueryClient } from '@tanstack/react-query'
import {
  useDeleteCurrentUserAvatar,
  useUpdateCurrentUser,
  useUploadCurrentUserAvatar,
} from '#/integrations/api/generated/user/user'
import { currentUserQueryOptions } from '#/features/auth'
import type { User } from '#/integrations/api'

function useSetCurrentUser() {
  const queryClient = useQueryClient()

  return (user: User) => {
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
  }
}

export function useUpdateNicknameMutation() {
  const setCurrentUser = useSetCurrentUser()
  const mutation = useUpdateCurrentUser({
    mutation: {
      onSuccess: (response) => setCurrentUser(response.data.user),
    },
  })

  return {
    ...mutation,
    mutateAsync: (nickname: string) =>
      mutation.mutateAsync({ data: { nickname } }),
  }
}

export function useChangeAvatarMutation() {
  const setCurrentUser = useSetCurrentUser()
  const mutation = useUploadCurrentUserAvatar({
    mutation: {
      onSuccess: (response) => setCurrentUser(response.data.user),
    },
  })

  return {
    ...mutation,
    mutateAsync: (file: File) => mutation.mutateAsync({ data: { file } }),
  }
}

export function useRemoveAvatarMutation() {
  const queryClient = useQueryClient()
  const mutation = useDeleteCurrentUserAvatar({
    mutation: {
      onSuccess: () => {
        queryClient.setQueryData<User | null>(
          currentUserQueryOptions.queryKey,
          (current) => (current ? { ...current, avatar: null } : current),
        )
      },
    },
  })

  return {
    ...mutation,
    mutateAsync: () => mutation.mutateAsync(),
  }
}
