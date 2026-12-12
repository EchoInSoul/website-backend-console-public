import { useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConsoleShell } from '#/app/layouts/console-shell'
import { useLogoutMutation } from '#/features/auth'

export function ConsolePage() {
  const router = useRouter()
  const { t } = useTranslation()
  const logoutMutation = useLogoutMutation()

  async function handleLogout() {
    if (logoutMutation.isPending) {
      return
    }

    try {
      await logoutMutation.mutateAsync()
    } catch {
      toast.info(t('auth.logout.failed'))
      return
    }

    await router.navigate({
      to: '/login',
      replace: true,
    })
  }

  return (
    <ConsoleShell
      onLogout={() => void handleLogout()}
      logoutPending={logoutMutation.isPending}
    />
  )
}
