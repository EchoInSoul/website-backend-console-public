import axios from 'axios'
import { clearCsrfToken, getCsrfToken, setCsrfToken } from '../auth/csrf-token'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'

const CSRF_HEADER = 'X-CSRF-Token'
const CSRF_ENDPOINT = '/api/v1/user/auth/csrf'
const CSRF_EXEMPT_PATHS = new Set([
  '/api/v1/user/auth/login',
  '/api/v1/user/auth/register',
])
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

type CsrfRetryConfig = InternalAxiosRequestConfig & {
  _csrfRetry?: boolean
}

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

function requestPath(url: string | undefined): string {
  return url?.split('?')[0] ?? ''
}

function isCsrfExempt(url: string | undefined): boolean {
  return CSRF_EXEMPT_PATHS.has(requestPath(url))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCsrfError(error: AxiosError): boolean {
  const data = error.response?.data

  return (
    error.response?.status === 403 &&
    isRecord(data) &&
    isRecord(data.error) &&
    data.error.code === 'CSRF_TOKEN_INVALID'
  )
}

export const axiosInstance = axios.create({
  baseURL: resolveBaseUrl(import.meta.env.VITE_API_BASE_URL),
  timeout: 30_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

axiosInstance.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase() ?? 'GET'

  if (!SAFE_METHODS.has(method) && !isCsrfExempt(config.url)) {
    const token = getCsrfToken()

    if (token) {
      config.headers.set(CSRF_HEADER, token)
    }
  }

  return config
})

axiosInstance.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) {
    return Promise.reject(error)
  }

  if (error.response?.status === 401) {
    clearCsrfToken()
  }

  const config = error.config as CsrfRetryConfig | undefined
  const method = config?.method?.toUpperCase()

  if (
    !config ||
    !method ||
    SAFE_METHODS.has(method) ||
    isCsrfExempt(config.url) ||
    config._csrfRetry ||
    !isCsrfError(error)
  ) {
    return Promise.reject(error)
  }

  config._csrfRetry = true

  try {
    const response = await axiosInstance.get<{
      data: { csrfToken: string }
    }>(CSRF_ENDPOINT)

    setCsrfToken(response.data.data.csrfToken)

    return await axiosInstance.request(config)
  } catch {
    clearCsrfToken()
    return Promise.reject(error)
  }
})
