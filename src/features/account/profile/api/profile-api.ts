import { uploadMedia } from '#/integrations/api/generated/media/media'
import { updateCurrentUser } from '#/integrations/api/generated/user/user'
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

export async function uploadAvatarMedia(file: File): Promise<string> {
  const response = await uploadMedia({ file, access: 'public' })

  return response.data.id
}
