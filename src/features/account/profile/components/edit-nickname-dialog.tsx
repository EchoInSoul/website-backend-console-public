import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { Spinner } from '#/components/ui/spinner'
import { normalizeApiError } from '#/integrations/api/api-error'
import {
  getRequestErrorMessageKey,
  isNicknameValidationError,
} from '../lib/profile-errors'
import { createProfileNicknameSchema } from '../schemas/profile-schemas'

type NicknameFormValues = { nickname: string }

type EditNicknameDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  nickname: string
  disabled?: boolean
  onSave: (nickname: string) => Promise<void>
}

export function EditNicknameDialog({
  open,
  onOpenChange,
  nickname,
  disabled = false,
  onSave,
}: EditNicknameDialogProps) {
  const { t } = useTranslation()
  const formId = useId()
  const formSchema = useMemo(
    () => z.object({ nickname: createProfileNicknameSchema(t) }),
    [t],
  )
  const form = useForm<NicknameFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { nickname: '' },
  })
  const wasOpenRef = useRef(false)
  const submittingRef = useRef(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const shouldReset = open && !wasOpenRef.current

    if (shouldReset) {
      form.reset({ nickname })
    }

    wasOpenRef.current = open
  }, [form, nickname, open])

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (saving || submittingRef.current)) {
      return
    }

    onOpenChange(nextOpen)
  }

  async function onSubmit(values: NicknameFormValues) {
    if (submittingRef.current || disabled) {
      return
    }

    submittingRef.current = true
    setSaving(true)

    try {
      await onSave(values.nickname)
      toast.success(t('account.profile.nickname.saved'))
      onOpenChange(false)
    } catch (error) {
      const apiError = normalizeApiError(error)

      if (isNicknameValidationError(apiError)) {
        form.setError('nickname', {
          type: 'server',
          message: t('account.profile.nickname.invalid'),
        })
      } else {
        const messageKey = getRequestErrorMessageKey(apiError)

        if (messageKey) {
          toast.info(t(messageKey))
        }
      }
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  return (
    <DialogFrame
      open={open}
      onOpenChange={handleOpenChange}
      title={t('account.profile.nickname.edit')}
      size="md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => handleOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={disabled || saving}>
            {saving ? (
              <>
                <Spinner data-icon="inline-start" />
                {t('account.profile.nickname.saving')}
              </>
            ) : (
              t('account.profile.nickname.save')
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
            name="nickname"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('account.profile.fields.nickname')}</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="nickname"
                    disabled={saving || disabled}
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
