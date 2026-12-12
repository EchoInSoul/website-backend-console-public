import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

type PublicApiUnavailableNoticeProps = {
  unavailable: boolean
}

export function PublicApiUnavailableNotice({
  unavailable,
}: PublicApiUnavailableNoticeProps) {
  const { t } = useTranslation()
  const tRef = useRef(t)

  useEffect(() => {
    tRef.current = t
  }, [t])

  useEffect(() => {
    if (!unavailable) {
      return
    }

    // Let the Toaster and LocaleProvider effects settle before dispatching.
    const timer = window.setTimeout(() => {
      toast.info(tRef.current('common.apiRequestError'), {
        id: 'auth-api-error',
      })
    }, 0)

    return () => {
      window.clearTimeout(timer)
    }
  }, [unavailable])

  return null
}
