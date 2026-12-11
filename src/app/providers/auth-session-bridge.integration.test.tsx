import { act, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axiosInstance } from '#/integrations/api/axios-instance'
import { authKeys } from '#/integrations/auth/auth-keys'
import { notifyCsrfTokenCleared } from '#/integrations/auth/auth-events'
import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
} from '#/integrations/auth/csrf-token'
import { AuthSessionBridge } from './auth-session-bridge'
import type { AxiosAdapter, AxiosResponse } from 'axios'

const originalAdapter = axiosInstance.defaults.adapter
const originalBaseUrl = axiosInstance.defaults.baseURL

function authRequiredError(config: Parameters<AxiosAdapter>[0]) {
  return new AxiosError(
    'Authentication required',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    {
      config,
      data: {
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Authentication required',
        },
      },
      headers: {},
      status: 401,
      statusText: 'Unauthorized',
    } satisfies AxiosResponse,
  )
}

describe('AuthSessionBridge with the real Axios interceptor', () => {
  beforeEach(() => {
    clearCsrfToken()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  afterEach(() => {
    clearCsrfToken()
    axiosInstance.defaults.adapter = originalAdapter
    axiosInstance.defaults.baseURL = originalBaseUrl
  })

  it('clears current user and CSRF state on AUTH_REQUIRED', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const cachedUser = { id: 'user-1' }
    queryClient.setQueryData(authKeys.currentUser, cachedUser)
    queryClient.setQueryData(authKeys.csrf, true)
    setCsrfToken('existing-token')

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    axiosInstance.defaults.adapter = async (config) => {
      throw authRequiredError(config)
    }

    await expect(axiosInstance.get('/api/v1/user/me')).rejects.toBeInstanceOf(
      AxiosError,
    )

    await waitFor(() =>
      expect(queryClient.getQueryData(authKeys.currentUser)).toBeNull(),
    )
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
    expect(getCsrfToken()).toBeNull()
  })

  it('removes the CSRF sync marker when the token is cleared', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const cachedUser = { id: 'user-1' }
    queryClient.setQueryData(authKeys.currentUser, cachedUser)
    queryClient.setQueryData(authKeys.csrf, true)

    render(
      <QueryClientProvider client={queryClient}>
        <AuthSessionBridge />
      </QueryClientProvider>,
    )

    act(() => notifyCsrfTokenCleared())

    expect(queryClient.getQueryData(authKeys.currentUser)).toEqual(cachedUser)
    expect(queryClient.getQueryData(authKeys.csrf)).toBeUndefined()
  })
})
