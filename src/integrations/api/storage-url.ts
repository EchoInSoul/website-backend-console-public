import { axiosInstance } from './axios-instance'

/**
 * Resolves a root-relative backend storage path (`/storage/...`) against the
 * configured API origin. The backend returns storage URLs without an origin,
 * while the Console normally runs on a different port or origin.
 */
export function resolveStorageUrl(
  url: string,
  baseUrl: string = axiosInstance.defaults.baseURL ?? '',
  currentOrigin?: string,
): string {
  const trimmed = url.trim()

  if (!trimmed || !trimmed.startsWith('/storage/')) {
    return trimmed
  }

  const resolvedOrigin =
    currentOrigin ??
    (typeof window !== 'undefined' ? window.location.origin : null)

  if (!resolvedOrigin) {
    return trimmed
  }

  try {
    const apiOrigin = new URL(baseUrl || '/', resolvedOrigin).origin

    return new URL(trimmed, apiOrigin).toString()
  } catch {
    return trimmed
  }
}
