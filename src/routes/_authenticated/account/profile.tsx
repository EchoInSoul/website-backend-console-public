import { createFileRoute } from '@tanstack/react-router'
import { ProfileSettingsPage } from '#/features/profile'

export const Route = createFileRoute('/_authenticated/account/profile')({
  component: ProfileSettingsPage,
})
