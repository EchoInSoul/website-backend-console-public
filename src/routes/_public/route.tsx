import { Outlet, createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '#/app/layouts/auth-layout'

function PublicLayout() {
  return (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  )
}

export const Route = createFileRoute('/_public')({
  beforeLoad: async ({ context }) => {
    const { requireGuestRoute } = await import('#/features/auth')
    await requireGuestRoute(context.queryClient)
  },
  component: PublicLayout,
})
