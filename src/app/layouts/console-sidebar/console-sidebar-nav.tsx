import { useEffect, useRef, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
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
const ACCOUNT_MODULE =
  CONSOLE_SIDEBAR_ITEMS.find((item) => item.id === 'account') ?? null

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
  pathname: string
  isAccountActive: boolean
}

function PanelContent({
  panel,
  activeModule,
  onEnterModule,
  onBack,
  pathname,
  isAccountActive,
}: PanelContentProps) {
  if (panel === 'secondary') {
    if (!activeModule?.children) {
      return null
    }

    return (
      <SecondaryNavPanel
        module={activeModule}
        onBack={onBack}
        pathname={pathname}
      />
    )
  }

  return (
    <PrimaryNavPanel
      items={CONSOLE_SIDEBAR_ITEMS}
      onEnterModule={onEnterModule}
      pathname={pathname}
      isAccountActive={isAccountActive}
    />
  )
}

type PrimaryNavPanelProps = {
  items: ConsoleSidebarItem[]
  onEnterModule: (item: ConsoleSidebarItem) => void
  pathname: string
  isAccountActive: boolean
  collapsed?: boolean
}

function PrimaryNavPanel({
  items,
  onEnterModule,
  pathname,
  isAccountActive,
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
                asChild
                isActive={isAccountActive}
                tooltip={t(item.label)}
                aria-label={t(item.label)}
                className={buttonClassName}
              >
                <Link
                  to={item.to}
                  draggable={false}
                  onClick={() => onEnterModule(item)}
                >
                  <item.icon aria-hidden="true" />
                  <span>{t(item.label)}</span>
                  {!collapsed && (
                    <ChevronRight className="ms-auto" aria-hidden="true" />
                  )}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        }

        return (
          <SidebarMenuItem key={item.id}>
            <SidebarMenuButton
              asChild
              isActive={pathname === item.to}
              tooltip={t(item.label)}
              aria-label={t(item.label)}
              className={buttonClassName}
            >
              <Link to={item.to} draggable={false}>
                <item.icon aria-hidden="true" />
                <span>{t(item.label)}</span>
              </Link>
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
  pathname: string
}

function SecondaryNavPanel({
  module,
  onBack,
  pathname,
}: SecondaryNavPanelProps) {
  const { t } = useTranslation()

  return (
    <div>
      <div className="px-2 pt-2">
        <button
          type="button"
          draggable={false}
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
            <SidebarMenuButton
              asChild
              isActive={pathname === child.to}
              tooltip={t(child.label)}
              aria-label={t(child.label)}
            >
              <Link to={child.to} draggable={false}>
                <child.icon aria-hidden="true" />
                <span>{t(child.label)}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </div>
  )
}

export function ConsoleSidebarNav() {
  const { state, isMobile, setOpen } = useSidebar()
  const pathname = useRouterState({
    select: (routerState) => routerState.location.pathname,
  })
  const initialAccountPanel =
    ACCOUNT_MODULE !== null && pathname.startsWith('/account/')
  const isAccountRoute = pathname.startsWith('/account/')
  const [panel, setPanel] = useState<PanelKind>(
    initialAccountPanel ? 'secondary' : 'primary',
  )
  const [transition, setTransition] = useState<PanelTransition | null>(null)
  const activeModule =
    panel === 'secondary' || transition?.from === 'secondary'
      ? ACCOUNT_MODULE
      : null
  const panelRef = useRef<PanelKind>(
    initialAccountPanel ? 'secondary' : 'primary',
  )
  const pendingTargetRef = useRef<PanelKind | null>(null)
  const transitionIdRef = useRef(0)
  const transitionTargetRef = useRef<PanelKind | null>(null)
  const transitionTimerRef = useRef<number | null>(null)
  const isTransitioningRef = useRef(false)
  const lastObservedPathnameRef = useRef(pathname)
  const manuallyDismissedPathRef = useRef<string | null>(null)
  const requestPanelRef = useRef<(next: PanelKind) => void>(() => {})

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

    clearTransitionTimer()
    transitionTargetRef.current = null
    isTransitioningRef.current = false
    setTransition(null)

    processPendingPanel()
  }

  function processPendingPanel() {
    if (isTransitioningRef.current) {
      return
    }

    const next = pendingTargetRef.current

    if (next === null) {
      return
    }

    pendingTargetRef.current = null

    if (next === panelRef.current) {
      return
    }

    applyPanel(next)
  }

  function applyPanel(next: PanelKind) {
    if (prefersReducedMotion()) {
      panelRef.current = next
      setPanel(next)
      processPendingPanel()
      return
    }

    const id = ++transitionIdRef.current
    isTransitioningRef.current = true
    transitionTargetRef.current = next
    setTransition({ id, from: panelRef.current, to: next })
    panelRef.current = next
    setPanel(next)
    transitionTimerRef.current = window.setTimeout(
      () => finalizeTransition(id),
      PANEL_ANIMATION_MS + PANEL_CLEANUP_DELAY_MS,
    )
  }

  function requestPanel(next: PanelKind) {
    pendingTargetRef.current = next
    processPendingPanel()
  }

  useEffect(() => {
    requestPanelRef.current = requestPanel
  })

  useEffect(() => {
    return () => {
      clearTransitionTimer()
    }
  }, [])

  useEffect(() => {
    if (lastObservedPathnameRef.current === pathname) {
      return
    }

    lastObservedPathnameRef.current = pathname

    if (manuallyDismissedPathRef.current === pathname) {
      return
    }

    manuallyDismissedPathRef.current = null

    if (pathname.startsWith('/account/')) {
      if (ACCOUNT_MODULE) {
        requestPanelRef.current('secondary')
      }
    } else {
      requestPanelRef.current('primary')
    }
  }, [pathname])

  function handleEnterModule(item: ConsoleSidebarItem) {
    if (!item.children) {
      return
    }

    manuallyDismissedPathRef.current = null

    if (state === 'collapsed' && !isMobile) {
      setOpen(true)
    }

    requestPanel('secondary')
  }

  function handleBackToPrimary() {
    manuallyDismissedPathRef.current = pathname
    requestPanel('primary')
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
            pathname={pathname}
            isAccountActive={isAccountRoute}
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
            pathname={pathname}
            isAccountActive={panel === 'primary' && isAccountRoute}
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
          pathname={pathname}
          isAccountActive={panel === 'primary' && isAccountRoute}
        />
      </PanelShell>
      <PanelShell panel={transition.to} animation={enteringAnimation} entering>
        <PanelContent
          panel={transition.to}
          activeModule={activeModule}
          onEnterModule={handleEnterModule}
          onBack={handleBackToPrimary}
          pathname={pathname}
          isAccountActive={panel === 'primary' && isAccountRoute}
        />
      </PanelShell>
    </div>
  )
}
