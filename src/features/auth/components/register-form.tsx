import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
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
import { cn } from '#/lib/utils'
import { createRegisterFormSchema } from '../schemas/register-schema'
import type { FieldErrors } from 'react-hook-form'
import type { RegisterFormValues } from '../schemas/register-schema'

type RegisterFormProps = {
  className?: string
}

export function RegisterForm({ className }: RegisterFormProps) {
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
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

  async function onSubmit(_values: RegisterFormValues) {
    // UI-only placeholder. When wiring the API, catch failures and surface them
    // via form.setError('root', ...) instead of discarding the promise.
    setNotice(null)
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 300))
    setNotice(t('auth.register.pendingIntegration'))
    setIsLoading(false)
  }

  function onInvalid(errors: FieldErrors<RegisterFormValues>) {
    const message =
      errors.nickname?.message ??
      errors.email?.message ??
      errors.password?.message ??
      errors.confirmPassword?.message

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
        {notice ? (
          <p
            role="status"
            className="text-center text-sm text-muted-foreground"
          >
            {notice}
          </p>
        ) : null}
        <Button type="submit" className="rounded-[7px]" disabled={isLoading}>
          {isLoading
            ? t('auth.register.submitting')
            : t('auth.register.submit')}
        </Button>
      </form>
    </Form>
  )
}
