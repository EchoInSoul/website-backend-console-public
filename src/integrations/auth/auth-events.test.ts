import { describe, expect, it, vi } from 'vitest'
import {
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

  it('passes the invalidation source to listeners', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToAuthInvalidation(listener)

    notifyAuthInvalidated({ url: '/api/v1/orders', method: 'get' })

    expect(listener).toHaveBeenCalledWith({
      url: '/api/v1/orders',
      method: 'get',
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
