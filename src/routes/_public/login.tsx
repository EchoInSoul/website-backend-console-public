import { createFileRoute } from '@tanstack/react-router'
import { LoginPage } from '#/features/auth/pages'

export const Route = createFileRoute('/_public/login')({
  component: LoginPage,
})
