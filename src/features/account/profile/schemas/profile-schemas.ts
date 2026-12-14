import { createUserNicknameSchema } from '#/lib/validation/user-nickname'
import type { TFunction } from 'i18next'

export function createProfileNicknameSchema(t: TFunction) {
  return createUserNicknameSchema({
    missing: t('account.profile.nickname.missing'),
    invalid: t('account.profile.nickname.invalid'),
  })
}
