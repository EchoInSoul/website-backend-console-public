import { Link } from '@tanstack/react-router'
import { AuthLayout } from '#/app/layouts/auth-layout'
import { useLocaleText } from '#/hooks/use-locale-text'
import { LoginForm } from '../components/login-form'

export function LoginPage() {
  const { t } = useLocaleText()

  return (
    <AuthLayout
      title={t('auth.login.title')}
      footer={
        <>
          {t('auth.login.noAccount')}{' '}
          <Link
            to="/register"
            className="text-primary underline-offset-4 hover:underline"
          >
            {t('auth.login.registerNow')}
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  )
}
