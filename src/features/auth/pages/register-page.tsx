import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AuthPage } from '../components/auth-page'
import { RegisterForm } from '../components/register-form'

export function RegisterPage() {
  const { t } = useTranslation()

  return (
    <AuthPage
      title={t('auth.register.title')}
      footer={
        <>
          {t('auth.register.hasAccount')}{' '}
          <Link
            to="/login"
            className="text-primary underline-offset-4 hover:underline"
          >
            {t('auth.register.loginNow')}
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthPage>
  )
}
