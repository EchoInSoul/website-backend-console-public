import { useCallback, useEffect, useRef, useState } from 'react'
import type { FocusEvent, RefObject } from 'react'

type UseSettingsCollapsibleOptions = {
  componentName: 'SettingsCard' | 'SettingsRow'
  enabled?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

type UseSettingsCollapsibleResult = {
  open: boolean
  onOpenChange: (open: boolean) => void
  triggerRef: RefObject<HTMLButtonElement | null>
  onContentFocusCapture: (event: FocusEvent<HTMLElement>) => void
}

function useSettingsCollapsible({
  componentName,
  enabled = true,
  open,
  defaultOpen,
  onOpenChange,
}: UseSettingsCollapsibleOptions): UseSettingsCollapsibleResult {
  const isControlled = enabled && open !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen ?? false)
  const isOpen = enabled ? (isControlled ? open : uncontrolledOpen) : false

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const lastFocusedContentElementRef = useRef<HTMLElement | null>(null)
  const previousOpenRef = useRef(isOpen)
  const previousControlledRef = useRef(isControlled)

  const onContentFocusCapture = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      if (event.target instanceof HTMLElement) {
        lastFocusedContentElementRef.current = event.target
      }
    },
    [],
  )

  useEffect(() => {
    if (import.meta.env.DEV) {
      if (previousControlledRef.current !== isControlled) {
        console.warn(
          `${componentName} changed between controlled and uncontrolled open state.`,
        )
      }

      if (isControlled && defaultOpen !== undefined) {
        console.warn(
          `${componentName} received both open and defaultOpen. The controlled open prop takes precedence.`,
        )
      }
    }

    previousControlledRef.current = isControlled
  }, [componentName, defaultOpen, isControlled])

  useEffect(() => {
    const wasOpen = previousOpenRef.current
    previousOpenRef.current = isOpen

    if (!wasOpen || isOpen) {
      return
    }

    const lastFocusedElement = lastFocusedContentElementRef.current

    if (!lastFocusedElement) {
      return
    }

    // Radix Presence removes CollapsibleContent after this effect.
    // The first version has no content exit animation; revisit this timing
    // if an exit animation is introduced.
    const timeoutId = window.setTimeout(() => {
      const activeElement = document.activeElement
      const focusWasLost =
        !lastFocusedElement.isConnected &&
        (activeElement === document.body ||
          activeElement === lastFocusedElement ||
          activeElement === null ||
          !activeElement.isConnected)

      if (focusWasLost) {
        triggerRef.current?.focus()
      }

      lastFocusedContentElementRef.current = null
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [isOpen])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen)
      }

      onOpenChange?.(nextOpen)
    },
    [isControlled, onOpenChange],
  )

  return {
    open: isOpen,
    onOpenChange: handleOpenChange,
    triggerRef,
    onContentFocusCapture,
  }
}

export { useSettingsCollapsible }
