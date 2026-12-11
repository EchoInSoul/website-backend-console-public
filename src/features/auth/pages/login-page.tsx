import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AuthPage } from '../components/auth-page'
import { LoginForm } from '../components/login-form'

export function LoginPage() {
  const { t } = useTranslation()

  return (
    <AuthPage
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
    </AuthPage>
  )
}
