import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useProfileWriteLock } from './use-profile-write-lock'

describe('useProfileWriteLock', () => {
  it('blocks concurrent tasks and releases the lock after success', async () => {
    const { result } = renderHook(() => useProfileWriteLock())
    let resolveFirst!: () => void
    let firstPromise!: Promise<number | null>

    act(() => {
      firstPromise = result.current.runExclusive(
        () =>
          new Promise<number>((resolve) => {
            resolveFirst = () => resolve(1)
          }),
      )
    })

    expect(result.current.isLocked).toBe(true)

    const secondTask = vi.fn(async () => 2)
    let secondResult: number | null | undefined

    await act(async () => {
      secondResult = await result.current.runExclusive(secondTask)
    })

    expect(secondResult).toBeNull()
    expect(secondTask).not.toHaveBeenCalled()

    let firstResult: number | null | undefined

    await act(async () => {
      resolveFirst()
      firstResult = await firstPromise
    })

    expect(firstResult).toBe(1)
    expect(result.current.isLocked).toBe(false)
  })

  it('releases the lock after a task rejects', async () => {
    const { result } = renderHook(() => useProfileWriteLock())
    let capturedError: unknown

    await act(async () => {
      try {
        await result.current.runExclusive(async () => {
          throw new Error('task failed')
        })
      } catch (error) {
        capturedError = error
      }
    })

    expect(capturedError).toBeInstanceOf(Error)
    expect(result.current.isLocked).toBe(false)
  })
})
