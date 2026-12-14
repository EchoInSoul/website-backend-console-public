import { createFileRoute } from '@tanstack/react-router'
import { AccountSessionsPage } from '#/features/account-sessions'

export const Route = createFileRoute('/_authenticated/account/sessions')({
  component: AccountSessionsPage,
})
