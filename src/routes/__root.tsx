import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import { QueryProvider } from '#/integrations/query/query-provider'
import { LocaleProvider } from '#/providers/locale-provider'
import { ThemeProvider } from '#/providers/theme-provider'
import appCss from '../styles.css?url'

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

export const Route = createRootRoute({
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
        <ThemeProvider>
          <LocaleProvider>
            <QueryProvider>{children}</QueryProvider>
          </LocaleProvider>
        </ThemeProvider>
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
        <Scripts />
      </body>
    </html>
  )
}
