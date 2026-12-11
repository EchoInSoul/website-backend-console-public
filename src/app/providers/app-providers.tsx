import { LocaleProvider } from '#/integrations/i18n/locale-provider'
import { QueryProvider } from '#/integrations/query/query-provider'
import { ThemeProvider } from '#/integrations/theme/theme-provider'
import type { ReactNode } from 'react'

type AppProvidersProps = {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <QueryProvider>{children}</QueryProvider>
      </LocaleProvider>
    </ThemeProvider>
  )
}
