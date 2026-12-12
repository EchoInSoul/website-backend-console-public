import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  consumeSessionExpiredNotice,
  hasSessionExpiredNotice,
  subscribeSessionNotice,
} from './session-notice'

type PublicSessionExpiredNoticeProps = {
  enabled: boolean
}

export function useSessionExpiredNotice(): boolean {
  return useSyncExternalStore(
    subscribeSessionNotice,
    hasSessionExpiredNotice,
    () => false,
  )
}

export function PublicSessionExpiredNotice({
  enabled,
}: PublicSessionExpiredNoticeProps) {
  const { t } = useTranslation()
  const tRef = useRef(t)
  const expired = useSessionExpiredNotice()
  const active = expired && enabled

  useEffect(() => {
    tRef.current = t
  }, [t])

  useEffect(() => {
    if (!active) {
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
  }, [active])

  return null
}
