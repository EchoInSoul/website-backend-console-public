let csrfToken: string | null = null
let sessionGeneration = 0

export function getCsrfToken(): string | null {
  return csrfToken
}

export function setCsrfToken(token: string | null): void {
  csrfToken = token
}

export function getSessionGeneration(): number {
  return sessionGeneration
}

export function beginSession(): void {
  csrfToken = null
  sessionGeneration += 1
}

export function clearCsrfToken(): void {
  csrfToken = null
  sessionGeneration += 1
}
