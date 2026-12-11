import { Logo } from '#/assets/logo'
import { Card } from '#/components/ui/card'
import { LocaleToggle } from './locale-toggle'
import { ThemeToggle } from './theme-toggle'
import type { ReactNode } from 'react'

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
        <Card className="relative w-full rounded-[7px]">
          <div className="absolute right-4 top-4 z-10 flex items-center gap-1">
            <LocaleToggle />
            <ThemeToggle />
          </div>
          {children}
        </Card>
      </div>
    </main>
  )
}
