import { createRootRouteWithContext } from '@tanstack/react-router'
import { RootDocument } from '#/app/shell/root-document'
import { rootHead } from '#/app/shell/root-head'
import { RootNotFoundComponent } from '#/app/shell/root-not-found'
import type { RouterContext } from '#/integrations/query/router-context'

export const Route = createRootRouteWithContext<RouterContext>()({
  head: rootHead,
  shellComponent: RootDocument,
  notFoundComponent: RootNotFoundComponent,
})
