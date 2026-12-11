type Listener = () => void

const authInvalidationListeners = new Set<Listener>()
const csrfTokenClearedListeners = new Set<Listener>()

function subscribe(listeners: Set<Listener>, listener: Listener): () => void {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function notify(listeners: Set<Listener>): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // One listener must not block the remaining listeners.
      continue
    }
  }
}

export function subscribeToAuthInvalidation(listener: Listener): () => void {
  return subscribe(authInvalidationListeners, listener)
}

export function notifyAuthInvalidated(): void {
  notify(authInvalidationListeners)
}

export function subscribeToCsrfTokenCleared(listener: Listener): () => void {
  return subscribe(csrfTokenClearedListeners, listener)
}

export function notifyCsrfTokenCleared(): void {
  notify(csrfTokenClearedListeners)
}
