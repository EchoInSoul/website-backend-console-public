import { existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

/**
 * Vite's preview server does not automatically serve TanStack Start's SPA
 * shell for application routes. Fall back to the generated shell for paths
 * that are not real client files, while leaving API/server-function requests
 * and missing asset requests untouched.
 */
function spaShellPreviewFallback(): Plugin {
  return {
    name: 'spa-shell-preview-fallback',
    enforce: 'pre',
    configurePreviewServer(server) {
      // TanStack Start also uses Vite preview internally while prerendering
      // pages during `vite build`. Do not rewrite those build-time requests.
      if (process.env.TSS_PRERENDERING === 'true') {
        return
      }

      const clientRoot = resolve(
        server.config.root,
        server.config.build.outDir,
        'client',
      )

      server.middlewares.use((req, _res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          return next()
        }

        let requestUrl: URL
        let pathname: string

        try {
          requestUrl = new URL(req.url ?? '/', 'http://localhost')
          pathname = decodeURIComponent(requestUrl.pathname)
        } catch {
          return next()
        }

        if (
          pathname === '/api' ||
          pathname.startsWith('/api/') ||
          pathname === '/_serverFn' ||
          pathname.startsWith('/_serverFn/')
        ) {
          return next()
        }

        const candidate = resolve(clientRoot, `.${pathname}`)
        const insideClientRoot =
          candidate === clientRoot || candidate.startsWith(clientRoot + sep)

        if (
          insideClientRoot &&
          existsSync(candidate) &&
          statSync(candidate).isFile()
        ) {
          return next()
        }

        if (extname(pathname)) {
          return next()
        }

        req.url = `/_shell.html${requestUrl.search}`
        next()
      })
    },
  }
}

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    tailwindcss(),
    spaShellPreviewFallback(),
    tanstackStart({
      spa: {
        enabled: true,
      },
    }),
    viteReact(),
  ],
})

export default config
