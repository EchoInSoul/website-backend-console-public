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
import { createLoginFormSchema } from '../schemas/login-schema'
import type { FieldErrors } from 'react-hook-form'
import type { LoginFormValues } from '../schemas/login-schema'

type LoginFormProps = {
  className?: string
}

export function LoginForm({ className }: LoginFormProps) {
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const formSchema = useMemo(() => createLoginFormSchema(t), [t])

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(_values: LoginFormValues) {
    // UI-only placeholder. When wiring the API, catch failures and surface them
    // via form.setError('root', ...) instead of discarding the promise.
    setNotice(null)
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 300))
    setNotice(t('auth.login.pendingIntegration'))
    setIsLoading(false)
  }

  function onInvalid(errors: FieldErrors<LoginFormValues>) {
    const message = errors.email?.message ?? errors.password?.message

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
        {notice ? (
          <p
            role="status"
            className="text-center text-sm text-muted-foreground"
          >
            {notice}
          </p>
        ) : null}
        <Button type="submit" className="rounded-[7px]" disabled={isLoading}>
          {isLoading ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </form>
    </Form>
  )
}
