const SESSION_ESTABLISHED_KEY = 'auth:session-established'
const SESSION_EXPIRED_NOTICE_KEY = 'auth:session-expired-notice'
const CONSOLE_ACCESS_DENIED_NOTICE_KEY = 'auth:console-access-denied-notice'

type SessionNoticeListener = () => void

let logoutInProgress = false
const sessionNoticeListeners = new Set<SessionNoticeListener>()

function notifySessionNotice(): void {
  for (const listener of [...sessionNoticeListeners]) {
    try {
      listener()
    } catch {
      // One listener must not block the remaining listeners.
    }
  }
}

export function subscribeSessionNotice(
  listener: SessionNoticeListener,
): () => void {
  sessionNoticeListeners.add(listener)

  return () => {
    sessionNoticeListeners.delete(listener)
  }
}

function readStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

function removeStorage(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

export function markSessionEstablished(): void {
  writeStorage(SESSION_ESTABLISHED_KEY, 'true')
}

export function hasEstablishedSession(): boolean {
  return readStorage(SESSION_ESTABLISHED_KEY) === 'true'
}

export function clearSessionEstablished(): void {
  removeStorage(SESSION_ESTABLISHED_KEY)
}

export function markSessionExpiredNotice(): void {
  if (isLogoutInProgress() || !hasEstablishedSession()) {
    return
  }

  writeStorage(SESSION_EXPIRED_NOTICE_KEY, 'pending')
  notifySessionNotice()
}

export function hasSessionExpiredNotice(): boolean {
  return readStorage(SESSION_EXPIRED_NOTICE_KEY) === 'pending'
}

export function consumeSessionExpiredNotice(): boolean {
  if (!hasSessionExpiredNotice()) {
    return false
  }

  removeStorage(SESSION_EXPIRED_NOTICE_KEY)
  notifySessionNotice()

  return true
}

export function clearSessionExpiredNotice(): void {
  removeStorage(SESSION_EXPIRED_NOTICE_KEY)
  notifySessionNotice()
}

export function markConsoleAccessDeniedNotice(): void {
  writeStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY, 'pending')
  notifySessionNotice()
}

export function hasConsoleAccessDeniedNotice(): boolean {
  return readStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY) === 'pending'
}

export function consumeConsoleAccessDeniedNotice(): boolean {
  if (!hasConsoleAccessDeniedNotice()) {
    return false
  }

  removeStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY)
  notifySessionNotice()

  return true
}

export function clearConsoleAccessDeniedNotice(): void {
  removeStorage(CONSOLE_ACCESS_DENIED_NOTICE_KEY)
  notifySessionNotice()
}

export function beginLogout(): void {
  logoutInProgress = true
}

export function isLogoutInProgress(): boolean {
  return logoutInProgress
}

export function finishLogout(): void {
  logoutInProgress = false
  clearSessionEstablished()
  clearSessionExpiredNotice()
}

export function cancelLogout(): void {
  logoutInProgress = false
}
