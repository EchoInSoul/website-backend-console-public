import { createFileRoute } from '@tanstack/react-router'
import { ConsoleShell } from '#/app/layouts/console-shell'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const { requireAuthenticatedRoute } = await import('#/features/auth')
    await requireAuthenticatedRoute(context.queryClient)
  },
  component: ConsoleShell,
})
