import {
  deleteCurrentUserAvatar as deleteCurrentUserAvatarRequest,
  updateCurrentUser,
  uploadCurrentUserAvatar as uploadCurrentUserAvatarRequest,
} from '#/integrations/api/generated/user/user'
import type {
  UpdateCurrentUserBody,
  User,
} from '#/integrations/api/generated/model'

export async function updateCurrentUserProfile(
  input: UpdateCurrentUserBody,
): Promise<User> {
  const response = await updateCurrentUser(input)

  return response.data.user
}

export async function uploadCurrentUserAvatar(file: File): Promise<User> {
  const response = await uploadCurrentUserAvatarRequest({ file })

  return response.data.user
}

export async function deleteCurrentUserAvatar(): Promise<void> {
  await deleteCurrentUserAvatarRequest()
}
