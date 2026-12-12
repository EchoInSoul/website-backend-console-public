import { MonitorSmartphone, UserRound, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type ConsoleSidebarChild = {
  id: string
  label: string
  icon: LucideIcon
}

export type ConsoleSidebarItem = {
  id: string
  label: string
  icon: LucideIcon
  children?: ConsoleSidebarChild[]
}

export const CONSOLE_SIDEBAR_ITEMS: ConsoleSidebarItem[] = [
  {
    id: 'account',
    label: 'layout.nav.account',
    icon: UserRound,
    children: [
      {
        id: 'profile',
        label: 'layout.nav.profile',
        icon: UserRound,
      },
      {
        id: 'sessions',
        label: 'layout.nav.sessions',
        icon: MonitorSmartphone,
      },
    ],
  },
  {
    id: 'users',
    label: 'layout.nav.users',
    icon: Users,
  },
]
