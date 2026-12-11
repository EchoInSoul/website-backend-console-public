type AuthInvalidationListener = () => void

const listeners = new Set<AuthInvalidationListener>()

export function subscribeToAuthInvalidation(
  listener: AuthInvalidationListener,
): () => void {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function notifyAuthInvalidated(): void {
  for (const listener of [...listeners]) {
    listener()
  }
}
