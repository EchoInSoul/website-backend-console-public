export const accountKeys = {
  all: ['account'] as const,
  currentUserSessionsSummary: (userId: string | null) =>
    ['account', 'current-user-sessions-summary', userId] as const,
}
