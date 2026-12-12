import { createFileRoute } from '@tanstack/react-router'
import { requireAuthenticatedRoute } from '#/features/auth'
import { getSessionGeneration } from '#/integrations/auth/csrf-token'
import { ConsolePage } from '../-console-page'
import type { QueryClient } from '@tanstack/react-query'

// The parent layout may run beforeLoad again on child navigation. Cache the
// verification per QueryClient and session generation so switching protected
// children does not repeat the /user/me + CSRF check; login/logout/CSRF
// invalidation changes the generation and forces a fresh check.
type SessionCheck = {
  generation: number
  promise: Promise<void>
}

const sessionChecks = new WeakMap<QueryClient, SessionCheck>()

async function ensureAuthenticatedSession(queryClient: QueryClient) {
  const generation = getSessionGeneration()
  const cached = sessionChecks.get(queryClient)

  if (!cached || cached.generation !== generation) {
    const nextCheck = requireAuthenticatedRoute(queryClient).catch((error) => {
      if (sessionChecks.get(queryClient)?.promise === nextCheck) {
        sessionChecks.delete(queryClient)
      }

      throw error
    })

    sessionChecks.set(queryClient, { generation, promise: nextCheck })
  }

  const check = sessionChecks.get(queryClient)

  if (check) {
    await check.promise
  }
}

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    await ensureAuthenticatedSession(context.queryClient)
  },
  component: ConsolePage,
})
