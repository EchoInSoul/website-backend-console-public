import { act, renderHook, waitFor } from '@testing-library/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { useUnsavedChanges } from './use-unsaved-changes'

beforeAll(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

const nameSchema = z.object({
  name: z.string().min(1, 'required'),
})

type NameValues = z.infer<typeof nameSchema>

function setupNameForm(
  onSave: (values: NameValues) => Promise<void>,
  defaultValues: NameValues = { name: 'initial' },
) {
  return renderHook(() => {
    const form = useForm<NameValues>({
      resolver: zodResolver(nameSchema),
      defaultValues,
    })
    const unsavedChanges = useUnsavedChanges({ form, onSave })

    return { form, ...unsavedChanges }
  })
}

function deferred() {
  let resolve!: () => void

  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}

describe('useUnsavedChanges', () => {
  it('tracks dirty state and clears it when the value returns to baseline', () => {
    const { result } = setupNameForm(vi.fn().mockResolvedValue(undefined))

    expect(result.current.isDirty).toBe(false)

    act(() => {
      result.current.form.setValue('name', 'changed', { shouldDirty: true })
    })
    expect(result.current.isDirty).toBe(true)

    act(() => {
      result.current.form.setValue('name', 'initial', { shouldDirty: true })
    })
    expect(result.current.isDirty).toBe(false)
  })

  it('uses a reset after async data as the new baseline', () => {
    const { result } = setupNameForm(vi.fn().mockResolvedValue(undefined))

    act(() => {
      result.current.form.reset({ name: 'loaded' })
    })
    expect(result.current.isDirty).toBe(false)

    act(() => {
      result.current.form.setValue('name', 'edited', { shouldDirty: true })
    })
    expect(result.current.isDirty).toBe(true)
  })

  it('discards changes back to the confirmed baseline', async () => {
    const { result } = setupNameForm(vi.fn().mockResolvedValue(undefined))

    act(() => {
      result.current.form.setValue('name', 'changed', { shouldDirty: true })
    })

    await act(async () => {
      result.current.discard()
    })

    expect(result.current.form.getValues('name')).toBe('initial')
    expect(result.current.isDirty).toBe(false)
  })

  it('does not call onSave when validation fails', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    const { result } = setupNameForm(onSave)

    act(() => {
      result.current.form.setValue('name', '', { shouldDirty: true })
    })

    await act(async () => {
      await result.current.saveCurrent()
    })

    expect(onSave).not.toHaveBeenCalled()
    expect(result.current.isDirty).toBe(true)
  })

  it('updates the baseline after a successful save and keeps state after a failure', async () => {
    const onSave = vi
      .fn<(values: NameValues) => Promise<void>>()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('save failed'))
    const { result } = setupNameForm(onSave)

    act(() => {
      result.current.form.setValue('name', 'saved', { shouldDirty: true })
    })
    await act(async () => {
      await result.current.saveCurrent()
    })

    expect(onSave).toHaveBeenCalledWith({ name: 'saved' })
    expect(result.current.isDirty).toBe(false)

    act(() => {
      result.current.form.setValue('name', 'failed', { shouldDirty: true })
    })
    await act(async () => {
      await expect(result.current.saveCurrent()).rejects.toThrow('save failed')
    })

    expect(result.current.isDirty).toBe(true)
    expect(result.current.form.getValues('name')).toBe('failed')
  })

  it('only calls onSave once for rapid duplicate submits', async () => {
    const save = deferred()
    const onSave = vi.fn(() => save.promise)
    const { result } = setupNameForm(onSave)

    act(() => {
      result.current.form.setValue('name', 'changed', { shouldDirty: true })
    })

    await act(async () => {
      void result.current.saveCurrent()
      void result.current.saveCurrent()
    })

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))

    await act(async () => {
      save.resolve()
      await Promise.resolve()
    })

    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('keeps edits made while saving and recomputes dirty against the submitted snapshot', async () => {
    const save = deferred()
    const onSave = vi.fn(() => save.promise)
    const { result } = setupNameForm(onSave)

    act(() => {
      result.current.form.setValue('name', 'submitted', { shouldDirty: true })
    })

    let pending!: Promise<void>

    await act(async () => {
      pending = result.current.saveCurrent()
      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    })

    act(() => {
      result.current.form.setValue('name', 'later edit', { shouldDirty: true })
    })

    await act(async () => {
      save.resolve()
      await pending
    })

    expect(result.current.form.getValues('name')).toBe('later edit')
    expect(result.current.isDirty).toBe(true)
  })

  it('returns to clean when the value is changed back to the submitted snapshot during save', async () => {
    const save = deferred()
    const onSave = vi.fn(() => save.promise)
    const { result } = setupNameForm(onSave)

    act(() => {
      result.current.form.setValue('name', 'submitted', { shouldDirty: true })
    })

    let pending!: Promise<void>

    await act(async () => {
      pending = result.current.saveCurrent()
      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    })

    act(() => {
      result.current.form.setValue('name', 'submitted', { shouldDirty: true })
    })

    await act(async () => {
      save.resolve()
      await pending
    })

    expect(result.current.form.getValues('name')).toBe('submitted')
    expect(result.current.isDirty).toBe(false)
  })

  it('passes resolver-transformed values to onSave but keeps raw values as the RHF baseline', async () => {
    const countSchema = z.object({
      count: z.string().transform((value) => Number(value)),
    })

    type RawValues = { count: string }
    type TransformedValues = { count: number }

    const onSave = vi.fn<(values: TransformedValues) => Promise<void>>()
    onSave.mockResolvedValue(undefined)

    const { result } = renderHook(() => {
      const form = useForm<RawValues, unknown, TransformedValues>({
        resolver: zodResolver(countSchema),
        defaultValues: { count: '1' },
      })
      const unsavedChanges = useUnsavedChanges({ form, onSave })

      return { form, ...unsavedChanges }
    })

    act(() => {
      result.current.form.setValue('count', '2', { shouldDirty: true })
    })

    await act(async () => {
      await result.current.saveCurrent()
    })

    expect(onSave).toHaveBeenCalledWith({ count: 2 })
    expect(result.current.form.getValues('count')).toBe('2')
    expect(result.current.isDirty).toBe(false)
  })

  it('does not update UI state when the hook unmounts before save resolves', async () => {
    const save = deferred()
    const onSave = vi.fn(() => save.promise)
    const { result, unmount } = setupNameForm(onSave)

    act(() => {
      result.current.form.setValue('name', 'changed', { shouldDirty: true })
    })

    let pending!: Promise<void>

    await act(async () => {
      pending = result.current.saveCurrent()
      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    })

    unmount()

    await act(async () => {
      save.resolve()
      await pending
    })

    expect(onSave).toHaveBeenCalledTimes(1)
  })
})
