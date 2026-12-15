import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { renderRouterTestApp } from '#/test/router-test-utils'
import type { AxiosAdapter, AxiosResponse } from 'axios'
import type { User } from '#/integrations/api/generated/model'

type RouterTestApp = Awaited<ReturnType<typeof renderRouterTestApp>>

type ListParams = {
  page?: number
  pageSize?: number
  search?: string
  status?: string
}

let app: RouterTestApp | null = null

afterEach(async () => {
  await app?.cleanup()
  app = null
})

const user: User = {
  id: 'user-2',
  username: 'neo',
  email: 'neo@example.com',
  nickname: 'Neo',
  avatar: null,
  role: 'user',
  status: 'active',
  createdAt: 1_700_000_000,
  updatedAt: 1_700_000_100,
}

function okResponse(
  config: Parameters<AxiosAdapter>[0],
  data: unknown,
): AxiosResponse {
  return {
    config,
    data,
    headers: {},
    status: 200,
    statusText: 'OK',
  }
}

function errorResponse(
  config: Parameters<AxiosAdapter>[0],
  status: number,
  code: string,
) {
  return new AxiosError(code, 'ERR_BAD_REQUEST', config, undefined, {
    config,
    data: { error: { code, message: code } },
    headers: {},
    status,
    statusText: String(status),
  })
}

function createUsersAdapter(
  requests: ListParams[],
  options: { readonly outOfRangeOnPage2?: boolean } = {},
) {
  return (base: AxiosAdapter): AxiosAdapter =>
    async (config) => {
      if (
        (config.method ?? 'get').toLowerCase() === 'get' &&
        (config.url ?? '').endsWith('/api/v1/admin/users')
      ) {
        const params = (config.params ?? {}) as ListParams
        const normalizedParams: ListParams = { ...params }
        requests.push(normalizedParams)

        if (options.outOfRangeOnPage2 && params.page === 2) {
          throw errorResponse(config, 400, 'PAGINATION_OUT_OF_RANGE')
        }

        return okResponse(config, {
          data: {
            items: [user],
            total: 23,
            page: params.page ?? 1,
            pageSize: 20,
            totalPages: 2,
          },
        })
      }

      return base(config)
    }
}

describe('Users route integration', () => {
  it('restores search, status and pagination from URL params', async () => {
    const requests: ListParams[] = []

    app = await renderRouterTestApp('/users?page=2&search=neo&status=banned', {
      role: 'admin',
      wrapAdapter: createUsersAdapter(requests),
    })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 2,
        pageSize: 20,
        search: 'neo',
        status: 'banned',
      }),
    )
  })

  it('falls back to defaults, ignores pageSize and canonicalizes the URL', async () => {
    const requests: ListParams[] = []

    app = await renderRouterTestApp(
      '/users?page=0&search=%20%20&status=invalid&pageSize=50&unknown=1',
      {
        role: 'admin',
        wrapAdapter: createUsersAdapter(requests),
      },
    )

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 1,
        pageSize: 20,
      }),
    )
    await waitFor(() => {
      expect(app?.router.state.location.search).toEqual({})
      expect(app?.router.state.location.searchStr).not.toContain('page=0')
      expect(app?.router.state.location.searchStr).not.toContain('pageSize')
      expect(app?.router.state.location.searchStr).not.toContain('unknown')
    })
  })

  it('preserves valid page numbers without a frontend upper bound', async () => {
    const requests: ListParams[] = []

    app = await renderRouterTestApp('/users?page=999', {
      role: 'admin',
      wrapAdapter: createUsersAdapter(requests),
    })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 999,
        pageSize: 20,
      }),
    )
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({ page: 999 }),
    )
  })

  it('rejects search values exceeding the backend string length limit', async () => {
    const requests: ListParams[] = []
    const longSearch = encodeURIComponent('😀'.repeat(60))

    app = await renderRouterTestApp(`/users?search=${longSearch}`, {
      role: 'admin',
      wrapAdapter: createUsersAdapter(requests),
    })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 1,
        pageSize: 20,
      }),
    )
    await waitFor(() => {
      expect(app?.router.state.location.search).toEqual({})
    })
  })

  it('keeps the search input focused across debounced navigation and history', async () => {
    const requests: ListParams[] = []
    const userEventSetup = userEvent.setup()

    app = await renderRouterTestApp('/users', {
      role: 'admin',
      wrapAdapter: createUsersAdapter(requests),
    })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    const searchInput = screen.getByRole('searchbox', { name: '搜索用户' })

    await userEventSetup.type(searchInput, 'ne')
    await waitFor(
      () => expect(app?.router.state.location.search).toEqual({ search: 'ne' }),
      { timeout: 1500 },
    )
    expect(searchInput).toHaveFocus()

    await userEventSetup.type(searchInput, 'o')
    await waitFor(
      () =>
        expect(app?.router.state.location.search).toEqual({ search: 'neo' }),
      { timeout: 1500 },
    )
    expect(searchInput).toHaveValue('neo')
    expect(searchInput).toHaveFocus()

    app.history.back()
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({ search: 'ne' }),
    )
    await waitFor(() => expect(searchInput).toHaveValue('ne'))
    expect(searchInput).toHaveFocus()
  })

  it('keeps search, status, page and history consistent', async () => {
    const requests: ListParams[] = []
    const userEventSetup = userEvent.setup()

    app = await renderRouterTestApp('/users', {
      role: 'admin',
      wrapAdapter: createUsersAdapter(requests),
    })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()

    await userEventSetup.type(
      screen.getByRole('searchbox', { name: '搜索用户' }),
      'neo',
    )

    await waitFor(
      () =>
        expect(requests.at(-1)).toEqual({
          page: 1,
          pageSize: 20,
          search: 'neo',
        }),
      { timeout: 1500 },
    )
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({ search: 'neo' }),
    )

    await userEventSetup.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 2,
        pageSize: 20,
        search: 'neo',
      }),
    )
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({
        search: 'neo',
        page: 2,
      }),
    )

    await userEventSetup.click(
      screen.getByRole('combobox', { name: '状态筛选' }),
    )
    await userEventSetup.click(
      await screen.findByRole('option', { name: '封禁' }),
    )
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        page: 1,
        pageSize: 20,
        search: 'neo',
        status: 'banned',
      }),
    )
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({
        search: 'neo',
        status: 'banned',
      }),
    )

    app.history.back()
    await waitFor(() =>
      expect(app?.router.state.location.search).toEqual({
        search: 'neo',
        page: 2,
      }),
    )
  })

  it('falls back to page 1 when the backend reports PAGINATION_OUT_OF_RANGE', async () => {
    const requests: ListParams[] = []

    app = await renderRouterTestApp('/users?page=2', {
      role: 'admin',
      wrapAdapter: createUsersAdapter(requests, {
        outOfRangeOnPage2: true,
      }),
    })

    expect(await screen.findByText('neo@example.com')).toBeInTheDocument()
    await waitFor(() =>
      expect(requests).toContainEqual({
        page: 1,
        pageSize: 20,
      }),
    )
    await waitFor(() => expect(app?.router.state.location.search).toEqual({}))
    expect(screen.queryByText('用户列表加载失败')).not.toBeInTheDocument()
  })
})
