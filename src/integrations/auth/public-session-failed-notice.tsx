import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

type PublicSessionFailedNoticeProps = {
  failed: boolean
}

export function PublicSessionFailedNotice({
  failed,
}: PublicSessionFailedNoticeProps) {
  const { t } = useTranslation()
  const tRef = useRef(t)

  useEffect(() => {
    tRef.current = t
  }, [t])

  useEffect(() => {
    if (!failed) {
      return
    }

    const timer = window.setTimeout(() => {
      toast.info(tRef.current('auth.sessionCheckFailed'), {
        id: 'auth-session-check-failed',
      })
    }, 0)

    return () => {
      window.clearTimeout(timer)
    }
  }, [failed])

  return null
}
