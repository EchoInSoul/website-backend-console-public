import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Outlet, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConsoleShell } from '#/app/layouts/console-shell'
import { ConfirmDialog } from '#/components/shared/dialogs/confirm-dialog'
import { currentUserQueryOptions, useLogoutMutation } from '#/features/auth'
import { resolveStorageUrl } from '#/integrations/api/storage-url'
import { i18n } from '#/integrations/i18n/i18n'

export function ConsolePage() {
  const router = useRouter()
  const { t } = useTranslation()
  const { data: currentUser } = useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
  const logoutMutation = useLogoutMutation()
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const logoutSubmissionRef = useRef(false)

  const authorName =
    currentUser?.nickname.trim() || t('layout.author.placeholderName')
  const rawAvatarUrl = currentUser?.avatar?.url.trim() || null
  const authorAvatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null

  function handleLogoutRequest() {
    setLogoutConfirmOpen(true)
  }

  function handleProfileRequest() {
    void router.navigate({ to: '/account/profile' })
  }

  async function handleConfirmLogout() {
    if (logoutSubmissionRef.current || logoutMutation.isPending) {
      return
    }

    logoutSubmissionRef.current = true

    try {
      await logoutMutation.mutateAsync()
    } catch {
      toast.info(i18n.t('auth.logout.failed'))
      return
    } finally {
      logoutSubmissionRef.current = false
    }

    setLogoutConfirmOpen(false)

    await router.navigate({
      to: '/login',
      replace: true,
    })

    toast.success(i18n.t('auth.logout.success'))
  }

  return (
    <>
      <ConsoleShell
        authorName={authorName}
        authorAvatarUrl={authorAvatarUrl}
        onProfile={handleProfileRequest}
        onLogout={handleLogoutRequest}
        logoutPending={logoutMutation.isPending}
      >
        <Outlet />
      </ConsoleShell>
      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title={t('auth.logout.confirmTitle')}
        description={t('auth.logout.confirmDescription')}
        confirmText={t('auth.logout.confirmAction')}
        destructive
        loading={logoutMutation.isPending}
        onConfirm={handleConfirmLogout}
      />
    </>
  )
}
