import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#/components/ui/sidebar'
import { cn } from '#/lib/utils'
import { CONSOLE_SIDEBAR_ITEMS } from './console-sidebar-data'
import type {
  ConsoleSidebarChild,
  ConsoleSidebarItem,
} from './console-sidebar-data'
import type { AnimationEvent, ReactNode } from 'react'

const PANEL_ANIMATION_MS = 220
const PANEL_CLEANUP_DELAY_MS = 60

type PanelKind = 'primary' | 'secondary'
type PanelAnimation = 'in-right' | 'out-left' | 'in-left' | 'out-right'

type PanelTransition = {
  id: number
  from: PanelKind
  to: PanelKind
}

type PanelShellProps = {
  panel: PanelKind
  animation?: PanelAnimation
  exiting?: boolean
  entering?: boolean
  onAnimationEnd?: (event: AnimationEvent<HTMLDivElement>) => void
  children: ReactNode
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function PanelShell({
  panel,
  animation,
  exiting = false,
  entering = false,
  onAnimationEnd,
  children,
}: PanelShellProps) {
  return (
    <div
      data-panel={panel}
      data-animation={animation}
      aria-hidden={exiting ? true : undefined}
      inert={entering || exiting ? true : undefined}
      onAnimationEnd={onAnimationEnd}
      className={cn(
        'sidebar-panel absolute inset-0 overflow-y-auto bg-sidebar',
        (entering || exiting) && 'pointer-events-none',
      )}
    >
      {children}
    </div>
  )
}

type PanelContentProps = {
  panel: PanelKind
  activeModule: ConsoleSidebarItem | null
  onEnterModule: (item: ConsoleSidebarItem) => void
  onBack: () => void
}

function PanelContent({
  panel,
  activeModule,
  onEnterModule,
  onBack,
}: PanelContentProps) {
  if (panel === 'secondary') {
    if (!activeModule?.children) {
      return null
    }

    return <SecondaryNavPanel module={activeModule} onBack={onBack} />
  }

  return (
    <PrimaryNavPanel
      items={CONSOLE_SIDEBAR_ITEMS}
      onEnterModule={onEnterModule}
    />
  )
}

type PrimaryNavPanelProps = {
  items: ConsoleSidebarItem[]
  onEnterModule: (item: ConsoleSidebarItem) => void
  collapsed?: boolean
}

function PrimaryNavPanel({
  items,
  onEnterModule,
  collapsed = false,
}: PrimaryNavPanelProps) {
  const { t } = useTranslation()

  return (
    <SidebarMenu className={cn('p-2', collapsed && 'items-center')}>
      {items.map((item) => {
        const buttonClassName = cn(
          collapsed && 'justify-center gap-0 [&>span]:hidden',
        )

        if (item.children) {
          return (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                type="button"
                tooltip={t(item.label)}
                aria-label={t(item.label)}
                onClick={() => onEnterModule(item)}
                className={buttonClassName}
              >
                <item.icon aria-hidden="true" />
                <span>{t(item.label)}</span>
                {!collapsed && (
                  <ChevronRight className="ms-auto" aria-hidden="true" />
                )}
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        }

        return (
          <SidebarMenuItem key={item.id}>
            <SidebarMenuButton
              type="button"
              tooltip={t(item.label)}
              aria-label={t(item.label)}
              className={buttonClassName}
            >
              <item.icon aria-hidden="true" />
              <span>{t(item.label)}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}

type SecondaryNavPanelProps = {
  module: ConsoleSidebarItem
  onBack: () => void
}

function SecondaryNavPanel({ module, onBack }: SecondaryNavPanelProps) {
  const { t } = useTranslation()

  return (
    <div>
      <div className="px-2 pt-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={`${t('layout.nav.back')}: ${t(module.label)}`}
          className="relative flex h-9 w-full items-center rounded-md px-2 text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span className="pointer-events-none absolute inset-x-0 text-center text-sm font-medium">
            {t(module.label)}
          </span>
        </button>
      </div>
      <SidebarMenu className="px-2 pt-1 pb-2">
        {module.children?.map((child: ConsoleSidebarChild) => (
          <SidebarMenuItem key={child.id}>
            <SidebarMenuButton type="button" tooltip={t(child.label)}>
              <child.icon aria-hidden="true" />
              <span>{t(child.label)}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </div>
  )
}

export function ConsoleSidebarNav() {
  const { state, isMobile, setOpen } = useSidebar()
  const [panel, setPanel] = useState<PanelKind>('primary')
  const [activeModule, setActiveModule] = useState<ConsoleSidebarItem | null>(
    null,
  )
  const [transition, setTransition] = useState<PanelTransition | null>(null)
  const transitionIdRef = useRef(0)
  const transitionTargetRef = useRef<PanelKind | null>(null)
  const transitionTimerRef = useRef<number | null>(null)
  const isTransitioningRef = useRef(false)

  function clearTransitionTimer() {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current)
      transitionTimerRef.current = null
    }
  }

  function finalizeTransition(id: number) {
    if (transitionIdRef.current !== id) {
      return
    }

    const target = transitionTargetRef.current

    clearTransitionTimer()
    transitionTargetRef.current = null
    isTransitioningRef.current = false
    setTransition(null)

    if (target === 'primary') {
      setActiveModule(null)
    }
  }

  useEffect(() => {
    return () => {
      clearTransitionTimer()
    }
  }, [])

  function startTransition(next: PanelKind) {
    if (isTransitioningRef.current || next === panel) {
      return
    }

    if (prefersReducedMotion()) {
      setPanel(next)
      if (next === 'primary') {
        setActiveModule(null)
      }
      return
    }

    const id = ++transitionIdRef.current
    isTransitioningRef.current = true
    transitionTargetRef.current = next
    setTransition({ id, from: panel, to: next })
    setPanel(next)
    transitionTimerRef.current = window.setTimeout(
      () => finalizeTransition(id),
      PANEL_ANIMATION_MS + PANEL_CLEANUP_DELAY_MS,
    )
  }

  function handleEnterModule(item: ConsoleSidebarItem) {
    if (!item.children || isTransitioningRef.current) {
      return
    }

    if (state === 'collapsed' && !isMobile) {
      setOpen(true)
    }

    setActiveModule(item)
    startTransition('secondary')
  }

  function handleBackToPrimary() {
    startTransition('primary')
  }

  function handleExitAnimationEnd(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || !transition) {
      return
    }

    finalizeTransition(transition.id)
  }

  if (state === 'collapsed' && !isMobile) {
    return (
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <PanelShell panel="primary">
          <PrimaryNavPanel
            items={CONSOLE_SIDEBAR_ITEMS}
            onEnterModule={handleEnterModule}
            collapsed
          />
        </PanelShell>
      </div>
    )
  }

  if (!transition) {
    return (
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <PanelShell panel={panel}>
          <PanelContent
            panel={panel}
            activeModule={activeModule}
            onEnterModule={handleEnterModule}
            onBack={handleBackToPrimary}
          />
        </PanelShell>
      </div>
    )
  }

  const exitingAnimation: PanelAnimation =
    transition.from === 'primary' ? 'out-left' : 'out-right'
  const enteringAnimation: PanelAnimation =
    transition.to === 'secondary' ? 'in-right' : 'in-left'

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <PanelShell
        panel={transition.from}
        animation={exitingAnimation}
        exiting
        onAnimationEnd={handleExitAnimationEnd}
      >
        <PanelContent
          panel={transition.from}
          activeModule={activeModule}
          onEnterModule={handleEnterModule}
          onBack={handleBackToPrimary}
        />
      </PanelShell>
      <PanelShell panel={transition.to} animation={enteringAnimation} entering>
        <PanelContent
          panel={transition.to}
          activeModule={activeModule}
          onEnterModule={handleEnterModule}
          onBack={handleBackToPrimary}
        />
      </PanelShell>
    </div>
  )
}
