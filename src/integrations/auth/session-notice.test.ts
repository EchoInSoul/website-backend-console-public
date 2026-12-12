import { afterEach, beforeEach, describe, expect, it } from 'vitest'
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
