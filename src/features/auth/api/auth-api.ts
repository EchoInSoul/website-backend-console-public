import { normalizeApiError } from '#/integrations/api/api-error'
import {
  getApiV1UserAuthCsrf,
  getApiV1UserMe,
  postApiV1UserAuthLogin,
  postApiV1UserAuthLogout,
  postApiV1UserAuthRegister,
} from '#/integrations/api/generated/user/user'
import {
  CsrfSessionChangedError,
  beginSession,
  clearCsrfToken,
  getSessionGeneration,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import {
  beginLogout,
  cancelLogout,
  clearSessionExpiredNotice,
  finishLogout,
  markSessionEstablished,
} from '#/integrations/auth/session-notice'
import type {
  GetApiV1UserMe200DataUser,
  PostApiV1UserAuthLogin200Data,
  PostApiV1UserAuthLoginBody,
  PostApiV1UserAuthRegister201DataUser,
  PostApiV1UserAuthRegisterBody,
} from '#/integrations/api/generated/model'

export type AuthUser = GetApiV1UserMe200DataUser
export type LoginResult = PostApiV1UserAuthLogin200Data
export type RegisterResult = PostApiV1UserAuthRegister201DataUser
export type LoginInput = PostApiV1UserAuthLoginBody
export type RegisterInput = PostApiV1UserAuthRegisterBody

export class InvalidAuthUserResponseError extends Error {
  constructor() {
    super('Current user response has an invalid shape.')
    this.name = 'InvalidAuthUserResponseError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!isRecord(value)) {
    return false
  }

  if (
    typeof value.id !== 'string' ||
    typeof value.username !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.nickname !== 'string' ||
    (value.role !== 'admin' && value.role !== 'user') ||
    !['active', 'banned', 'disabled', 'deleted'].includes(
      typeof value.status === 'string' ? value.status : '',
    ) ||
    typeof value.createdAt !== 'number' ||
    !Number.isFinite(value.createdAt) ||
    typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt)
  ) {
    return false
  }

  if (value.avatar !== null) {
    if (
      !isRecord(value.avatar) ||
      typeof value.avatar.mediaId !== 'string' ||
      typeof value.avatar.url !== 'string'
    ) {
      return false
    }
  }

  return true
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await getApiV1UserMe()
    const body: unknown = response
    const user =
      isRecord(body) && isRecord(body.data) ? body.data.user : undefined

    if (!isAuthUser(user)) {
      throw new InvalidAuthUserResponseError()
    }

    markSessionEstablished()

    return user
  } catch (error) {
    const apiError = normalizeApiError(error)

    if (apiError.status === 401 && apiError.code === 'AUTH_REQUIRED') {
      return null
    }

    throw error
  }
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const response = await postApiV1UserAuthLogin(input)

  beginSession()
  setCsrfToken(response.data.csrfToken)
  clearSessionExpiredNotice()
  markSessionEstablished()

  return response.data
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const response = await postApiV1UserAuthRegister(input)

  return response.data.user
}

let logoutPromise: Promise<void> | null = null

async function performLogout(): Promise<void> {
  const generation = getSessionGeneration()

  beginLogout()

  try {
    await postApiV1UserAuthLogout()
  } catch (error) {
    const apiError = normalizeApiError(error)

    if (apiError.status === 401 && apiError.code === 'AUTH_REQUIRED') {
      finishLogout()

      if (getSessionGeneration() === generation) {
        clearCsrfToken()
      }

      return
    }

    cancelLogout()

    throw error
  }

  finishLogout()

  if (getSessionGeneration() === generation) {
    clearCsrfToken()
  }
}

export function logout(): Promise<void> {
  if (logoutPromise) {
    return logoutPromise
  }

  logoutPromise = performLogout().finally(() => {
    logoutPromise = null
  })

  return logoutPromise
}

export async function syncCsrfToken(): Promise<string> {
  const generation = getSessionGeneration()
  const response = await getApiV1UserAuthCsrf()

  if (getSessionGeneration() !== generation) {
    throw new CsrfSessionChangedError()
  }

  const token = response.data.csrfToken

  setCsrfToken(token)

  return token
}
