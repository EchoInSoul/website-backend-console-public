import { z } from 'zod'

export const USER_NICKNAME_PATTERN =
  /^[\p{L}\p{Nd}](?:[\p{L}\p{M}\p{Nd}\x20'\u2019.\u00B7\u30FB-]*[\p{L}\p{M}\p{Nd}])?$/u

export type UserNicknameMessages = {
  missing: string
  invalid: string
}

export function createNicknamePatternRefinement<T extends z.ZodType<string>>(
  schema: T,
  messages: Pick<UserNicknameMessages, 'invalid'>,
) {
  return schema.refine(
    (value) => USER_NICKNAME_PATTERN.test(value),
    messages.invalid,
  )
}

/**
 * Composes trim + nickname pattern checks with a generated API nickname schema
 * that already owns the 2-20 character length constraints.
 */
export function createApiNicknameSchema(
  base: z.ZodString,
  messages: UserNicknameMessages,
) {
  const trimmed = z.string().trim().min(1, messages.missing)

  return createNicknamePatternRefinement(trimmed.pipe(base), {
    invalid: messages.invalid,
  })
}
