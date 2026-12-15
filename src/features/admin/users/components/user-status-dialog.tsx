import { useEffect, useId, useMemo, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DialogFrame } from '#/components/shared/dialogs/dialog-frame'
import { Button } from '#/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '#/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Spinner } from '#/components/ui/spinner'
import { normalizeApiError } from '#/integrations/api/api-error'
import { useUpdateAdminUserStatusMutation } from '../api/users-mutations'
import {
  getStatusLabelKey,
  getUserDisplayName,
  USER_STATUS_OPTIONS,
} from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import { createUpdateAdminUserStatusSchema } from '../schemas/user-schemas'
import type { UpdateAdminUserStatusFormValues } from '../schemas/user-schemas'
import type { User } from '#/integrations/api/generated/model'

type UserStatusDialogProps = {
  readonly user: User | null
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function UserStatusDialog({
  user,
  open,
  onOpenChange,
}: UserStatusDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const mutation = useUpdateAdminUserStatusMutation()
  const submittingRef = useRef(false)
  const wasOpenRef = useRef(false)
  const lastUserIdRef = useRef<string | null>(null)
  const formSchema = useMemo(() => createUpdateAdminUserStatusSchema(t), [t])
  const form = useForm<UpdateAdminUserStatusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      status: 'active',
    },
  })
  const visibleUser = user

  useEffect(() => {
    const userId = user?.id ?? null
    const shouldReset =
      open && user && (!wasOpenRef.current || lastUserIdRef.current !== userId)

    if (shouldReset) {
      form.reset({ status: user.status })
    }

    wasOpenRef.current = open
    lastUserIdRef.current = userId
  }, [open, user, form])

  const watchedStatus = useWatch({ control: form.control, name: 'status' })
  const hasStatusChange = visibleUser
    ? watchedStatus !== visibleUser.status
    : false
  const displayName = visibleUser ? getUserDisplayName(visibleUser) : ''

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function onSubmit(values: UpdateAdminUserStatusFormValues) {
    if (
      !visibleUser ||
      values.status === visibleUser.status ||
      submittingRef.current ||
      mutation.isPending
    ) {
      return
    }

    submittingRef.current = true

    try {
      await mutation.mutateAsync({
        userId: visibleUser.id,
        status: values.status,
      })
      toast.success(
        t('admin.users.statusDialog.success', {
          status: t(getStatusLabelKey(values.status)),
        }),
      )
      onOpenChange(false)
    } catch (error) {
      const apiError = normalizeApiError(error)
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
      title={t('admin.users.statusDialog.title')}
      description={t('admin.users.statusDialog.description', {
        name: displayName,
      })}
      size="sm"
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
            disabled={mutation.isPending || !hasStatusChange}
          >
            {mutation.isPending ? (
              <>
                <Spinner data-icon="inline-start" />
                {t('admin.users.statusDialog.submitting')}
              </>
            ) : (
              t('admin.users.statusDialog.submit')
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
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('admin.users.statusDialog.fieldLabel')}
                </FormLabel>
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
          {watchedStatus !== 'active' ? (
            <p className="text-sm text-muted-foreground">
              {t('admin.users.statusDialog.nonActiveNotice')}
            </p>
          ) : null}
        </form>
      </Form>
    </DialogFrame>
  )
}
