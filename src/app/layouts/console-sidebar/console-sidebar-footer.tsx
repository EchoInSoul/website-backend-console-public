import {
  Languages,
  Laptop,
  LogOut,
  Moon,
  Palette,
  Sun,
  User,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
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
import { i18n } from '#/integrations/i18n/i18n'
import { useLocale } from '#/integrations/i18n/use-locale'
import { useTheme } from '#/integrations/theme/use-theme'
import type { Locale } from '#/integrations/i18n/i18n'
import type { Theme } from '#/integrations/theme/use-theme'

const THEME_OPTIONS = [
  { value: 'light', label: 'common.theme.light', Icon: Sun },
  { value: 'dark', label: 'common.theme.dark', Icon: Moon },
  { value: 'system', label: 'common.theme.system', Icon: Laptop },
] as const

const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: 'common.language.zhCN' },
  { value: 'en', label: 'common.language.en' },
] as const

type ConsoleSidebarFooterProps = {
  authorName: string
  authorAvatarUrl: string | null
  onProfile: () => void
  onLogout: () => void
  logoutPending: boolean
}

function keepMenuOpen(event: Event) {
  event.preventDefault()
}

function isTheme(value: string): value is Theme {
  return THEME_OPTIONS.some((option) => option.value === value)
}

function isLocale(value: string): value is Locale {
  return LANGUAGE_OPTIONS.some((option) => option.value === value)
}

export function ConsoleSidebarFooter({
  authorName,
  authorAvatarUrl,
  onProfile,
  onLogout,
  logoutPending,
}: ConsoleSidebarFooterProps) {
  const { t } = useTranslation()
  const { locale, setLocale } = useLocale()
  const { theme, setTheme } = useTheme()

  async function handleLocaleChange(nextLocale: string) {
    if (!isLocale(nextLocale) || nextLocale === locale) {
      return
    }

    try {
      await setLocale(nextLocale)
    } catch {
      toast.info(i18n.t('common.language.switchFailed'))
      return
    }

    toast.info(
      i18n.t('common.language.switchedTo', {
        language: i18n.t(
          nextLocale === 'zh-CN'
            ? 'common.language.zhCN'
            : 'common.language.en',
        ),
      }),
    )
  }

  function handleThemeChange(nextTheme: string) {
    if (!isTheme(nextTheme) || nextTheme === theme) {
      return
    }

    setTheme(nextTheme)
    toast.info(
      t('common.theme.switchedTo', {
        theme: t(`common.theme.${nextTheme}`),
      }),
    )
  }

  return (
    <SidebarFooter className="mt-auto h-[60px] select-none border-t p-2">
      <div className="flex h-full items-center gap-1 group-data-[collapsible=icon]:justify-center">
        <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    draggable={false}
                    tooltip={authorName}
                    aria-label={t('layout.author.openMenu')}
                    className="h-11 px-2 py-1.5 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  >
                    <Avatar className="size-8 rounded-full" aria-hidden="true">
                      {authorAvatarUrl ? (
                        <AvatarImage
                          src={authorAvatarUrl}
                          alt=""
                          draggable={false}
                        />
                      ) : null}
                      <AvatarFallback className="rounded-full bg-sidebar-accent text-sidebar-accent-foreground">
                        <UserRound aria-hidden="true" className="size-5" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-start text-sm leading-tight">
                      <span className="truncate font-medium">{authorName}</span>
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
                      <DropdownMenuRadioGroup
                        value={theme}
                        onValueChange={handleThemeChange}
                      >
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
                      <DropdownMenuRadioGroup
                        value={locale}
                        onValueChange={(value) =>
                          void handleLocaleChange(value)
                        }
                      >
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

                  <DropdownMenuItem
                    className="rounded-[7px] px-3 py-2.5"
                    onSelect={() => onProfile()}
                  >
                    <User className="text-foreground" aria-hidden="true" />
                    <span>{t('layout.author.profile')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="rounded-[7px] px-3 py-2.5"
                    disabled={logoutPending}
                    onSelect={() => onLogout()}
                  >
                    <LogOut className="text-foreground" aria-hidden="true" />
                    <span>
                      {logoutPending
                        ? t('auth.logout.pending')
                        : t('layout.author.logout')}
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>

        <SidebarTrigger
          variant="ghost"
          draggable={false}
          className="size-11 shrink-0"
        />
      </div>
    </SidebarFooter>
  )
}
