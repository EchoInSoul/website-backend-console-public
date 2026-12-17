import {
  getGetCsrfTokenQueryOptions,
  getGetCurrentUserQueryOptions,
} from '#/integrations/api/generated/user/user'

const currentUserQueryKey = getGetCurrentUserQueryOptions().queryKey
const csrfQueryKey = getGetCsrfTokenQueryOptions().queryKey

export const authKeys = {
  currentUser: [...currentUserQueryKey, 'auth-user'] as const,
  csrf: [...csrfQueryKey, 'csrf-sync'] as const,
}
