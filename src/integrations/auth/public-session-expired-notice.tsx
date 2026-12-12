import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { consumeSessionExpiredNotice } from './session-notice'

type PublicSessionExpiredNoticeProps = {
  expired: boolean
}

export function PublicSessionExpiredNotice({
  expired,
}: PublicSessionExpiredNoticeProps) {
  const { t } = useTranslation()
  const tRef = useRef(t)

  useEffect(() => {
    tRef.current = t
  }, [t])

  useEffect(() => {
    if (!expired) {
      return
    }

    const timer = window.setTimeout(() => {
      if (!consumeSessionExpiredNotice()) {
        return
      }

      toast.info(tRef.current('auth.sessionExpired'), {
        id: 'auth-session-expired',
      })
    }, 0)

    return () => {
      window.clearTimeout(timer)
    }
  }, [expired])

  return null
}
