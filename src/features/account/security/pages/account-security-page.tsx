import { useState } from 'react'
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
import { ChangeEmailDialog } from '../components/change-email-dialog'
import { ChangePasswordDialog } from '../components/change-password-dialog'

export function AccountSecurityPage() {
  const [changeEmailOpen, setChangeEmailOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6">
      <SettingsPageHeader title="账户安全" left={null} />

      <SettingsGroup
        className="mt-14"
        title={<span className="text-lg font-medium">账户凭据</span>}
      >
        <SettingsCard>
          <SettingsCardContent>
            <SettingsRow>
              <SettingsRowContent>
                <SettingsRowTitle>邮箱地址</SettingsRowTitle>
                <SettingsRowDescription>更改邮箱地址。</SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setChangeEmailOpen(true)}
                >
                  更改邮箱
                </Button>
              </SettingsRowActions>
            </SettingsRow>

            <SettingsRow>
              <SettingsRowContent>
                <SettingsRowTitle>登录密码</SettingsRowTitle>
                <SettingsRowDescription>更改登录密码。</SettingsRowDescription>
              </SettingsRowContent>
              <SettingsRowActions>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setChangePasswordOpen(true)}
                >
                  更改密码
                </Button>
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
