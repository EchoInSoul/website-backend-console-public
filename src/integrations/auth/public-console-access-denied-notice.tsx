import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  consumeConsoleAccessDeniedNotice,
  hasConsoleAccessDeniedNotice,
  subscribeSessionNotice,
} from './session-notice'

type PublicConsoleAccessDeniedNoticeProps = {
  enabled: boolean
}

export function useConsoleAccessDeniedNotice(): boolean {
  return useSyncExternalStore(
    subscribeSessionNotice,
    hasConsoleAccessDeniedNotice,
    () => false,
  )
}

export function PublicConsoleAccessDeniedNotice({
  enabled,
}: PublicConsoleAccessDeniedNoticeProps) {
  const { t } = useTranslation()
  const tRef = useRef(t)
  const denied = useConsoleAccessDeniedNotice()
  const active = denied && enabled

  useEffect(() => {
    tRef.current = t
  }, [t])

  useEffect(() => {
    if (!active) {
      return
    }

    const timer = window.setTimeout(() => {
      if (!consumeConsoleAccessDeniedNotice()) {
        return
      }

      toast.info(tRef.current('auth.login.roleForbidden'), {
        id: 'auth-console-access-denied',
      })
    }, 0)

    return () => {
      window.clearTimeout(timer)
    }
  }, [active])

  return null
}
