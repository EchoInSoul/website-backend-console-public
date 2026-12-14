import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '#/components/ui/form'
import { Input } from '#/components/ui/input'
import { Spinner } from '#/components/ui/spinner'
import { normalizeApiError } from '#/integrations/api/api-error'
import { cn } from '#/lib/utils'
import { usePublicApiUnavailable } from '#/integrations/auth/public-api-status'
import { useLoginMutation } from '../api/auth-mutations'
import { createLoginFormSchema } from '../schemas/login-schema'
import { waitMinimumSubmitFeedback } from '../utils/submit-feedback'
import type { FieldErrors } from 'react-hook-form'
import type { LoginFormValues } from '../schemas/login-schema'

type LoginFormProps = {
  className?: string
}

const LOGIN_FIELD_ORDER = ['email', 'password'] as const

function loginErrorKey(code: string | undefined) {
  switch (code) {
    case 'INVALID_CREDENTIALS':
      return 'auth.login.invalidCredentials'
    case 'RATE_LIMITED':
      return 'auth.login.rateLimited'
    case 'ACCOUNT_BANNED':
      return 'auth.login.accountBanned'
    case 'ACCOUNT_DISABLED':
      return 'auth.login.accountDisabled'
    case 'ROLE_FORBIDDEN':
      return 'auth.login.roleForbidden'
    default:
      return 'auth.login.failed'
  }
}

export function LoginForm({ className }: LoginFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const loginMutation = useLoginMutation()
  const apiUnavailable = usePublicApiUnavailable()
  const [pending, setPending] = useState(false)
  const formSchema = useMemo(() => createLoginFormSchema(t), [t])

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(values: LoginFormValues) {
    if (apiUnavailable || pending) {
      return
    }

    const startedAt = performance.now()
    let errorKey: string | null = null
    setPending(true)

    try {
      await loginMutation.mutateAsync(values)
    } catch (error) {
      const apiError = normalizeApiError(error)

      errorKey = loginErrorKey(apiError.code)
    }

    await waitMinimumSubmitFeedback(startedAt)
    setPending(false)

    if (errorKey) {
      toast.info(t(errorKey))
      return
    }

    await navigate({ to: '/', replace: true })
    toast.success(t('auth.login.success'))
  }

  function onInvalid(errors: FieldErrors<LoginFormValues>) {
    const firstField = LOGIN_FIELD_ORDER.find((field) => errors[field])

    if (!firstField) {
      return
    }

    const laterFields = LOGIN_FIELD_ORDER.slice(
      LOGIN_FIELD_ORDER.indexOf(firstField) + 1,
    )

    if (laterFields.length > 0) {
      form.clearErrors(laterFields)
    }

    const message = errors[firstField]?.message

    if (message) {
      toast.info(message)
    }
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={(event) => void form.handleSubmit(onSubmit, onInvalid)(event)}
        className={cn('flex flex-col gap-4', className)}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.login.email')}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  required
                  className="rounded-[7px]"
                  {...field}
                />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.login.password')}</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="current-password"
                  required
                  className="rounded-[7px]"
                  {...field}
                />
              </FormControl>
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="rounded-[7px]"
          disabled={apiUnavailable || pending}
        >
          {apiUnavailable ? (
            t('common.serviceUnavailable')
          ) : pending ? (
            <>
              <Spinner data-icon="inline-start" />
              {t('auth.login.submitting')}
            </>
          ) : (
            t('auth.login.submit')
          )}
        </Button>
      </form>
    </Form>
  )
}
