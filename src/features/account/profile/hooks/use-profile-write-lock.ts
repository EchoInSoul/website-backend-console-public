import { useCallback, useRef, useState } from 'react'

export function useProfileWriteLock() {
  const lockedRef = useRef(false)
  const [isLocked, setIsLocked] = useState(false)

  const runExclusive = useCallback(
    async <T>(task: () => Promise<T>): Promise<T | null> => {
      if (lockedRef.current) {
        return null
      }

      lockedRef.current = true
      setIsLocked(true)

      try {
        return await task()
      } finally {
        lockedRef.current = false
        setIsLocked(false)
      }
    },
    [],
  )

  return { isLocked, runExclusive }
}
