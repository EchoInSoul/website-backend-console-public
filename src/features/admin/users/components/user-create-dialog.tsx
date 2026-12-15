import { useId, useMemo, useRef, useState } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Spinner } from '#/components/ui/spinner'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useCreateAdminUserMutation } from '../api/users-mutations'
import {
  getRoleLabelKey,
  getStatusLabelKey,
  USER_ROLE_OPTIONS,
  USER_STATUS_OPTIONS,
} from '../lib/user-display'
import {
  getUsersErrorMessageKey,
  getValidationErrorFieldKeys,
} from '../lib/user-errors'
import { createAdminUserSchema } from '../schemas/user-schemas'
import type { CreateAdminUserFormValues } from '../schemas/user-schemas'

type UserCreateDialogProps = {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function UserCreateDialog({
  open,
  onOpenChange,
}: UserCreateDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const mutation = useCreateAdminUserMutation()
  const submittingRef = useRef(false)
  const [formError, setFormError] = useState<string | null>(null)
  const formSchema = useMemo(() => createAdminUserSchema(t), [t])
  const form = useForm<CreateAdminUserFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      nickname: '',
      password: '',
      role: 'user',
      status: 'active',
    },
  })

  function resetAndClose() {
    form.reset()
    setFormError(null)
    onOpenChange(false)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    if (!nextOpen) {
      form.reset()
      setFormError(null)
    }

    onOpenChange(nextOpen)
  }

  async function onSubmit(values: CreateAdminUserFormValues) {
    if (submittingRef.current || mutation.isPending) {
      return
    }

    submittingRef.current = true
    setFormError(null)

    try {
      await mutation.mutateAsync({
        email: values.email.trim(),
        nickname: values.nickname,
        password: values.password,
        role: values.role,
        status: values.status,
      })
      toast.success(t('admin.users.create.success'))
      resetAndClose()
    } catch (error) {
      const apiError = normalizeApiError(error)

      if (
        apiError.code === 'AUTH_REQUIRED' ||
        apiError.code === 'ROLE_FORBIDDEN'
      ) {
        return
      }

      if (apiError.code === 'EMAIL_TAKEN') {
        form.setError('email', {
          type: 'server',
          message: t('admin.users.errors.emailTaken'),
        })
        return
      }

      const fieldErrors = getValidationErrorFieldKeys(apiError, [
        'email',
        'nickname',
        'password',
        'role',
        'status',
      ])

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
      title={t('admin.users.create.title')}
      description={t('admin.users.create.description')}
      size="lg"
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
                {t('admin.users.create.submitting')}
              </>
            ) : (
              t('admin.users.create.submit')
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
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.users.form.email')}</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="nickname"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.users.form.nickname')}</FormLabel>
                <FormControl>
                  <Input autoComplete="nickname" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.users.form.password')}</FormLabel>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.users.form.role')}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {USER_ROLE_OPTIONS.map((role) => (
                        <SelectItem key={role} value={role}>
                          {t(getRoleLabelKey(role))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.users.form.status')}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {USER_STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status} value={status}>
                          {t(getStatusLabelKey(status))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </form>
      </Form>
    </DialogFrame>
  )
}
