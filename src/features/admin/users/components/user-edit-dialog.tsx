import { useId, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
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
import { useUpdateAdminUserProfileMutation } from '../api/users-mutations'
import { getUserDisplayName } from '../lib/user-display'
import {
  getUsersErrorMessageKey,
  getValidationErrorFieldKeys,
} from '../lib/user-errors'
import {
  buildAdminUserProfilePatch,
  createEditAdminUserSchema,
  hasActualEmailChange,
} from '../schemas/user-schemas'
import type { EditAdminUserFormValues } from '../schemas/user-schemas'
import type { User } from '#/integrations/api/generated/model'

type UserEditDialogProps = {
  readonly user: User
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function UserEditDialog({
  user,
  open,
  onOpenChange,
}: UserEditDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const mutation = useUpdateAdminUserProfileMutation()
  const submittingRef = useRef(false)
  const [formError, setFormError] = useState<string | null>(null)
  const formSchema = useMemo(() => createEditAdminUserSchema(t), [t])
  const form = useForm<EditAdminUserFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nickname: user.nickname,
      email: user.email,
    },
  })
  const watchedEmail = useWatch({ control: form.control, name: 'email' })
  const watchedNickname = useWatch({
    control: form.control,
    name: 'nickname',
  })
  const watchedValues = {
    email: watchedEmail,
    nickname: watchedNickname,
  }
  const patch = buildAdminUserProfilePatch(watchedValues, user)
  const emailWillChange = hasActualEmailChange(watchedValues.email, user.email)
  const displayName = getUserDisplayName(user)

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

  async function onSubmit(values: EditAdminUserFormValues) {
    if (submittingRef.current || mutation.isPending) {
      return
    }

    const nextPatch = buildAdminUserProfilePatch(values, user)

    if (!nextPatch) {
      return
    }

    const emailChanged = hasActualEmailChange(values.email, user.email)

    submittingRef.current = true
    setFormError(null)

    try {
      await mutation.mutateAsync({
        userId: user.id,
        body: nextPatch,
      })
      toast.success(
        t(
          emailChanged
            ? 'admin.users.edit.successSessionRevoked'
            : 'admin.users.edit.success',
        ),
      )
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
      title={t('admin.users.edit.title')}
      description={t('admin.users.edit.description', {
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
          <Button
            type="submit"
            form={formId}
            disabled={mutation.isPending || patch === null}
          >
            {mutation.isPending ? (
              <>
                <Spinner data-icon="inline-start" />
                {t('admin.users.edit.submitting')}
              </>
            ) : (
              t('admin.users.edit.submit')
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
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.users.form.email')}</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" {...field} />
                </FormControl>
                {emailWillChange ? (
                  <FormDescription role="status">
                    {t('admin.users.edit.sessionNotice')}
                  </FormDescription>
                ) : null}
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </DialogFrame>
  )
}
