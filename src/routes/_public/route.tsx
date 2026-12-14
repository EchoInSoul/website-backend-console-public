import { createFileRoute, redirect } from '@tanstack/react-router'
import { PublicLayout } from '#/app/layouts/public-layout'
import {
  clearSessionExpiredNotice,
  hasEstablishedSession,
  markSessionExpiredNotice,
} from '#/integrations/auth/session-notice'
import type { AuthUser } from '#/features/auth'

export const Route = createFileRoute('/_public')({
  beforeLoad: async ({ context }) => {
    const { getSessionStatus, currentUserQueryOptions } =
      await import('#/features/auth')
    const sessionStatus = await getSessionStatus(context.queryClient)

    if (sessionStatus === 'authenticated') {
      const user = context.queryClient.getQueryData<AuthUser | null>(
        currentUserQueryOptions.queryKey,
      )

      if (!user) {
        return { sessionCheckFailed: true }
      }

      const role: string = user.role

      if (role !== 'admin' && role !== 'user') {
        return { sessionCheckFailed: true }
      }

      clearSessionExpiredNotice()

      if (role === 'admin') {
        throw redirect({ to: '/', replace: true })
      }

      return { sessionCheckFailed: false }
    }

    if (sessionStatus === 'unauthenticated' && hasEstablishedSession()) {
      markSessionExpiredNotice()
    }

    return {
      sessionCheckFailed: sessionStatus === 'verification-failed',
    }
  },
  component: PublicLayout,
})
