import { normalizeApiError } from '#/integrations/api/api-error'
import { loginAdmin as loginAdminRequest } from '#/integrations/api/generated/admin/admin'
import {
  getCsrfToken,
  getCurrentUser,
  logoutUser,
  registerUser,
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
import { ZodSchemas } from '#/integrations/api'
import type {
  LoginAdminBody,
  LoginResponseData,
  RegisterUserBody,
  User,
} from '#/integrations/api'

export type AuthUser = User
export type LoginResult = LoginResponseData
export type RegisterResult = User
export type LoginInput = LoginAdminBody
export type RegisterInput = RegisterUserBody

export class InvalidAuthUserResponseError extends Error {
  constructor() {
    super('Current user response has an invalid shape.')
    this.name = 'InvalidAuthUserResponseError'
  }
}

function parseAuthUserResponse(body: unknown): AuthUser {
  const parsed = ZodSchemas.UserResponse.safeParse(body)

  if (!parsed.success) {
    throw new InvalidAuthUserResponseError()
  }

  return parsed.data.data.user
}

export async function fetchCurrentUser(
  signal?: AbortSignal,
): Promise<AuthUser | null> {
  try {
    const response = await getCurrentUser(undefined, signal)
    const user = parseAuthUserResponse(response)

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

export function completeLogin(result: LoginResult): void {
  beginSession()
  setCsrfToken(result.csrfToken)
  clearSessionExpiredNotice()
  markSessionEstablished()
}

export async function loginAdmin(input: LoginInput): Promise<LoginResult> {
  const response = await loginAdminRequest(input)

  completeLogin(response.data)

  return response.data
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const response = await registerUser(input)

  return response.data.user
}

let logoutPromise: Promise<void> | null = null

async function performLogout(): Promise<void> {
  const generation = getSessionGeneration()

  beginLogout()

  try {
    await logoutUser()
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

export async function syncCsrfToken(signal?: AbortSignal): Promise<string> {
  const generation = getSessionGeneration()
  const response = await getCsrfToken(undefined, signal)

  if (getSessionGeneration() !== generation) {
    throw new CsrfSessionChangedError()
  }

  const token = response.data.csrfToken

  setCsrfToken(token)

  return token
}
