import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { queryClient } from '#/integrations/query/query-client'
import { routeTree } from './routeTree.gen'
import type { RouterContext } from '#/integrations/query/router-context'

export function getRouter() {
  const context: RouterContext = { queryClient }
  const router = createTanStackRouter({
    routeTree,
    context,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
