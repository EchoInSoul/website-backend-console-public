import { useMutation, useQueryClient } from '@tanstack/react-query'
import { currentUserQueryOptions } from '#/features/auth'
import { updateCurrentUserProfile, uploadAvatarMedia } from './profile-api'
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
    mutationFn: async (file: File) => {
      const mediaId = await uploadAvatarMedia(file)

      return updateCurrentUserProfile({ avatarMediaId: mediaId })
    },
    onSuccess: setCurrentUser,
  })
}

export function useRemoveAvatarMutation() {
  const setCurrentUser = useSetCurrentUser()

  return useMutation({
    mutationFn: () => updateCurrentUserProfile({ avatarMediaId: null }),
    onSuccess: setCurrentUser,
  })
}
