import { createFileRoute } from '@tanstack/react-router'
import { RegisterPage } from '#/features/auth/pages'

export const Route = createFileRoute('/_public/register')({
  component: RegisterPage,
})
