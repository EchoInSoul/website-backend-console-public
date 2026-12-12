import { createFileRoute, redirect } from '@tanstack/react-router'
import { PublicLayout } from '#/app/layouts/public-layout'
import {
  clearSessionExpiredNotice,
  hasEstablishedSession,
  hasSessionExpiredNotice,
  markSessionExpiredNotice,
} from '#/integrations/auth/session-notice'

export const Route = createFileRoute('/_public')({
  beforeLoad: async ({ context }) => {
    const { getSessionStatus } = await import('#/features/auth')
    const sessionStatus = await getSessionStatus(context.queryClient)

    if (sessionStatus === 'authenticated') {
      clearSessionExpiredNotice()
      throw redirect({ to: '/', replace: true })
    }

    if (sessionStatus === 'unauthenticated' && hasEstablishedSession()) {
      markSessionExpiredNotice()
    }

    return {
      sessionCheckFailed: sessionStatus === 'verification-failed',
      sessionExpiredNotice: hasSessionExpiredNotice(),
    }
  },
  component: PublicLayout,
})
