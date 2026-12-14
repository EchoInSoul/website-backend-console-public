import { useMutation, useQueryClient } from '@tanstack/react-query'
import { authKeys } from '#/integrations/auth/auth-keys'
import { clearUserPrivateQueries } from '#/integrations/auth/user-private-queries'
import { loginAdmin, logout, register } from './auth-api'

export function useLoginMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: loginAdmin,
    onSuccess: (result) => {
      queryClient.setQueryData(authKeys.currentUser, result.user)
      queryClient.setQueryData(authKeys.csrf, true)
    },
  })
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: register,
  })
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: authKeys.all })
      clearUserPrivateQueries(queryClient)
    },
  })
}
