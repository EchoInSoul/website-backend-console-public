import type { ReactNode } from 'react'
import { LocaleToggle } from '#/components/shared/locale-toggle'
import { ThemeToggle } from '#/components/shared/theme-toggle'
import { CardContent, CardHeader, CardTitle } from '#/components/ui/card'

type AuthPageProps = {
  title: string
  children: ReactNode
  footer: ReactNode
}

export function AuthPage({ title, children, footer }: AuthPageProps) {
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-2xl">{title}</CardTitle>
        <div className="flex items-center gap-1">
          <LocaleToggle />
          <ThemeToggle />
        </div>
      </CardHeader>
      <CardContent>
        {children}
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {footer}
        </p>
      </CardContent>
    </>
  )
}
