import axios from 'axios'

function resolveBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL?.trim()

  if (!value) {
    return ''
  }

  if (!value.startsWith('/')) {
    try {
      new URL(value)
    } catch {
      throw new Error(
        'VITE_API_BASE_URL must be an absolute URL or a root-relative path.',
      )
    }
  }

  return value.replace(/\/+$/, '')
}

export const axiosInstance = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: 30_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})
