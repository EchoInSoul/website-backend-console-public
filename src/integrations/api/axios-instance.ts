import axios from 'axios'

export function resolveBaseUrl(value: string | undefined): string {
  const normalized = value?.trim()

  if (!normalized) {
    return ''
  }

  if (!normalized.startsWith('/')) {
    try {
      new URL(normalized)
    } catch {
      throw new Error(
        'VITE_API_BASE_URL must be an absolute URL or a root-relative path.',
      )
    }
  }

  return normalized.replace(/\/+$/, '')
}

export const axiosInstance = axios.create({
  baseURL: resolveBaseUrl(import.meta.env.VITE_API_BASE_URL),
  timeout: 30_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})
