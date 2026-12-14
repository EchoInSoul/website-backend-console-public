import { z } from 'zod'

export const USER_NICKNAME_MIN_LENGTH = 2
export const USER_NICKNAME_MAX_LENGTH = 20
export const USER_NICKNAME_PATTERN =
  /^[\p{L}\p{Nd}](?:[\p{L}\p{M}\p{Nd}\x20'\u2019.\u00B7\u30FB-]*[\p{L}\p{M}\p{Nd}])?$/u

export type UserNicknameMessages = {
  missing: string
  invalid: string
}

export function createUserNicknameSchema(messages: UserNicknameMessages) {
  return z
    .string()
    .trim()
    .min(1, messages.missing)
    .refine((value) => {
      const length = Array.from(value).length
      return (
        length >= USER_NICKNAME_MIN_LENGTH && length <= USER_NICKNAME_MAX_LENGTH
      )
    }, messages.invalid)
    .regex(USER_NICKNAME_PATTERN, messages.invalid)
}
