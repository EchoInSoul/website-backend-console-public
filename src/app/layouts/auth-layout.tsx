import type { ReactNode } from 'react'
import { Logo } from '#/assets/logo'
import { Card } from '#/components/ui/card'

type AuthLayoutProps = {
  children: ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col">
        <div className="mb-4 flex items-center justify-center gap-2">
          <Logo aria-hidden="true" />
          <span className="text-xl font-medium">Console</span>
        </div>
        <Card className="w-full rounded-[7px]">{children}</Card>
      </div>
    </main>
  )
}
