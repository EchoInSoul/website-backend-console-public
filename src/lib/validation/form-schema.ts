import { toNestErrors } from '@hookform/resolvers'
import type { z } from 'zod'
import type { TFunction } from 'i18next'
import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form'

export type ZodFormIssueContext = {
  readonly path: readonly PropertyKey[]
  readonly code: string
  readonly input: unknown
  readonly format?: string
  readonly origin?: string
  readonly values: unknown
}

export type ZodFormMessageMapper = (
  context: ZodFormIssueContext,
) => string | undefined

export type FieldMessageKeys = {
  readonly missing?: string
  readonly invalid?: string
  readonly tooLong?: string
  readonly whitespace?: string
  readonly type?: string
}

type ZodIssueWithContext = {
  readonly path?: readonly PropertyKey[]
  readonly code?: string
  readonly input?: unknown
  readonly format?: unknown
  readonly origin?: unknown
}

/**
 * Parse helper shared by the RHF resolver and schema unit tests. Mapping only
 * applies to generated/default messages; feature refinements that already carry
 * a translated message are left untouched by Zod.
 */
export function validateZodForm<TOutput, TInput>(
  schema: z.ZodType<TOutput, TInput>,
  values: TInput,
  mapMessage: ZodFormMessageMapper,
) {
  return schema.safeParse(values, {
    error: (issue) => {
      const issueWithContext = issue as ZodIssueWithContext

      return mapMessage({
        path: issueWithContext.path ?? [],
        code: issueWithContext.code ?? 'custom',
        input: issueWithContext.input,
        format:
          typeof issueWithContext.format === 'string'
            ? issueWithContext.format
            : undefined,
        origin:
          typeof issueWithContext.origin === 'string'
            ? issueWithContext.origin
            : undefined,
        values,
      })
    },
  })
}

export function createZodFormResolver<TInput extends FieldValues, TOutput>(
  schema: z.ZodType<TOutput, TInput>,
  mapMessage: ZodFormMessageMapper,
): Resolver<TInput, unknown, TOutput> {
  return async (values, _context, options) => {
    const result = validateZodForm(schema, values, mapMessage)

    if (result.success) {
      return { values: result.data, errors: {} }
    }

    const errorMap: Record<string, { message: string; type: string }> = {}

    for (const issue of result.error.issues) {
      const key = issue.path.join('.')

      if (!(key in errorMap)) {
        errorMap[key] = { message: issue.message, type: issue.code }
      }
    }

    return {
      values: {},
      errors: toNestErrors(errorMap as FieldErrors, options),
    }
  }
}

function readPathValue(values: unknown, path: readonly PropertyKey[]): unknown {
  let current = values

  for (const segment of path) {
    if (current === null || typeof current !== 'object') {
      return undefined
    }

    current = (current as Record<PropertyKey, unknown>)[segment]
  }

  return current
}

export function createFieldMessageMapper(
  fields: Readonly<Record<string, FieldMessageKeys | undefined>>,
  t: TFunction,
): ZodFormMessageMapper {
  return ({ path, code, input, format, values }) => {
    const pathKey = path.map(String).join('.')
    const keys = fields[pathKey] ?? fields[String(path[path.length - 1] ?? '')]

    if (!keys) {
      return undefined
    }

    const rawValue = readPathValue(values, path)
    const value = rawValue === undefined ? input : rawValue

    const resolve = (key: string | undefined) =>
      key === undefined ? undefined : t(key)

    if (code === 'too_small') {
      if (value === '' || value === undefined || value === null) {
        return resolve(keys.missing ?? keys.invalid)
      }

      return resolve(keys.invalid)
    }

    if (code === 'invalid_format') {
      if (format === 'email') {
        return resolve(
          value === '' || value === undefined
            ? (keys.missing ?? keys.invalid)
            : keys.invalid,
        )
      }

      if (
        typeof value === 'string' &&
        /\s/.test(value) &&
        keys.whitespace !== undefined
      ) {
        return resolve(keys.whitespace)
      }

      return resolve(keys.type ?? keys.invalid)
    }

    if (code === 'too_big') {
      return resolve(keys.tooLong ?? keys.invalid)
    }

    if (code === 'invalid_type') {
      if (value === undefined) {
        return resolve(keys.missing ?? keys.invalid)
      }

      return resolve(keys.invalid)
    }

    if (code === 'invalid_value' || code === 'invalid_union') {
      return resolve(keys.invalid)
    }

    return resolve(keys.invalid)
  }
}
