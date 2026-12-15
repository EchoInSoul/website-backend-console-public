import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { renderRouterTestApp } from '#/test/router-test-utils'
import type { AxiosAdapter } from 'axios'
import type { Session } from '#/integrations/api/generated/model'

type RouterTestApp = Awaited<ReturnType<typeof renderRouterTestApp>>

type SessionListRequestParams = {
  page?: number
  sortBy?: string
  sortOrder?: string
}

let app: RouterTestApp | null = null

afterEach(async () => {
  await app?.cleanup()
  app = null
})

const session: Session = {
  id: 'session-remote',
  isCurrent: false,
  createdAt: 1_700_000_000,
  lastActivityAt: 1_700_000_300,
  expiresAt: 1_700_086_400,
  ipAddress: '203.0.113.42',
  userAgent: 'Mozilla/5.0 (Macintosh) Chrome/131.0',
  device: 'MacBook Pro',
  deviceType: 'desktop',
  browser: 'Chrome',
  os: 'macOS',
  location: null,
}

function createSessionAdapter(
  requests: SessionListRequestParams[],
  options: { readonly includeItemsForPage?: number } = {},
) {
  return (base: AxiosAdapter): AxiosAdapter =>
    async (config) => {
      if ((config.url ?? '').endsWith('/api/v1/user/me/sessions')) {
        const params = (config.params ?? {}) as SessionListRequestParams
        requests.push({ ...params })
        const page = typeof params.page === 'number' ? params.page : 1
        const total = 23
        const totalPages = 2

        return {
          config,
          data: {
            data: {
              items:
                page <= totalPages || page === options.includeItemsForPage
                  ? [session]
                  : [],
              total,
              page,
              pageSize: 20,
              totalPages,
            },
          },
          headers: {},
          status: 200,
          statusText: 'OK',
        }
      }

      return base(config)
    }
}

describe('Account sessions route integration', () => {
  it('restores pagination and sorting from URL search params on initial load', async () => {
    const requests: SessionListRequestParams[] = []

    app = await renderRouterTestApp(
      '/account/sessions?page=2&sortBy=lastActivityAt&sortOrder=asc',
      { role: 'admin', wrapAdapter: createSessionAdapter(requests) },
    )

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()
    expect(requests).toContainEqual({
      page: 2,
      sortBy: 'lastActivityAt',
      sortOrder: 'asc',
    })
    expect(screen.getByText('第 2 / 2 页，共 23 个会话')).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: /最后活跃/ }),
    ).toHaveAttribute('aria-sort', 'ascending')
  })

  it('falls back to valid defaults for invalid search params', async () => {
    const requests: SessionListRequestParams[] = []

    app = await renderRouterTestApp(
      '/account/sessions?page=0&sortBy=invalid&sortOrder=sideways',
      { role: 'admin', wrapAdapter: createSessionAdapter(requests) },
    )

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()
    expect(requests.at(-1)).toEqual({
      page: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    })
    await waitFor(() => {
      // Invalid values normalize to the defaults, which the search
      // middleware then strips from the serialized URL.
      expect(app?.router.state.location.search).toEqual({})
      expect(app?.router.state.location.searchStr).not.toContain('page=0')
      expect(app?.router.state.location.searchStr).not.toContain('invalid')
    })
  })

  it('preserves valid page numbers without a frontend upper bound', async () => {
    const requests: SessionListRequestParams[] = []

    app = await renderRouterTestApp('/account/sessions?page=999', {
      role: 'admin',
      wrapAdapter: createSessionAdapter(requests, {
        includeItemsForPage: 999,
      }),
    })

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 999,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      }),
    )
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({ page: 999 }),
    )
  })

  it('keeps URL, table state and requests consistent across pagination, sorting and history', async () => {
    const requests: SessionListRequestParams[] = []
    const userEventSetup = userEvent.setup()

    app = await renderRouterTestApp('/account/sessions', {
      role: 'admin',
      wrapAdapter: createSessionAdapter(requests),
    })

    expect(await screen.findByText('MacBook Pro')).toBeInTheDocument()
    await waitFor(() => expect(requests.length).toBeGreaterThan(0))

    await userEventSetup.click(screen.getByRole('button', { name: '下一页' }))

    await waitFor(() =>
      expect(app?.router.state.location.search).toMatchObject({ page: 2 }),
    )
    await waitFor(() =>
      expect(requests.at(-1)).toMatchObject({
        page: 2,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      }),
    )

    await userEventSetup.click(screen.getByRole('button', { name: '最后活跃' }))
    await userEventSetup.click(
      await screen.findByRole('menuitem', { name: '降序' }),
    )

    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({
        sortBy: 'lastActivityAt',
      }),
    )
    await waitFor(() =>
      expect(requests.at(-1)).toMatchObject({
        page: 1,
        sortBy: 'lastActivityAt',
        sortOrder: 'desc',
      }),
    )

    app.history.back()

    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({ page: 2 }),
    )
    await waitFor(() =>
      expect(requests.at(-1)).toMatchObject({
        page: 2,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      }),
    )

    app.history.forward()

    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({
        sortBy: 'lastActivityAt',
      }),
    )
    await waitFor(() =>
      expect(requests.at(-1)).toMatchObject({
        page: 1,
        sortBy: 'lastActivityAt',
        sortOrder: 'desc',
      }),
    )
  })
})
