import { useMutation, useQueryClient } from '@tanstack/react-query'
import { clearCsrfToken } from '#/integrations/auth/csrf-token'
import { login, logout, register } from './auth-api'
import { authKeys } from './auth-queries'

export function useLoginMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      queryClient.setQueryData(authKeys.currentUser, result.user)
      queryClient.setQueryData(authKeys.csrf, result.csrfToken)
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
      clearCsrfToken()
      queryClient.removeQueries({ queryKey: authKeys.all })
    },
  })
}
