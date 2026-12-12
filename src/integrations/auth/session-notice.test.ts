import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  beginLogout,
  cancelLogout,
  clearSessionEstablished,
  clearSessionExpiredNotice,
  consumeSessionExpiredNotice,
  finishLogout,
  hasEstablishedSession,
  hasSessionExpiredNotice,
  isLogoutInProgress,
  markSessionEstablished,
  markSessionExpiredNotice,
  subscribeSessionNotice,
} from './session-notice'

describe('session notice', () => {
  beforeEach(() => {
    clearSessionEstablished()
    clearSessionExpiredNotice()
    cancelLogout()
  })

  afterEach(() => {
    clearSessionEstablished()
    clearSessionExpiredNotice()
    cancelLogout()
  })

  it('does not create an expired notice without an established session', () => {
    markSessionExpiredNotice()

    expect(hasEstablishedSession()).toBe(false)
    expect(hasSessionExpiredNotice()).toBe(false)
    expect(consumeSessionExpiredNotice()).toBe(false)
  })

  it('creates and consumes an expired notice exactly once', () => {
    markSessionEstablished()
    markSessionExpiredNotice()

    expect(hasSessionExpiredNotice()).toBe(true)
    expect(consumeSessionExpiredNotice()).toBe(true)
    expect(consumeSessionExpiredNotice()).toBe(false)
  })

  it('does not create a notice while logout is in progress', () => {
    markSessionEstablished()
    beginLogout()

    markSessionExpiredNotice()

    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('notifies subscribers when the notice state changes', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeSessionNotice(listener)

    markSessionEstablished()
    markSessionExpiredNotice()
    consumeSessionExpiredNotice()
    clearSessionExpiredNotice()

    expect(listener).toHaveBeenCalledTimes(3)

    unsubscribe()
  })

  it('tracks and clears logout intent', () => {
    expect(isLogoutInProgress()).toBe(false)

    beginLogout()
    expect(isLogoutInProgress()).toBe(true)

    finishLogout()
    expect(isLogoutInProgress()).toBe(false)
    expect(hasEstablishedSession()).toBe(false)
    expect(hasSessionExpiredNotice()).toBe(false)
  })

  it('keeps storage markers when a logout is cancelled', () => {
    markSessionEstablished()
    markSessionExpiredNotice()

    beginLogout()
    cancelLogout()

    expect(isLogoutInProgress()).toBe(false)
    expect(hasEstablishedSession()).toBe(true)
    expect(hasSessionExpiredNotice()).toBe(true)
  })

  it('does not break when sessionStorage is unavailable', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage')
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new Error('Storage unavailable')
      },
    })

    try {
      expect(() => {
        markSessionEstablished()
        markSessionExpiredNotice()
        hasEstablishedSession()
        hasSessionExpiredNotice()
        consumeSessionExpiredNotice()
        clearSessionEstablished()
        clearSessionExpiredNotice()
      }).not.toThrow()
    } finally {
      if (descriptor) {
        Object.defineProperty(window, 'sessionStorage', descriptor)
      }
    }
  })
})
