import { Outlet, createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '#/app/layouts/auth-layout'
import { PublicApiStatusProvider } from '#/integrations/auth/public-api-status'
import { PublicApiUnavailableNotice } from '#/integrations/auth/public-api-unavailable-notice'

function PublicLayout() {
  const { apiUnavailable } = Route.useRouteContext()

  return (
    <PublicApiStatusProvider unavailable={apiUnavailable}>
      <PublicApiUnavailableNotice unavailable={apiUnavailable} />
      <AuthLayout>
        <Outlet />
      </AuthLayout>
    </PublicApiStatusProvider>
  )
}

export const Route = createFileRoute('/_public')({
  beforeLoad: async ({ context }) => {
    const { requireGuestRoute } = await import('#/features/auth')
    const result = await requireGuestRoute(context.queryClient)

    return { apiUnavailable: result === 'network-error' }
  },
  component: PublicLayout,
})
