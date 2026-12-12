import { createFileRoute } from '@tanstack/react-router'
import { EmptyRoutePage } from '#/routes/-empty-route-page'

export const Route = createFileRoute('/_authenticated/account/sessions')({
  component: EmptyRoutePage,
})
