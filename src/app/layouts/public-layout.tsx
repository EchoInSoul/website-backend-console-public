import { useQuery } from '@tanstack/react-query'
import { Outlet, useRouteContext } from '@tanstack/react-router'
import { healthQueryOptions } from '#/integrations/api/health-query'
import { PublicApiStatusProvider } from '#/integrations/auth/public-api-status'
import { PublicApiUnavailableNotice } from '#/integrations/auth/public-api-unavailable-notice'
import { PublicServiceUnavailableBanner } from '#/integrations/auth/public-service-unavailable-banner'
import { PublicSessionExpiredNotice } from '#/integrations/auth/public-session-expired-notice'
import { PublicSessionFailedNotice } from '#/integrations/auth/public-session-failed-notice'
import { AuthLayout } from './auth-layout'

export function PublicLayout() {
  const { sessionCheckFailed, sessionExpiredNotice } = useRouteContext({
    from: '/_public',
  })
  const healthQuery = useQuery(healthQueryOptions)
  const apiUnavailable = healthQuery.data?.status === 'unavailable'

  return (
    <PublicApiStatusProvider unavailable={apiUnavailable}>
      <PublicApiUnavailableNotice unavailable={apiUnavailable} />
      <PublicSessionFailedNotice
        failed={sessionCheckFailed && !apiUnavailable && !healthQuery.isPending}
      />
      <PublicSessionExpiredNotice
        expired={
          sessionExpiredNotice && !apiUnavailable && !healthQuery.isPending
        }
      />
      <PublicServiceUnavailableBanner unavailable={apiUnavailable} />
      <AuthLayout>
        <Outlet />
      </AuthLayout>
    </PublicApiStatusProvider>
  )
}
