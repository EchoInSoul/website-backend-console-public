import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

import { AppProviders } from '#/app/providers/app-providers'
import appCss from '../styles.css?url'
import type { RouterContext } from '#/integrations/query/router-context'

const THEME_INIT_SCRIPT = `(function () {
  try {
    var root = document.documentElement;
    var storedTheme = window.localStorage.getItem('console-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark =
      storedTheme === 'dark' ||
      ((storedTheme === null || storedTheme === 'system') && prefersDark);
    root.classList.remove('light', 'dark');
    root.classList.add(isDark ? 'dark' : 'light');
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute('content', isDark ? '#18171d' : '#fff');
    }
    var storedLocale = window.localStorage.getItem('console-locale');
    if (storedLocale === 'zh-CN' || storedLocale === 'en') {
      root.lang = storedLocale;
    }
  } catch (error) {}
})();`

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Console',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#fff" />
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <AppProviders>
          {children}
          {import.meta.env.MODE === 'development' && (
            <ReactQueryDevtools buttonPosition="bottom-right" />
          )}
        </AppProviders>
        {import.meta.env.MODE === 'development' && (
          <TanStackDevtools
            config={{
              position: 'bottom-right',
            }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        )}
        <Scripts />
      </body>
    </html>
  )
}
