import type { ReactNode } from 'react'
import { Logo } from '#/assets/logo'
import { LocaleToggle } from '#/components/shared/locale-toggle'
import { ThemeToggle } from '#/components/shared/theme-toggle'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'

type AuthLayoutProps = {
  title: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({ title, children, footer }: AuthLayoutProps) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <h1 className="sr-only">{title}</h1>
      <div className="flex w-full max-w-sm flex-col">
        <div className="mb-4 flex items-center justify-center gap-2">
          <Logo aria-hidden="true" />
          <span className="text-xl font-medium">Console</span>
        </div>
        <Card className="w-full rounded-[7px]">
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
        </Card>
      </div>
    </main>
  )
}
