import { Link } from '@tanstack/react-router'
import { AuthLayout } from '#/app/layouts/auth-layout'
import { useLocaleText } from '#/hooks/use-locale-text'
import { RegisterForm } from '../components/register-form'

export function RegisterPage() {
  const { t } = useLocaleText()

  return (
    <AuthLayout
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
    </AuthLayout>
  )
}
