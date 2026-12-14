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
import { useRegisterMutation } from '../api/auth-mutations'
import { createRegisterFormSchema } from '../schemas/register-schema'
import { waitMinimumSubmitFeedback } from '../utils/submit-feedback'
import type { FieldErrors } from 'react-hook-form'
import type { RegisterFormValues } from '../schemas/register-schema'

type RegisterFormProps = {
  className?: string
}

const REGISTER_FIELD_ORDER = [
  'nickname',
  'email',
  'password',
  'confirmPassword',
] as const

function registerErrorKey(code: string | undefined) {
  switch (code) {
    case 'EMAIL_TAKEN':
      return 'auth.register.emailTaken'
    case 'REGISTRATION_DISABLED':
      return 'auth.register.registrationDisabled'
    case 'RATE_LIMITED':
      return 'auth.register.rateLimited'
    default:
      return 'auth.register.failed'
  }
}

export function RegisterForm({ className }: RegisterFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const registerMutation = useRegisterMutation()
  const apiUnavailable = usePublicApiUnavailable()
  const [pending, setPending] = useState(false)
  const formSchema = useMemo(() => createRegisterFormSchema(t), [t])

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nickname: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: RegisterFormValues) {
    if (apiUnavailable || pending) {
      return
    }

    const startedAt = performance.now()
    let errorKey: string | null = null
    setPending(true)

    try {
      await registerMutation.mutateAsync({
        nickname: values.nickname,
        email: values.email,
        password: values.password,
      })
    } catch (error) {
      const apiError = normalizeApiError(error)

      errorKey = registerErrorKey(apiError.code)
    }

    await waitMinimumSubmitFeedback(startedAt)
    setPending(false)

    if (errorKey) {
      toast.info(t(errorKey))
      return
    }

    await navigate({ to: '/login', replace: true })
    toast.success(t('auth.register.success'))
  }

  function onInvalid(errors: FieldErrors<RegisterFormValues>) {
    const firstField = REGISTER_FIELD_ORDER.find((field) => errors[field])

    if (!firstField) {
      return
    }

    const laterFields = REGISTER_FIELD_ORDER.slice(
      REGISTER_FIELD_ORDER.indexOf(firstField) + 1,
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
          name="nickname"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.register.nickname')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="nickname"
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
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.register.email')}</FormLabel>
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
              <FormLabel>{t('auth.register.password')}</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="new-password"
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
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.register.confirmPassword')}</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="new-password"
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
              {t('auth.register.submitting')}
            </>
          ) : (
            t('auth.register.submit')
          )}
        </Button>
      </form>
    </Form>
  )
}
