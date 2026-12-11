import { CardContent, CardHeader } from '#/components/ui/card'
import type { ReactNode } from 'react'

type AuthPageProps = {
  title: string
  children: ReactNode
  footer: ReactNode
}

export function AuthPage({ title, children, footer }: AuthPageProps) {
  return (
    <>
      <CardHeader>
        <h1 className="text-2xl font-semibold leading-none">{title}</h1>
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
