import { button } from '#/components/ui/button'
import { loginSchema } from '#/features/auth/schemas/login-schema'
import { ProjectCard } from '#/features/projects'
import { useLocale } from '#/integrations/i18n/use-locale'
import { cn } from '#/lib/utils'

export const LoginForm = () => [button, loginSchema, ProjectCard, useLocale, cn]
