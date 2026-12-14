import { z } from 'zod'

export const changeEmailSchema = z.object({
  email: z.email('请输入有效的邮箱地址。'),
})

export type ChangeEmailFormValues = z.infer<typeof changeEmailSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, '请输入当前密码。'),
    newPassword: z
      .string()
      .min(1, '请输入新密码。')
      .min(8, '新密码至少需要 8 个字符。'),
    confirmPassword: z.string().min(1, '请再次输入新密码。'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: '两次输入的新密码不一致。',
    path: ['confirmPassword'],
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
