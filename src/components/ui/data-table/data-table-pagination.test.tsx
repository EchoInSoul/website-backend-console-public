import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTablePagination } from './data-table-pagination'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

afterEach(() => cleanup())

const labels = {
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  goToPage: (page: number) => `Page ${page}`,
}

describe('DataTablePagination', () => {
  it('shows a compact middle-page window with both ellipses', () => {
    render(
      <DataTablePagination
        currentPage={5}
        totalPages={10}
        onPageChange={vi.fn()}
        labels={labels}
      />,
    )

    const pageButtons = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-label')?.startsWith('Page'))

    expect(
      pageButtons.map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Page 1', 'Page 4', 'Page 5', 'Page 6', 'Page 10'])
    expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getAllByText('...')).toHaveLength(2)
  })

  it('supports first and last page navigation and uses non-submit buttons', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <DataTablePagination
        currentPage={3}
        totalPages={8}
        onPageChange={onPageChange}
        labels={labels}
      />,
    )

    const buttons = screen.getAllByRole('button')
    expect(
      buttons.every((button) => button.getAttribute('type') === 'button'),
    ).toBe(true)

    await user.click(screen.getByRole('button', { name: 'First page' }))
    await user.click(screen.getByRole('button', { name: 'Last page' }))

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 8)
  })

  it('clamps the current page and disables navigation at the boundaries', () => {
    render(
      <DataTablePagination
        currentPage={99}
        totalPages={3}
        onPageChange={vi.fn()}
        labels={labels}
      />,
    )

    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Last page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled()
  })
})
