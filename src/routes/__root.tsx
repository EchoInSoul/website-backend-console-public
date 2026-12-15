import { Suspense, lazy } from 'react'
import { createRootRouteWithContext } from '@tanstack/react-router'
import { RootDocument } from '#/app/shell/root-document'
import { rootHead } from '#/app/shell/root-head'
import type { RouterContext } from '#/integrations/query/router-context'

const RootNotFoundComponent = lazy(async () => {
  const { RootNotFoundComponent: Component } =
    await import('#/app/shell/root-not-found')

  return { default: Component }
})

function RootNotFoundRouteComponent() {
  return (
    <Suspense fallback={null}>
      <RootNotFoundComponent />
    </Suspense>
  )
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: rootHead,
  shellComponent: RootDocument,
  notFoundComponent: RootNotFoundRouteComponent,
})
