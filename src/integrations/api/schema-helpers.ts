import { z } from 'zod'

type OptionalInner<T extends z.ZodType> =
  T extends z.ZodOptional<infer Inner> ? Inner : T

/**
 * Removes only the outer optional wrapper from a generated API field schema.
 * Nullable and all other constraints are preserved.
 */
export function requireApiField<T extends z.ZodType>(
  field: T,
): OptionalInner<T> {
  if (field instanceof z.ZodOptional) {
    return field.unwrap() as OptionalInner<T>
  }

  return field as OptionalInner<T>
}

/**
 * Restores the OpenAPI `minProperties`/patch semantics that Orval's Zod
 * generator currently does not emit for object request bodies.
 */
export function requireAtLeastOneApiField<TShape extends z.ZodRawShape>(
  schema: z.ZodObject<TShape>,
  fields: readonly (keyof TShape)[],
) {
  return schema.refine(
    (value) => {
      const record = value as Partial<Record<keyof TShape, unknown>>
      return fields.some((field) => record[field] !== undefined)
    },
    {
      message: 'At least one field is required',
      path: [],
    },
  )
}
