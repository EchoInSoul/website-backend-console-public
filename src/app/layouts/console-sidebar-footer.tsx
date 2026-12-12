import {
  Languages,
  Laptop,
  LogOut,
  Moon,
  Palette,
  Sun,
  User,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Avatar, AvatarFallback } from '#/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import {
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from '#/components/ui/sidebar'

const THEME_OPTIONS = [
  { value: 'light', label: 'common.theme.light', Icon: Sun },
  { value: 'dark', label: 'common.theme.dark', Icon: Moon },
  { value: 'system', label: 'common.theme.system', Icon: Laptop },
] as const

const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: 'common.language.zhCN' },
  { value: 'en', label: 'common.language.en' },
] as const

function keepMenuOpen(event: Event) {
  event.preventDefault()
}

export function ConsoleSidebarFooter() {
  const { t } = useTranslation()
  const displayName = t('layout.author.placeholderName')

  return (
    <SidebarFooter className="mt-auto h-[60px] border-t p-2">
      <div className="flex h-full items-center gap-1 group-data-[collapsible=icon]:justify-center">
        <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    tooltip={displayName}
                    aria-label={t('layout.author.openMenu')}
                    className="h-11 px-2 py-1.5 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  >
                    <Avatar className="size-8 rounded-full" aria-hidden="true">
                      <AvatarFallback className="rounded-full bg-sidebar-accent text-sidebar-accent-foreground">
                        {t('layout.author.avatarFallback')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-start text-sm leading-tight">
                      <span className="truncate font-medium">
                        {displayName}
                      </span>
                    </div>
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align="start"
                  sideOffset={12}
                  className="flex w-60 flex-col gap-1 rounded-[7px] p-2"
                >
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="flex items-center gap-2 rounded-[7px] px-3 py-2.5">
                      <Palette className="size-4" aria-hidden="true" />
                      <span>{t('layout.author.theme')}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent
                      sideOffset={12}
                      className="flex w-52 flex-col gap-1 rounded-[7px] p-2"
                    >
                      <DropdownMenuRadioGroup value="system">
                        {THEME_OPTIONS.map(({ value, label, Icon }) => (
                          <DropdownMenuRadioItem
                            key={value}
                            value={value}
                            onSelect={keepMenuOpen}
                            className="rounded-[7px] py-2.5 pe-3"
                          >
                            <Icon aria-hidden="true" />
                            <span>{t(label)}</span>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>

                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="flex items-center gap-2 rounded-[7px] px-3 py-2.5">
                      <Languages className="size-4" aria-hidden="true" />
                      <span>{t('layout.author.language')}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent
                      sideOffset={12}
                      className="flex w-52 flex-col gap-1 rounded-[7px] p-2"
                    >
                      <DropdownMenuRadioGroup value="zh-CN">
                        {LANGUAGE_OPTIONS.map(({ value, label }) => (
                          <DropdownMenuRadioItem
                            key={value}
                            value={value}
                            onSelect={keepMenuOpen}
                            className="rounded-[7px] py-2.5 pe-3"
                          >
                            <span>{t(label)}</span>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>

                  <DropdownMenuSeparator className="mx-2 my-0" />

                  <DropdownMenuItem className="rounded-[7px] px-3 py-2.5">
                    <User className="text-foreground" aria-hidden="true" />
                    <span>{t('layout.author.profile')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="rounded-[7px] px-3 py-2.5">
                    <LogOut className="text-foreground" aria-hidden="true" />
                    <span>{t('layout.author.logout')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>

        <SidebarTrigger variant="ghost" className="size-11 shrink-0" />
      </div>
    </SidebarFooter>
  )
}
