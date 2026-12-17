import { create } from 'zustand'

const SESSION_ESTABLISHED_KEY = 'auth:session-established'
const SESSION_EXPIRED_NOTICE_KEY = 'auth:session-expired-notice'
const CONSOLE_ACCESS_DENIED_NOTICE_KEY = 'auth:console-access-denied-notice'

type SessionNoticeStoreState = {
  isSessionEstablished: boolean
  hasSessionExpiredNotice: boolean
  hasConsoleAccessDeniedNotice: boolean
  isLogoutInProgress: boolean
  markSessionEstablished: () => void
  clearSessionEstablished: () => void
  markSessionExpiredNotice: () => void
  consumeSessionExpiredNotice: () => boolean
  clearSessionExpiredNotice: () => void
  markConsoleAccessDeniedNotice: () => void
  consumeConsoleAccessDeniedNotice: () => boolean
  clearConsoleAccessDeniedNotice: () => void
  beginLogout: () => void
  finishLogout: () => void
  cancelLogout: () => void
}

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

function removeStorage(key: string): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

export const useSessionNoticeStore = create<SessionNoticeStoreState>()(
  (set, get) => ({
    isSessionEstablished: readStorage(SESSION_ESTABLISHED_KEY) === 'true',
    hasSessionExpiredNotice:
      readStorage(SESSION_EXPIRED_NOTICE_KEY) === 'pending',
    hasConsoleAccessDeniedNotice:
      readStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY) === 'pending',
    isLogoutInProgress: false,
    markSessionEstablished: () => {
      writeStorage(SESSION_ESTABLISHED_KEY, 'true')

      if (!get().isSessionEstablished) {
        set({ isSessionEstablished: true })
      }
    },
    clearSessionEstablished: () => {
      removeStorage(SESSION_ESTABLISHED_KEY)

      if (get().isSessionEstablished) {
        set({ isSessionEstablished: false })
      }
    },
    markSessionExpiredNotice: () => {
      if (get().isLogoutInProgress || !get().isSessionEstablished) {
        return
      }

      writeStorage(SESSION_EXPIRED_NOTICE_KEY, 'pending')

      if (!get().hasSessionExpiredNotice) {
        set({ hasSessionExpiredNotice: true })
      }
    },
    consumeSessionExpiredNotice: () => {
      if (!get().hasSessionExpiredNotice) {
        return false
      }

      removeStorage(SESSION_EXPIRED_NOTICE_KEY)
      set({ hasSessionExpiredNotice: false })

      return true
    },
    clearSessionExpiredNotice: () => {
      removeStorage(SESSION_EXPIRED_NOTICE_KEY)

      if (get().hasSessionExpiredNotice) {
        set({ hasSessionExpiredNotice: false })
      }
    },
    markConsoleAccessDeniedNotice: () => {
      writeStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY, 'pending')

      if (!get().hasConsoleAccessDeniedNotice) {
        set({ hasConsoleAccessDeniedNotice: true })
      }
    },
    consumeConsoleAccessDeniedNotice: () => {
      if (!get().hasConsoleAccessDeniedNotice) {
        return false
      }

      removeStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY)
      set({ hasConsoleAccessDeniedNotice: false })

      return true
    },
    clearConsoleAccessDeniedNotice: () => {
      removeStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY)

      if (get().hasConsoleAccessDeniedNotice) {
        set({ hasConsoleAccessDeniedNotice: false })
      }
    },
    beginLogout: () => {
      if (!get().isLogoutInProgress) {
        set({ isLogoutInProgress: true })
      }
    },
    finishLogout: () => {
      set({ isLogoutInProgress: false })
      get().clearSessionEstablished()
      get().clearSessionExpiredNotice()
    },
    cancelLogout: () => {
      if (get().isLogoutInProgress) {
        set({ isLogoutInProgress: false })
      }
    },
  }),
)

export function markSessionEstablished(): void {
  useSessionNoticeStore.getState().markSessionEstablished()
}

export function hasEstablishedSession(): boolean {
  return useSessionNoticeStore.getState().isSessionEstablished
}

export function clearSessionEstablished(): void {
  useSessionNoticeStore.getState().clearSessionEstablished()
}

export function markSessionExpiredNotice(): void {
  useSessionNoticeStore.getState().markSessionExpiredNotice()
}

export function hasSessionExpiredNotice(): boolean {
  return useSessionNoticeStore.getState().hasSessionExpiredNotice
}

export function consumeSessionExpiredNotice(): boolean {
  return useSessionNoticeStore.getState().consumeSessionExpiredNotice()
}

export function clearSessionExpiredNotice(): void {
  useSessionNoticeStore.getState().clearSessionExpiredNotice()
}

export function markConsoleAccessDeniedNotice(): void {
  useSessionNoticeStore.getState().markConsoleAccessDeniedNotice()
}

export function hasConsoleAccessDeniedNotice(): boolean {
  return useSessionNoticeStore.getState().hasConsoleAccessDeniedNotice
}

export function consumeConsoleAccessDeniedNotice(): boolean {
  return useSessionNoticeStore.getState().consumeConsoleAccessDeniedNotice()
}

export function clearConsoleAccessDeniedNotice(): void {
  useSessionNoticeStore.getState().clearConsoleAccessDeniedNotice()
}

export function beginLogout(): void {
  useSessionNoticeStore.getState().beginLogout()
}

export function isLogoutInProgress(): boolean {
  return useSessionNoticeStore.getState().isLogoutInProgress
}

export function finishLogout(): void {
  useSessionNoticeStore.getState().finishLogout()
}

export function cancelLogout(): void {
  useSessionNoticeStore.getState().cancelLogout()
}
