import { createFileRoute, redirect } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'

function BlankHomePage() {
  return null
}

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const { currentUserQueryOptions } = await import('#/features/auth')
    const { queryClient } = context as { queryClient: QueryClient }
    const user = await queryClient.ensureQueryData(currentUserQueryOptions)

    if (!user) {
      throw redirect({ to: '/login' })
    }
  },
  component: BlankHomePage,
})
