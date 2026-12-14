import { useCallback, useEffect, useRef } from 'react'
import { useFormState } from 'react-hook-form'
import type { FieldValues, SubmitHandler, UseFormReturn } from 'react-hook-form'

type UnsavedChangesOptions<
  TFieldValues extends FieldValues,
  TContext,
  TTransformedValues,
> = {
  form: UseFormReturn<TFieldValues, TContext, TTransformedValues>
  onSave: (values: TTransformedValues) => Promise<void>
}

export type UnsavedChangesResult<TTransformedValues> = {
  isDirty: boolean
  isSaving: boolean
  onValid: SubmitHandler<TTransformedValues>
  saveCurrent: () => Promise<void>
  discard: () => void
}

/**
 * Binds a React Hook Form instance to the shared unsaved-changes flow.
 * The caller owns validation schema, business feedback and error display.
 */
export function useUnsavedChanges<
  TFieldValues extends FieldValues,
  TContext,
  TTransformedValues,
>({
  form,
  onSave,
}: UnsavedChangesOptions<
  TFieldValues,
  TContext,
  TTransformedValues
>): UnsavedChangesResult<TTransformedValues> {
  const { isDirty, isSubmitting } = useFormState({ control: form.control })
  const inFlightRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  const onValid = useCallback<SubmitHandler<TTransformedValues>>(
    async (values) => {
      if (inFlightRef.current) {
        return
      }

      inFlightRef.current = true
      const submittedFieldValues = form.getValues()

      try {
        await onSave(values)

        if (!mountedRef.current) {
          return
        }

        const currentFieldValues = form.getValues()

        form.reset(submittedFieldValues)
        form.reset(currentFieldValues, { keepDefaultValues: true })
      } finally {
        inFlightRef.current = false
      }
    },
    [form, onSave],
  )

  const saveCurrent = useCallback(async () => {
    await form.handleSubmit(onValid)()
  }, [form, onValid])

  const discard = useCallback(() => {
    form.reset()
  }, [form])

  return {
    isDirty,
    isSaving: isSubmitting,
    onValid,
    saveCurrent,
    discard,
  }
}
