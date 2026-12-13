import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { DataTableBulkActions } from './data-table-bulk-actions'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

afterEach(() => cleanup())

function renderBulkActions(onClearSelection = vi.fn()) {
  render(
    <DataTableBulkActions selectedCount={3} onClearSelection={onClearSelection}>
      <Button type="button">Archive</Button>
      <Button type="button">Delete</Button>
    </DataTableBulkActions>,
  )

  return {
    onClearSelection,
    toolbar: screen.getByRole('toolbar'),
    clearButton: screen.getByRole('button', {
      name: 'dataTable.bulkActions.clearSelection',
    }),
    archiveButton: screen.getByRole('button', { name: 'Archive' }),
    deleteButton: screen.getByRole('button', { name: 'Delete' }),
  }
}

describe('DataTableBulkActions', () => {
  it('announces selection and hides when nothing is selected', () => {
    const { toolbar } = renderBulkActions()

    expect(toolbar).toHaveAttribute(
      'aria-label',
      'dataTable.bulkActions.toolbarLabel',
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'dataTable.bulkActions.announcement',
    )

    cleanup()
    render(
      <DataTableBulkActions selectedCount={0} onClearSelection={vi.fn()}>
        <Button type="button">Archive</Button>
      </DataTableBulkActions>,
    )
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
  })

  it('supports arrow, Home, and End focus navigation', () => {
    const { toolbar, clearButton, archiveButton, deleteButton } =
      renderBulkActions()

    clearButton.focus()
    fireEvent.keyDown(toolbar, { key: 'ArrowRight' })
    expect(archiveButton).toHaveFocus()

    fireEvent.keyDown(toolbar, { key: 'End' })
    expect(deleteButton).toHaveFocus()

    fireEvent.keyDown(toolbar, { key: 'Home' })
    expect(clearButton).toHaveFocus()
  })

  it('clears selection on Escape when focus is outside a dropdown menu', () => {
    const { onClearSelection, toolbar } = renderBulkActions()

    fireEvent.keyDown(toolbar, { key: 'Escape' })
    expect(onClearSelection).toHaveBeenCalledOnce()
  })

  it('does not clear selection when Escape is handled inside a dropdown menu', async () => {
    const user = userEvent.setup()
    const onClearSelection = vi.fn()

    render(
      <DataTableBulkActions
        selectedCount={2}
        onClearSelection={onClearSelection}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button">More actions</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Export</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </DataTableBulkActions>,
    )

    await user.click(screen.getByRole('button', { name: 'More actions' }))
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(onClearSelection).not.toHaveBeenCalled()
  })

  it('uses a non-submit button for clearing selection', () => {
    const { clearButton } = renderBulkActions()

    expect(clearButton).toHaveAttribute('type', 'button')
  })
})
