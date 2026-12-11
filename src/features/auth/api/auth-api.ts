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

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await getApiV1UserMe()

    return response.data.user
  } catch (error) {
    const apiError = normalizeApiError(error)

    if (apiError.status === 401) {
      return null
    }

    throw error
  }
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const response = await postApiV1UserAuthLogin(input)

  beginSession()
  setCsrfToken(response.data.csrfToken)

  return response.data
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const response = await postApiV1UserAuthRegister(input)

  return response.data.user
}

export async function logout(): Promise<void> {
  const generation = getSessionGeneration()

  try {
    await postApiV1UserAuthLogout()
  } catch (error) {
    const apiError = normalizeApiError(error)

    if (apiError.status === 401 && apiError.code === 'AUTH_REQUIRED') {
      if (getSessionGeneration() === generation) {
        clearCsrfToken()
      }

      return
    }

    throw error
  }

  if (getSessionGeneration() === generation) {
    clearCsrfToken()
  }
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
