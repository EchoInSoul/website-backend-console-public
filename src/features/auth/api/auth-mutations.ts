import { useQueryClient } from '@tanstack/react-query'
import { useLoginAdmin } from '#/integrations/api/generated/admin/admin'
import {
  useLogoutUser,
  useRegisterUser,
} from '#/integrations/api/generated/user/user'
import { authKeys } from '#/integrations/auth/auth-keys'
import { clearUserPrivateQueries } from '#/integrations/auth/user-private-queries'
import { loginAdmin, logout, register } from './auth-api'
import type { LoginInput, RegisterInput } from './auth-api'

export function useLoginMutation() {
  const queryClient = useQueryClient()
  const mutation = useLoginAdmin({
    mutation: {
      mutationFn: async ({ data }) => ({ data: await loginAdmin(data) }),
      onSuccess: async (response) => {
        await queryClient.cancelQueries({
          queryKey: authKeys.currentUser,
          exact: true,
        })
        await clearUserPrivateQueries(queryClient)
        queryClient.setQueryData(authKeys.currentUser, response.data.user)
        queryClient.setQueryData(authKeys.csrf, true)
      },
    },
  })

  return {
    ...mutation,
    mutate: (input: LoginInput) => mutation.mutate({ data: input }),
    mutateAsync: (input: LoginInput) => mutation.mutateAsync({ data: input }),
  }
}

export function useRegisterMutation() {
  const mutation = useRegisterUser({
    mutation: {
      mutationFn: async ({ data }) => ({
        data: { user: await register(data) },
      }),
    },
  })

  return {
    ...mutation,
    mutate: (input: RegisterInput) => mutation.mutate({ data: input }),
    mutateAsync: (input: RegisterInput) =>
      mutation.mutateAsync({ data: input }),
  }
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()

  return useLogoutUser({
    mutation: {
      mutationFn: () => logout(),
      onSuccess: async () => {
        await queryClient.cancelQueries({
          queryKey: authKeys.currentUser,
          exact: true,
        })
        await clearUserPrivateQueries(queryClient)
        queryClient.removeQueries({
          queryKey: authKeys.currentUser,
          exact: true,
        })
        queryClient.removeQueries({ queryKey: authKeys.csrf, exact: true })
      },
    },
  })
}
