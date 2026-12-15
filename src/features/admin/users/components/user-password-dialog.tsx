import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DialogFrame } from '#/components/shared/dialogs/dialog-frame'
import { Button } from '#/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '#/components/ui/form'
import { Input } from '#/components/ui/input'
import { Spinner } from '#/components/ui/spinner'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useResetAdminUserPasswordMutation } from '../api/users-mutations'
import { getUserDisplayName } from '../lib/user-display'
import {
  getUsersErrorMessageKey,
  getValidationErrorFieldKeys,
} from '../lib/user-errors'
import { createResetAdminUserPasswordSchema } from '../schemas/user-schemas'
import type { ResetAdminUserPasswordFormValues } from '../schemas/user-schemas'
import type { User } from '#/integrations/api/generated/model'

type UserPasswordDialogProps = {
  readonly user: User | null
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function UserPasswordDialog({
  user,
  open,
  onOpenChange,
}: UserPasswordDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const mutation = useResetAdminUserPasswordMutation()
  const submittingRef = useRef(false)
  const wasOpenRef = useRef(false)
  const [formError, setFormError] = useState<string | null>(null)
  const formSchema = useMemo(() => createResetAdminUserPasswordSchema(t), [t])
  const form = useForm<ResetAdminUserPasswordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  })

  const visibleUser = user
  const displayName = visibleUser ? getUserDisplayName(visibleUser) : ''

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      form.reset({ newPassword: '', confirmPassword: '' })
      setFormError(null)
    }

    wasOpenRef.current = open
  }, [open, form])

  function resetAndClose() {
    onOpenChange(false)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function onSubmit(values: ResetAdminUserPasswordFormValues) {
    if (!visibleUser || submittingRef.current || mutation.isPending) {
      return
    }

    submittingRef.current = true
    setFormError(null)

    try {
      await mutation.mutateAsync({
        userId: visibleUser.id,
        newPassword: values.newPassword,
      })
      toast.success(t('admin.users.password.success'))
      resetAndClose()
    } catch (error) {
      const apiError = normalizeApiError(error)

      if (
        apiError.code === 'AUTH_REQUIRED' ||
        apiError.code === 'ROLE_FORBIDDEN'
      ) {
        return
      }

      const fieldErrors = getValidationErrorFieldKeys(apiError, ['newPassword'])

      if (fieldErrors.length > 0) {
        for (const fieldError of fieldErrors) {
          form.setError(fieldError.field, {
            type: 'server',
            message: t(fieldError.messageKey),
          })
        }
        return
      }

      if (apiError.code === 'VALIDATION_ERROR') {
        setFormError(t('admin.users.errors.validationFailed'))
        return
      }

      const messageKey = getUsersErrorMessageKey(apiError)

      if (messageKey) {
        toast.info(t(messageKey))
      }
    } finally {
      submittingRef.current = false
    }
  }

  return (
    <DialogFrame
      open={open}
      onOpenChange={handleOpenChange}
      title={t('admin.users.password.title')}
      description={t('admin.users.password.description', {
        name: displayName,
      })}
      size="md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => handleOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={mutation.isPending}>
            {mutation.isPending ? (
              <>
                <Spinner data-icon="inline-start" />
                {t('admin.users.password.submitting')}
              </>
            ) : (
              t('admin.users.password.submit')
            )}
          </Button>
        </>
      }
    >
      <Form {...form}>
        <form
          id={formId}
          noValidate
          onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
          className="flex flex-col gap-4"
        >
          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <FormField
            control={form.control}
            name="newPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.users.password.newPassword')}</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  {t('admin.users.form.passwordDescription')}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('admin.users.password.confirmPassword')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </DialogFrame>
  )
}
