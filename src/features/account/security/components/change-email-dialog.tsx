import { useId, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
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
import { Input } from '#/components/ui/input'
import { createChangeEmailSchema } from '../schemas/account-security-schemas'
import type { ChangeEmailFormValues } from '../schemas/account-security-schemas'

type ChangeEmailDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangeEmailDialog({
  open,
  onOpenChange,
}: ChangeEmailDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const formSchema = useMemo(() => createChangeEmailSchema(t), [t])
  const form = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '' },
  })

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      form.reset()
    }

    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    toast.info(t('account.security.demoNotice'))
  }

  return (
    <DialogFrame
      open={open}
      onOpenChange={handleOpenChange}
      title={t('account.security.emailDialog.title')}
      description={t('account.security.emailDialog.description')}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId}>
            {t('account.security.actions.saveChanges')}
          </Button>
        </>
      }
    >
      <Form {...form}>
        <form
          id={formId}
          noValidate
          onSubmit={(event) => void form.handleSubmit(handleSubmit)(event)}
          className="flex flex-col gap-4"
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('account.security.emailDialog.newEmailLabel')}
                </FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" {...field} />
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
