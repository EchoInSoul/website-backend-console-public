import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // Temporary public entry. Replace with auth-state based redirect later.
    throw redirect({ to: '/login' })
  },
})
