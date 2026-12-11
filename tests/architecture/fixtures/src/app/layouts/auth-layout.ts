import { useLocale } from '#/integrations/i18n/use-locale'
import { useTheme } from '#/integrations/theme/use-theme'

export const AuthLayout = () => [useLocale, useTheme]
