import { describe, expect, it } from 'vitest'
import { waitMinimumSubmitFeedback } from './submit-feedback'

describe('waitMinimumSubmitFeedback', () => {
  it('resolves immediately when the minimum time has already elapsed', async () => {
    await expect(
      waitMinimumSubmitFeedback(performance.now() - 1000),
    ).resolves.toBeUndefined()
  })

  it('waits for the remaining minimum time', async () => {
    let resolved = false
    const promise = waitMinimumSubmitFeedback(performance.now()).then(() => {
      resolved = true
    })

    await new Promise((resolve) => {
      setTimeout(resolve, 100)
    })
    expect(resolved).toBe(false)

    await promise
    expect(resolved).toBe(true)
  })
})
