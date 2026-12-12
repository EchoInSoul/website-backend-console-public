const MINIMUM_SUBMIT_FEEDBACK_MS = 450

export function waitMinimumSubmitFeedback(startedAt: number): Promise<void> {
  const remaining = MINIMUM_SUBMIT_FEEDBACK_MS - (performance.now() - startedAt)

  if (remaining <= 0) {
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    window.setTimeout(resolve, remaining)
  })
}
