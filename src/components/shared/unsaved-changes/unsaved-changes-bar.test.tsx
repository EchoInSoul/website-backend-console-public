import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UnsavedChangesBar } from './unsaved-changes-bar'

const messages: Record<string, string> = {
  'form.unsavedChanges.message': '存在未保存的更改',
  'form.unsavedChanges.discard': '放弃更改',
  'form.unsavedChanges.save': '保存更改',
  'form.unsavedChanges.saving': '正在保存...',
  'form.unsavedChanges.discardTitle': '放弃更改？',
  'form.unsavedChanges.discardDescription':
    '未保存的更改将会丢失，确定要放弃吗？',
  'common.cancel': '取消',
  'common.close': '关闭',
  'common.confirm': '确认',
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => messages[key] ?? key,
  }),
}))

describe('UnsavedChangesBar', () => {
  afterEach(() => {
    cleanup()
  })

  it('does not render when not visible', () => {
    render(
      <UnsavedChangesBar
        visible={false}
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
      />,
    )

    expect(
      document.querySelector('[data-slot="unsaved-changes-bar"]'),
    ).toBeNull()
  })

  it('shows the message and both actions when visible', () => {
    render(
      <UnsavedChangesBar
        visible
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
      />,
    )

    expect(screen.getByText('存在未保存的更改')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存更改' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '放弃更改' })).toBeInTheDocument()
  })

  it('calls onSave from the save button', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()

    render(
      <UnsavedChangesBar
        visible
        saving={false}
        onSave={onSave}
        onDiscard={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '保存更改' }))

    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('requires confirmation before discarding', async () => {
    const user = userEvent.setup()
    const onDiscard = vi.fn()

    render(
      <UnsavedChangesBar
        visible
        saving={false}
        onSave={vi.fn()}
        onDiscard={onDiscard}
      />,
    )

    await user.click(screen.getByRole('button', { name: '放弃更改' }))

    const dialog = await screen.findByRole('alertdialog')

    expect(
      within(dialog).getByRole('heading', { name: '放弃更改？' }),
    ).toBeInTheDocument()
    expect(onDiscard).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(onDiscard).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: '放弃更改' }))

    const nextDialog = await screen.findByRole('alertdialog')

    await user.click(
      within(nextDialog).getByRole('button', { name: '放弃更改' }),
    )

    expect(onDiscard).toHaveBeenCalledTimes(1)
  })

  it('disables both actions while saving', () => {
    render(
      <UnsavedChangesBar visible saving onSave={vi.fn()} onDiscard={vi.fn()} />,
    )

    expect(screen.getByText('正在保存...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '正在保存...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '放弃更改' })).toBeDisabled()
  })

  it('keeps both actions keyboard focusable', async () => {
    const user = userEvent.setup()

    render(
      <UnsavedChangesBar
        visible
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
      />,
    )

    await user.tab()
    expect(screen.getByRole('button', { name: '放弃更改' })).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('button', { name: '保存更改' })).toHaveFocus()
  })
})
