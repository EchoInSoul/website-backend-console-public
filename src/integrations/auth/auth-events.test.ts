import { describe, expect, it, vi } from 'vitest'
import {
  classifyAuthInvalidationSource,
  notifyAuthInvalidated,
  notifyCsrfTokenCleared,
  subscribeToAuthInvalidation,
  subscribeToCsrfTokenCleared,
} from './auth-events'

describe('auth events', () => {
  it('isolates listener failures', () => {
    const failing = vi.fn(() => {
      throw new Error('listener failed')
    })
    const healthy = vi.fn()
    const unsubscribeFailing = subscribeToAuthInvalidation(failing)
    const unsubscribeHealthy = subscribeToAuthInvalidation(healthy)

    expect(() => notifyAuthInvalidated()).not.toThrow()
    expect(failing).toHaveBeenCalledOnce()
    expect(healthy).toHaveBeenCalledOnce()

    unsubscribeFailing()
    unsubscribeHealthy()
  })

  it('classifies the current-user request precisely', () => {
    expect(
      classifyAuthInvalidationSource('/api/v1/user/me?locale=en', 'get'),
    ).toEqual({
      kind: 'current-user',
      url: '/api/v1/user/me',
      method: 'GET',
    })
    expect(
      classifyAuthInvalidationSource('/api/v1/user/me/password', 'GET'),
    ).toEqual({
      kind: 'api',
      url: '/api/v1/user/me/password',
      method: 'GET',
    })
  })

  it('classifies the logout request precisely', () => {
    expect(
      classifyAuthInvalidationSource('/api/v1/user/auth/logout/', 'post'),
    ).toEqual({
      kind: 'logout',
      url: '/api/v1/user/auth/logout',
      method: 'POST',
    })
    expect(
      classifyAuthInvalidationSource('/api/v1/user/auth/logout', 'GET'),
    ).toEqual({
      kind: 'api',
      url: '/api/v1/user/auth/logout',
      method: 'GET',
    })
  })

  it('passes the invalidation source to listeners', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    notifyAuthInvalidated({ kind: 'api', url: '/api/v1/orders', method: 'GET' })

    expect(listener).toHaveBeenCalledWith({
      kind: 'api',
      url: '/api/v1/orders',
      method: 'GET',
    })

    unsubscribe()
  })

  it('keeps auth invalidation and CSRF-cleared channels separate', () => {
    const authListener = vi.fn()
    const csrfListener = vi.fn()
    const unsubscribeAuth = subscribeToAuthInvalidation(authListener)
    const unsubscribeCsrf = subscribeToCsrfTokenCleared(csrfListener)

    notifyCsrfTokenCleared()

    expect(csrfListener).toHaveBeenCalledOnce()
    expect(authListener).not.toHaveBeenCalled()

    unsubscribeAuth()
    unsubscribeCsrf()
  })
})
