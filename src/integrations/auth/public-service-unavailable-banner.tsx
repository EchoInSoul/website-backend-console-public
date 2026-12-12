import { useTranslation } from 'react-i18next'

type PublicServiceUnavailableBannerProps = {
  unavailable: boolean
}

export function PublicServiceUnavailableBanner({
  unavailable,
}: PublicServiceUnavailableBannerProps) {
  const { t } = useTranslation()

  if (!unavailable) {
    return null
  }

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 border-b bg-amber-50 px-4 py-2 text-center text-sm text-amber-900"
    >
      {t('auth.serviceUnavailableTitle')}
    </div>
  )
}
