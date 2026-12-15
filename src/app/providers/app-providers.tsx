import { Toaster } from '#/components/ui/sonner'
import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { QueryProvider } from '#/integrations/query/query-provider'
import { ThemeProvider } from '#/integrations/theme/theme-provider'
import { useTheme } from '#/integrations/theme/use-theme'
import { AuthSessionBridge } from './auth-session-bridge'
import type { ReactNode } from 'react'

type AppProvidersProps = {
  children: ReactNode
}

function AppToaster() {
  const { resolvedTheme } = useTheme()

  return (
    <Toaster
      theme={resolvedTheme}
      position="top-right"
      expand
      visibleToasts={5}
    />
  )
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <QueryProvider>
          <AuthSessionBridge />
          {children}
          <AppToaster />
        </QueryProvider>
      </LocaleProvider>
    </ThemeProvider>
  )
}
