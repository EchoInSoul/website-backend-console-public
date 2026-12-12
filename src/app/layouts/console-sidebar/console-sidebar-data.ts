import { MonitorSmartphone, UserRound, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type ConsoleSidebarTo =
  '/users' | '/account/profile' | '/account/sessions'

export type ConsoleSidebarChild = {
  id: string
  label: string
  icon: LucideIcon
  to: ConsoleSidebarTo
}

export type ConsoleSidebarItem = {
  id: string
  label: string
  icon: LucideIcon
  to: ConsoleSidebarTo
  children?: ConsoleSidebarChild[]
}

export const CONSOLE_SIDEBAR_ITEMS: ConsoleSidebarItem[] = [
  {
    id: 'account',
    label: 'layout.nav.account',
    icon: UserRound,
    to: '/account/profile',
    children: [
      {
        id: 'profile',
        label: 'layout.nav.profile',
        icon: UserRound,
        to: '/account/profile',
      },
      {
        id: 'sessions',
        label: 'layout.nav.sessions',
        icon: MonitorSmartphone,
        to: '/account/sessions',
      },
    ],
  },
  {
    id: 'users',
    label: 'layout.nav.users',
    icon: Users,
    to: '/users',
  },
]
