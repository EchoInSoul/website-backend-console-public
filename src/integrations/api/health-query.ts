import { queryOptions } from '@tanstack/react-query'
import { getGetHealthQueryOptions, getHealth } from './generated/health/health'
import { normalizeApiError } from './api-error'

const generatedHealthQueryKey = getGetHealthQueryOptions().queryKey

export const healthKeys = {
  all: [...generatedHealthQueryKey, 'health-status'] as const,
}

export const HEALTH_STALE_TIME = 10_000
export const HEALTH_RECOVERY_INTERVAL = 10_000

export type HealthUnavailableReason =
  'http-error' | 'network-error' | 'timeout' | 'degraded' | 'invalid-response'

export type HealthResult =
  | { status: 'available' }
  | { status: 'unavailable'; reason: HealthUnavailableReason }

type HealthData = {
  status?: unknown
  database?: {
    status?: unknown
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function getTransportCode(error: unknown): string | undefined {
  return isRecord(error) && typeof error.code === 'string'
    ? error.code
    : undefined
}

function isCanceledError(error: unknown, signal: AbortSignal): boolean {
  return (
    signal.aborted ||
    getTransportCode(error) === 'ERR_CANCELED' ||
    (isRecord(error) && error.name === 'CanceledError')
  )
}

function isHealthyResponse(data: unknown): data is HealthData {
  return (
    isRecord(data) &&
    data.status === 'ok' &&
    isRecord(data.database) &&
    data.database.status === 'up'
  )
}

function isDegradedResponse(data: unknown): boolean {
  return isRecord(data) && data.status === 'degraded'
}

function classifyHealthError(error: unknown): HealthUnavailableReason {
  const apiError = normalizeApiError(error)

  if (apiError.status !== undefined) {
    return 'http-error'
  }

  if (
    getTransportCode(error) === 'ECONNABORTED' ||
    getTransportCode(error) === 'ETIMEDOUT'
  ) {
    return 'timeout'
  }

  return 'network-error'
}

export async function fetchHealthResult(
  signal: AbortSignal,
): Promise<HealthResult> {
  try {
    const response = await getHealth(
      {
        // The health endpoint is specified as 200/503. Do not treat other 2xx
        // statuses as a healthy service.
        validateStatus: (status) => status === 200,
      },
      signal,
    )

    if (isDegradedResponse(response.data)) {
      return { status: 'unavailable', reason: 'degraded' }
    }

    if (!isHealthyResponse(response.data)) {
      return { status: 'unavailable', reason: 'invalid-response' }
    }

    return { status: 'available' }
  } catch (error) {
    if (isCanceledError(error, signal)) {
      throw error
    }

    return {
      status: 'unavailable',
      reason: classifyHealthError(error),
    }
  }
}

export function healthRefetchInterval(
  result: HealthResult | undefined,
): number | false {
  return result?.status === 'unavailable' ? HEALTH_RECOVERY_INTERVAL : false
}

export const healthQueryOptions = queryOptions({
  queryKey: healthKeys.all,
  queryFn: ({ signal }) => fetchHealthResult(signal),
  retry: false,
  staleTime: HEALTH_STALE_TIME,
  refetchInterval: (query) => healthRefetchInterval(query.state.data),
})
