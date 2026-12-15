import { useMutation, useQueryClient } from '@tanstack/react-query'
import { currentUserQueryOptions } from '#/features/auth'
import {
  deleteCurrentUserAvatar,
  updateCurrentUserProfile,
  uploadCurrentUserAvatar,
} from './profile-api'
import type { User } from '#/integrations/api/generated/model'

function useSetCurrentUser() {
  const queryClient = useQueryClient()

  return (user: User) => {
    queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
  }
}

export function useUpdateNicknameMutation() {
  const setCurrentUser = useSetCurrentUser()

  return useMutation({
    mutationFn: (nickname: string) => updateCurrentUserProfile({ nickname }),
    onSuccess: setCurrentUser,
  })
}

export function useChangeAvatarMutation() {
  const setCurrentUser = useSetCurrentUser()

  return useMutation({
    mutationFn: (file: File) => uploadCurrentUserAvatar(file),
    onSuccess: setCurrentUser,
  })
}

export function useRemoveAvatarMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => deleteCurrentUserAvatar(),
    onSuccess: () => {
      queryClient.setQueryData<User | null>(
        currentUserQueryOptions.queryKey,
        (current) => (current ? { ...current, avatar: null } : current),
      )
    },
  })
}
