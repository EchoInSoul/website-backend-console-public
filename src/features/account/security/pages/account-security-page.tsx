import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import {
  SettingsCard,
  SettingsCardContent,
  SettingsGroup,
  SettingsPageHeader,
  SettingsRow,
  SettingsRowActions,
  SettingsRowContent,
  SettingsRowDescription,
  SettingsRowTitle,
} from '#/components/ui/settings'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#/components/ui/tooltip'
import { currentUserQueryOptions } from '#/features/auth'
import { ChangeEmailDialog } from '../components/change-email-dialog'
import { ChangePasswordDialog } from '../components/change-password-dialog'

export function AccountSecurityPage() {
  const { t } = useTranslation()
  const [changeEmailOpen, setChangeEmailOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const userQuery = useQuery({
    ...currentUserQueryOptions,
    staleTime: 30_000,
  })
  const user = userQuery.isSuccess ? userQuery.data : null
  const displayEmail = user
    ? user.email
    : userQuery.isPending
      ? t('account.security.loading')
      : t('account.security.unavailable')

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6">
      <SettingsPageHeader title={t('account.security.title')} />

      <SettingsGroup title={t('account.security.groupTitle')}>
        <SettingsCard>
          <SettingsCardContent>
            <SettingsRow>
              <SettingsRowContent>
                <SettingsRowTitle>
                  {t('account.security.fields.email')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.security.fields.emailDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <div className="flex items-center gap-2">
                  <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                    {displayEmail}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={t('account.security.actions.editEmail')}
                        onClick={() => setChangeEmailOpen(true)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {t('account.security.actions.editEmail')}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowContent>
                <SettingsRowTitle>
                  {t('account.security.fields.password')}
                </SettingsRowTitle>
                <SettingsRowDescription>
                  {t('account.security.fields.passwordDescription')}
                </SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <div className="flex items-center gap-2">
                  <span className="text-xs whitespace-nowrap text-muted-foreground sm:text-right sm:text-sm">
                    {t('account.security.actions.changePassword')}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={t(
                          'account.security.actions.changePassword',
                        )}
                        onClick={() => setChangePasswordOpen(true)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {t('account.security.actions.changePassword')}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </SettingsRowActions>
            </SettingsRow>
          </SettingsCardContent>
        </SettingsCard>
      </SettingsGroup>

      <ChangeEmailDialog
        open={changeEmailOpen}
        onOpenChange={setChangeEmailOpen}
      />
      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />
    </div>
  )
}
