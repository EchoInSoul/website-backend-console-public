import axios from 'axios'
import {
  classifyAuthInvalidationSource,
  notifyAuthInvalidated,
  notifyCsrfTokenCleared,
  notifyRoleForbidden,
} from '../auth/auth-events'
import {
  CsrfSessionChangedError,
  clearCsrfToken,
  getCsrfToken,
  getSessionGeneration,
  setCsrfToken,
} from '../auth/csrf-token'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'

const CSRF_HEADER = 'X-CSRF-Token'
const CSRF_ENDPOINT = '/api/v1/user/auth/csrf'
const ADMIN_LOGIN_PATH = '/api/v1/admin/auth/login'
const CSRF_EXEMPT_PATHS = new Set([
  '/api/v1/user/auth/login',
  '/api/v1/user/auth/register',
  ADMIN_LOGIN_PATH,
])
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const API_PATH_PREFIX = '/api'

type CsrfRetryConfig = InternalAxiosRequestConfig & {
  _csrfRetry?: boolean
  _csrfGeneration?: number
}

export function resolveBaseUrl(value: string | undefined): string {
  const normalized = value?.trim()

  if (!normalized) {
    return ''
  }

  if (normalized.startsWith('//')) {
    throw new Error(
      'VITE_API_BASE_URL must be an absolute URL or a root-relative path.',
    )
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

function getErrorCode(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) {
    return undefined
  }

  const data = error.response?.data

  if (!isRecord(data)) {
    return undefined
  }

  const envelope = isRecord(data.error) ? data.error : data

  return typeof envelope.code === 'string' ? envelope.code : undefined
}

function isCsrfError(error: AxiosError): boolean {
  return (
    error.response?.status === 403 &&
    getErrorCode(error) === 'CSRF_TOKEN_INVALID'
  )
}

function isAuthRequiredError(error: AxiosError): boolean {
  return (
    error.response?.status === 401 && getErrorCode(error) === 'AUTH_REQUIRED'
  )
}

function isRoleForbiddenError(error: AxiosError): boolean {
  return (
    error.response?.status === 403 && getErrorCode(error) === 'ROLE_FORBIDDEN'
  )
}

function isAbsoluteRequestUrl(url: string): boolean {
  const normalized = url.trim()

  return (
    normalized.startsWith('//') ||
    normalized.startsWith('\\\\') ||
    /^[a-z][a-z\d+.-]*:/i.test(normalized)
  )
}

function normalizePath(pathname: string): string {
  const withoutTrailingSlash = pathname.replace(/\/+$/, '')

  return withoutTrailingSlash || '/'
}

function getBasePath(baseURL: string): string {
  if (!baseURL) {
    return ''
  }

  try {
    const parsed = isAbsoluteRequestUrl(baseURL)
      ? new URL(baseURL)
      : new URL(baseURL, 'http://localhost')

    return normalizePath(parsed.pathname)
  } catch {
    return ''
  }
}

function getApiPathPrefix(baseURL: string): string {
  const basePath = getBasePath(baseURL)

  return basePath && basePath !== '/' ? basePath : API_PATH_PREFIX
}

function resolveRequestPath(url: string, baseURL: string): string {
  const combined = baseURL
    ? `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`
    : url

  try {
    return normalizePath(new URL(combined, 'http://localhost').pathname)
  } catch {
    return ''
  }
}

function matchesPathPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function isAdminLoginRequest(config: InternalAxiosRequestConfig): boolean {
  const url = config.url

  if (!url) {
    return false
  }

  const configuredBaseUrl = axiosInstance.defaults.baseURL ?? ''
  const pathname = resolveRequestPath(url, configuredBaseUrl)

  if (pathname === ADMIN_LOGIN_PATH) {
    return true
  }

  const basePath = getBasePath(configuredBaseUrl)

  return (
    basePath !== '' &&
    basePath !== '/' &&
    pathname === `${basePath}${ADMIN_LOGIN_PATH}`
  )
}

function isTrustedCsrfTarget(config: InternalAxiosRequestConfig): boolean {
  const url = config.url

  if (!url || isAbsoluteRequestUrl(url)) {
    return false
  }

  const configuredBaseUrl = axiosInstance.defaults.baseURL ?? ''

  // A request-level baseURL can redirect an otherwise relative URL to another
  // origin, so only the instance's configured base URL is trusted.
  if (config.baseURL && config.baseURL !== configuredBaseUrl) {
    return false
  }

  const prefix = getApiPathPrefix(configuredBaseUrl)
  const pathname = resolveRequestPath(url, configuredBaseUrl)

  return matchesPathPrefix(pathname, prefix)
}

function isTrustedStorageTarget(config: InternalAxiosRequestConfig): boolean {
  const url = config.url

  if (!url || isAbsoluteRequestUrl(url) || !url.startsWith('/')) {
    return false
  }

  const configuredBaseUrl = axiosInstance.defaults.baseURL ?? ''

  // A request-level baseURL can redirect an otherwise relative URL to another
  // origin, so only the instance's configured base URL is trusted.
  if (config.baseURL && config.baseURL !== configuredBaseUrl) {
    return false
  }

  try {
    // Storage is root-mounted outside /api/v1; resolve it against the
    // configured backend origin rather than the API path prefix.
    const origin = new URL(configuredBaseUrl || '/', 'http://localhost').origin
    const pathname = normalizePath(new URL(url, origin).pathname)

    return matchesPathPrefix(pathname, '/storage')
  } catch {
    return false
  }
}

function isStreamLike(data: unknown): boolean {
  if (!isRecord(data)) {
    return false
  }

  if (
    (typeof Blob !== 'undefined' && data instanceof Blob) ||
    (typeof FormData !== 'undefined' && data instanceof FormData) ||
    (typeof URLSearchParams !== 'undefined' && data instanceof URLSearchParams)
  ) {
    return false
  }

  return typeof data.getReader === 'function' || typeof data.pipe === 'function'
}

function canReplayRequestBody(data: unknown): boolean {
  return !isStreamLike(data)
}

let csrfRefreshPromise: Promise<string> | null = null
let csrfRefreshGeneration = -1

function refreshCsrfToken(): Promise<string> {
  const generation = getSessionGeneration()

  if (csrfRefreshPromise && csrfRefreshGeneration === generation) {
    return csrfRefreshPromise
  }

  const refreshRequest = axiosInstance
    .get<{ data: { csrfToken: string } }>(CSRF_ENDPOINT)
    .then((response) => {
      if (getSessionGeneration() !== generation) {
        throw new CsrfSessionChangedError()
      }

      const token = response.data.data.csrfToken
      setCsrfToken(token)

      return token
    })
    .catch((error: unknown) => {
      if (
        getSessionGeneration() === generation &&
        getErrorCode(error) !== 'INVALID_CREDENTIALS'
      ) {
        clearCsrfToken()
        notifyCsrfTokenCleared()
      }

      throw error
    })

  const trackedRequest = refreshRequest.finally(() => {
    if (csrfRefreshPromise === trackedRequest) {
      csrfRefreshPromise = null
      csrfRefreshGeneration = -1
    }
  })

  csrfRefreshPromise = trackedRequest
  csrfRefreshGeneration = generation

  return trackedRequest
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
  const retryConfig = config as CsrfRetryConfig

  if (
    retryConfig._csrfGeneration !== undefined &&
    retryConfig._csrfGeneration !== getSessionGeneration()
  ) {
    return Promise.reject(new CsrfSessionChangedError())
  }

  const method = config.method?.toUpperCase() ?? 'GET'
  const storageSafeMethod =
    (method === 'GET' || method === 'HEAD') && isTrustedStorageTarget(config)

  if (
    storageSafeMethod ||
    (!SAFE_METHODS.has(method) &&
      !isCsrfExempt(config.url) &&
      isTrustedCsrfTarget(config))
  ) {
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

  const config = error.config as CsrfRetryConfig | undefined
  const method = config?.method?.toUpperCase()
  const trustedStorage = config ? isTrustedStorageTarget(config) : false
  const storageSafeMethod =
    (method === 'GET' || method === 'HEAD') && trustedStorage

  if (
    config &&
    (isTrustedCsrfTarget(config) || trustedStorage) &&
    isAuthRequiredError(error)
  ) {
    clearCsrfToken()
    notifyAuthInvalidated(
      classifyAuthInvalidationSource(config.url, config.method),
    )
  }

  if (
    config &&
    (isTrustedCsrfTarget(config) || trustedStorage) &&
    isRoleForbiddenError(error) &&
    !isAdminLoginRequest(config)
  ) {
    notifyRoleForbidden()
  }

  if (
    !config ||
    !method ||
    (SAFE_METHODS.has(method) && !storageSafeMethod) ||
    isCsrfExempt(config.url) ||
    config._csrfRetry ||
    (!isTrustedCsrfTarget(config) && !storageSafeMethod) ||
    !canReplayRequestBody(config.data) ||
    !isCsrfError(error)
  ) {
    return Promise.reject(error)
  }

  config._csrfRetry = true

  const generation = getSessionGeneration()

  try {
    await refreshCsrfToken()
  } catch (refreshError) {
    return Promise.reject(refreshError)
  }

  if (getSessionGeneration() !== generation) {
    return Promise.reject(new CsrfSessionChangedError())
  }

  config._csrfGeneration = generation

  return axiosInstance.request(config)
})
