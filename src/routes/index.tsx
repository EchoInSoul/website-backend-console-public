import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const { requireAuthenticatedRoute } = await import('#/features/auth')
    await requireAuthenticatedRoute(context.queryClient)
  },
})
