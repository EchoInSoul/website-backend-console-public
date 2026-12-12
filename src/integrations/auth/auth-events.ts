type Listener = () => void

export type AuthInvalidationSource = {
  url?: string
  method?: string
}

type AuthInvalidationListener = (source: AuthInvalidationSource) => void

const authInvalidationListeners = new Set<AuthInvalidationListener>()
const csrfTokenClearedListeners = new Set<Listener>()

function notifyInvalidation(source: AuthInvalidationSource): void {
  for (const listener of [...authInvalidationListeners]) {
    try {
      listener(source)
    } catch {
      // One listener must not block the remaining listeners.
    }
  }
}

function notifyCsrfCleared(): void {
  for (const listener of [...csrfTokenClearedListeners]) {
    try {
      listener()
    } catch {
      // One listener must not block the remaining listeners.
    }
  }
}

export function subscribeToAuthInvalidation(
  listener: AuthInvalidationListener,
): () => void {
  authInvalidationListeners.add(listener)

  return () => {
    authInvalidationListeners.delete(listener)
  }
}

export function notifyAuthInvalidated(
  source: AuthInvalidationSource = {},
): void {
  notifyInvalidation(source)
}

export function subscribeToCsrfTokenCleared(listener: Listener): () => void {
  csrfTokenClearedListeners.add(listener)

  return () => {
    csrfTokenClearedListeners.delete(listener)
  }
}

export function notifyCsrfTokenCleared(): void {
  notifyCsrfCleared()
}
