export const AVATAR_MAX_BYTES = 2 * 1024 * 1024

const AVATAR_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/apng',
  'image/x-png',
  'image/gif',
  'image/webp',
])

const AVATAR_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp'])

export function isSupportedAvatarFile(file: File) {
  const mimeType = file.type.toLowerCase()

  if (mimeType) {
    return AVATAR_MIME_TYPES.has(mimeType)
  }

  const extension = file.name.split('.').pop()?.toLowerCase()

  return extension ? AVATAR_EXTENSIONS.has(extension) : false
}

export function isAvatarFileWithinLimit(file: File) {
  return file.size <= AVATAR_MAX_BYTES
}
