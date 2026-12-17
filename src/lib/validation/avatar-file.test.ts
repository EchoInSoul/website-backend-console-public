import { describe, expect, it } from 'vitest'
import {
  AVATAR_MAX_BYTES,
  isAvatarFileWithinLimit,
  isSupportedAvatarFile,
} from './avatar-file'

function pngFile(size: number) {
  return new File([new Uint8Array(size)], 'avatar.png', { type: 'image/png' })
}

describe('avatar file validation', () => {
  it('uses the shared 2 MiB avatar limit', () => {
    expect(AVATAR_MAX_BYTES).toBe(2 * 1024 * 1024)
    expect(isAvatarFileWithinLimit(pngFile(AVATAR_MAX_BYTES))).toBe(true)
    expect(isAvatarFileWithinLimit(pngFile(AVATAR_MAX_BYTES + 1))).toBe(false)
  })

  it('accepts supported image MIME types and extensions', () => {
    expect(
      isSupportedAvatarFile(new File(['x'], 'a.jpg', { type: 'image/jpeg' })),
    ).toBe(true)
    expect(
      isSupportedAvatarFile(new File(['x'], 'a.webp', { type: 'image/webp' })),
    ).toBe(true)
    expect(isSupportedAvatarFile(new File(['x'], 'a.png', { type: '' }))).toBe(
      true,
    )
    expect(
      isSupportedAvatarFile(
        new File(['x'], 'a.svg', { type: 'image/svg+xml' }),
      ),
    ).toBe(false)
  })
})
