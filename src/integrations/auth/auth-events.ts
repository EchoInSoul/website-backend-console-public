type Listener = () => void

export type AuthInvalidationSource =
  | {
      kind: 'current-user'
      url: string
      method: 'GET'
    }
  | {
      kind: 'logout'
      url: string
      method: 'POST'
    }
  | {
      kind: 'api'
      url?: string
      method?: string
    }

type AuthInvalidationListener = (source: AuthInvalidationSource) => void

const authInvalidationListeners = new Set<AuthInvalidationListener>()
const csrfTokenClearedListeners = new Set<Listener>()
const roleForbiddenListeners = new Set<Listener>()

function normalizePath(url: string | undefined): string | undefined {
  if (!url) {
    return undefined
  }

  const path = url.split('?')[0].replace(/\/+$/, '')

  return path || '/'
}

export function classifyAuthInvalidationSource(
  url: string | undefined,
  method: string | undefined,
): AuthInvalidationSource {
  const path = normalizePath(url)
  const normalizedMethod = method?.toUpperCase()

  if (normalizedMethod === 'GET' && path === '/api/v1/user/me') {
    return { kind: 'current-user', url: path, method: 'GET' }
  }

  if (normalizedMethod === 'POST' && path === '/api/v1/user/auth/logout') {
    return { kind: 'logout', url: path, method: 'POST' }
  }

  return {
    kind: 'api',
    url: path,
    method: normalizedMethod,
  }
}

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
  source: AuthInvalidationSource = { kind: 'api' },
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

function notifyRoleForbiddenListeners(): void {
  for (const listener of [...roleForbiddenListeners]) {
    try {
      listener()
    } catch {
      // One listener must not block the remaining listeners.
    }
  }
}

export function subscribeToRoleForbidden(listener: Listener): () => void {
  roleForbiddenListeners.add(listener)

  return () => {
    roleForbiddenListeners.delete(listener)
  }
}

export function notifyRoleForbidden(): void {
  notifyRoleForbiddenListeners()
}
