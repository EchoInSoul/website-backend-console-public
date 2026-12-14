import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderRouterTestApp } from '#/test/router-test-utils'

type RouterTestApp = Awaited<ReturnType<typeof renderRouterTestApp>>

let app: RouterTestApp | null = null

afterEach(async () => {
  await app?.cleanup()
  app = null
})

describe('authenticated placeholder routes', () => {
  it('registers /, /users, /account/profile, /account/security and /account/sessions', async () => {
    app = await renderRouterTestApp('/', { role: 'admin' })

    await waitFor(() => {
      expect(app?.router.state.location.pathname).toBe('/')
    })

    const paths = [
      '/users',
      '/account/profile',
      '/account/security',
      '/account/sessions',
    ] as const

    for (const path of paths) {
      await app.router.navigate({ to: path })
      await waitFor(() => {
        expect(app?.router.state.location.pathname).toBe(path)
      })
    }

    // Default-valued sessions search params are validated internally but
    // stripped from the serialized URL.
    expect(app.router.state.location.searchStr).toBe('')
  })
})
