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
import { useUpdateAdminUserRoleMutation } from '../api/users-mutations'
import {
  getRoleLabelKey,
  getUserDisplayName,
  USER_ROLE_OPTIONS,
} from '../lib/user-display'
import { getUsersErrorMessageKey } from '../lib/user-errors'
import { createUpdateAdminUserRoleSchema } from '../schemas/user-schemas'
import type { UpdateAdminUserRoleFormValues } from '../schemas/user-schemas'
import type { User } from '#/integrations/api/generated/model'

type UserRoleDialogProps = {
  readonly user: User | null
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function UserRoleDialog({
  user,
  open,
  onOpenChange,
}: UserRoleDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const mutation = useUpdateAdminUserRoleMutation()
  const submittingRef = useRef(false)
  const wasOpenRef = useRef(false)
  const lastUserIdRef = useRef<string | null>(null)
  const formSchema = useMemo(() => createUpdateAdminUserRoleSchema(t), [t])
  const form = useForm<UpdateAdminUserRoleFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      role: 'user',
    },
  })
  const visibleUser = user

  useEffect(() => {
    const userId = user?.id ?? null
    const shouldReset =
      open && user && (!wasOpenRef.current || lastUserIdRef.current !== userId)

    if (shouldReset) {
      form.reset({ role: user.role })
    }

    wasOpenRef.current = open
    lastUserIdRef.current = userId
  }, [open, user, form])

  const watchedRole = useWatch({ control: form.control, name: 'role' })
  const hasRoleChange = visibleUser ? watchedRole !== visibleUser.role : false
  const displayName = visibleUser ? getUserDisplayName(visibleUser) : ''

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (mutation.isPending || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function onSubmit(values: UpdateAdminUserRoleFormValues) {
    if (
      !visibleUser ||
      values.role === visibleUser.role ||
      submittingRef.current ||
      mutation.isPending
    ) {
      return
    }

    submittingRef.current = true

    try {
      await mutation.mutateAsync({
        userId: visibleUser.id,
        role: values.role,
      })
      toast.success(
        t('admin.users.roleDialog.success', {
          role: t(getRoleLabelKey(values.role)),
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
      title={t('admin.users.roleDialog.title')}
      description={t('admin.users.roleDialog.description', {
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
            disabled={mutation.isPending || !hasRoleChange}
          >
            {mutation.isPending ? (
              <>
                <Spinner data-icon="inline-start" />
                {t('admin.users.roleDialog.submitting')}
              </>
            ) : (
              t('admin.users.roleDialog.submit')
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
        </form>
      </Form>
    </DialogFrame>
  )
}
