import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '#/components/ui/sidebar'
import { ConsoleSidebarFooter } from './console-sidebar/console-sidebar-footer'
import { ConsoleSidebarNav } from './console-sidebar/console-sidebar-nav'
import type { ReactNode } from 'react'

type ConsoleShellProps = {
  authorName: string
  authorAvatarUrl: string | null
  onProfile: () => void
  onLogout: () => void
  logoutPending: boolean
  children: ReactNode
}

export function ConsoleShell({
  authorName,
  authorAvatarUrl,
  onProfile,
  onLogout,
  logoutPending,
  children,
}: ConsoleShellProps) {
  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" variant="sidebar">
        <SidebarHeader className="relative h-[60px] select-none justify-center p-2 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border" />
        <SidebarContent className="select-none">
          <ConsoleSidebarNav />
        </SidebarContent>
        <ConsoleSidebarFooter
          authorName={authorName}
          authorAvatarUrl={authorAvatarUrl}
          onProfile={onProfile}
          onLogout={onLogout}
          logoutPending={logoutPending}
        />
      </Sidebar>
      <SidebarInset className="min-h-svh">
        <header className="relative z-50 h-[60px] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border">
          <div className="relative flex h-full items-center gap-3 px-4 py-3 sm:gap-4">
            <SidebarTrigger
              variant="ghost"
              draggable={false}
              className="max-md:scale-125 md:hidden"
            />
          </div>
        </header>
        <div className="flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
