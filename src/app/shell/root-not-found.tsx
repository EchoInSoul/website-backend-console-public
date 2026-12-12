import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'

type RouteErrorMessageProps = {
  title: string
  description: string
  action: ReactNode
}

function RouteErrorMessage({
  title,
  description,
  action,
}: RouteErrorMessageProps) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{description}</p>
        <div className="mt-6">{action}</div>
      </div>
    </main>
  )
}

export function RootNotFoundComponent() {
  const { t } = useTranslation()

  return (
    <RouteErrorMessage
      title={t('common.notFoundTitle')}
      description={t('common.notFoundDescription')}
      action={
        <Link
          className="inline-flex rounded-[7px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          to="/"
        >
          {t('common.backHome')}
        </Link>
      }
    />
  )
}
