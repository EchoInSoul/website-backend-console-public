import { UserRound, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '#/components/ui/sidebar'

const NAV_ITEMS = [
  { id: 'account', label: 'layout.nav.account', Icon: UserRound },
  { id: 'users', label: 'layout.nav.users', Icon: Users },
] as const

export function ConsoleSidebarNav() {
  const { t } = useTranslation()

  return (
    <SidebarMenu className="p-2 group-data-[collapsible=icon]:items-center">
      {NAV_ITEMS.map(({ id, label, Icon }) => (
        <SidebarMenuItem key={id}>
          <SidebarMenuButton type="button" tooltip={t(label)}>
            <Icon aria-hidden="true" />
            <span>{t(label)}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}
