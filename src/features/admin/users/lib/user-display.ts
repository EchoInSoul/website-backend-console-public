import {
  CreateAdminUserBodyRole,
  CreateAdminUserBodyStatus,
  ListAdminUsersStatus,
} from '#/integrations/api/generated/model'
import type { UserRole, UserStatus } from '#/integrations/api/generated/model'

export const USER_ROLE_OPTIONS = Object.values(CreateAdminUserBodyRole)
export const USER_STATUS_OPTIONS = Object.values(CreateAdminUserBodyStatus)
export const USER_LIST_STATUS_OPTIONS = Object.values(ListAdminUsersStatus)

export function getUserDisplayName(user: {
  readonly nickname: string
  readonly username: string
}) {
  const nickname = user.nickname.trim()

  return nickname || user.username
}

export function getRoleLabelKey(role: UserRole) {
  return role === 'admin' ? 'admin.users.roles.admin' : 'admin.users.roles.user'
}

export function getStatusLabelKey(status: UserStatus) {
  switch (status) {
    case 'active':
      return 'admin.users.statuses.active'
    case 'banned':
      return 'admin.users.statuses.banned'
    case 'disabled':
      return 'admin.users.statuses.disabled'
  }
}

export function getStatusActionLabelKey(status: UserStatus) {
  switch (status) {
    case 'active':
      return 'admin.users.actions.setStatusActive'
    case 'banned':
      return 'admin.users.actions.setStatusBanned'
    case 'disabled':
      return 'admin.users.actions.setStatusDisabled'
  }
}
