import { createFileRoute } from '@tanstack/react-router'
import { ConsolePage } from './-console-page'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const { requireAuthenticatedRoute } = await import('#/features/auth')
    await requireAuthenticatedRoute(context.queryClient)
  },
  component: ConsolePage,
})
