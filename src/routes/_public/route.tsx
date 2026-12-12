import { createFileRoute, redirect } from '@tanstack/react-router'
import { PublicLayout } from '#/app/layouts/public-layout'

export const Route = createFileRoute('/_public')({
  beforeLoad: async ({ context }) => {
    const { getSessionStatus } = await import('#/features/auth')
    const sessionStatus = await getSessionStatus(context.queryClient)

    if (sessionStatus === 'authenticated') {
      throw redirect({ to: '/', replace: true })
    }

    return {
      sessionCheckFailed: sessionStatus === 'verification-failed',
    }
  },
  component: PublicLayout,
})
