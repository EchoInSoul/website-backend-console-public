export interface ApiError {
  status?: number
  code?: string
  message: string
  details?: unknown
  requestId?: string
  cause?: unknown
}

interface ErrorEnvelope {
  code?: unknown
  message?: unknown
  details?: unknown
  requestId?: unknown
}

interface AxiosLikeError {
  isAxiosError: true
  message?: string
  response?: {
    data?: unknown
    status?: number
  }
}

function isAxiosLikeError(error: unknown): error is AxiosLikeError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'isAxiosError' in error &&
    error.isAxiosError === true
  )
}

export function normalizeApiError(error: unknown): ApiError {
  if (isAxiosLikeError(error)) {
    const data: unknown = error.response?.data
    const envelope =
      data && typeof data === 'object' && 'error' in data
        ? (data as { error?: ErrorEnvelope }).error
        : undefined
    const body =
      data && typeof data === 'object' ? (data as ErrorEnvelope) : undefined

    return {
      status: error.response?.status,
      code:
        typeof envelope?.code === 'string'
          ? envelope.code
          : typeof body?.code === 'string'
            ? body.code
            : undefined,
      message:
        typeof envelope?.message === 'string'
          ? envelope.message
          : typeof body?.message === 'string'
            ? body.message
            : (error.message ?? 'Unknown API error'),
      details: envelope?.details ?? body?.details,
      requestId:
        typeof envelope?.requestId === 'string'
          ? envelope.requestId
          : typeof body?.requestId === 'string'
            ? body.requestId
            : undefined,
      cause: error,
    }
  }

  if (error instanceof Error) {
    return { message: error.message, cause: error }
  }

  return { message: 'Unknown API error', cause: error }
}
