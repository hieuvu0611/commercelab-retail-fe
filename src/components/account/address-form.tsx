'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import type { AddressInput } from '@/types/checkout'
import {
  AddressFormSchema,
  type AddressFormInput,
  type AddressFormOutput,
} from '@/validations/address'
import { fieldMessage } from '@/components/commons/field-message'

const FIELDS = ['recipient', 'phone', 'line1', 'ward', 'district', 'province'] as const

const EMPTY: AddressFormInput = {
  recipient: '',
  phone: '',
  line1: '',
  ward: '',
  district: '',
  province: '',
  isDefault: false,
}

function failureMessageKey(error: unknown): MessageKey {
  if (error instanceof ApiError && error.code === 'ADDRESS_LIMIT_REACHED')
    return 'my.address.limitReached'
  if (error instanceof ApiError && (error.status === 503 || error.kind === 'network'))
    return 'my.address.unavailable'
  return 'my.address.saveError'
}

/** Add or edit one delivery address. The server has the final say on every rule; its field errors are shown here. */
export function AddressForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: AddressInput
  submitLabel: string
  onSubmit: (values: AddressInput) => Promise<void>
  onCancel?: () => void
}) {
  const { t } = useI18n()
  const [formError, setFormError] = useState<MessageKey>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormInput, unknown, AddressFormOutput>({
    resolver: zodResolver(AddressFormSchema),
    defaultValues: initial ?? EMPTY,
  })

  async function submit(values: AddressFormOutput) {
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        let isShown = false
        for (const field of FIELDS) {
          const message = error.fieldErrors[field]?.[0]
          if (message) {
            setError(field, { message })
            isShown = true
          }
        }
        if (isShown) return
      }
      setFormError(failureMessageKey(error))
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit)}
      className="flex max-w-[34rem] flex-col gap-5"
      aria-busy={isSubmitting}
    >
      <FormAlert message={formError && t(formError)} />
      <TextField
        label={t('my.address.recipient')}
        autoComplete="name"
        error={fieldMessage(t, errors.recipient, { too_small: 'my.validation.recipient', too_big: 'my.validation.max100' })}
        {...register('recipient')}
      />
      <TextField
        label={t('my.address.phone')}
        type="tel"
        autoComplete="tel"
        hint={t('my.address.phoneHint')}
        error={fieldMessage(t, errors.phone, { custom: 'my.validation.phone' })}
        {...register('phone')}
      />
      <TextField
        label={t('my.address.street')}
        autoComplete="address-line1"
        error={fieldMessage(t, errors.line1, { too_small: 'my.validation.street', too_big: 'my.validation.max200' })}
        {...register('line1')}
      />
      <TextField label={t('my.address.ward')} error={fieldMessage(t, errors.ward, { too_small: 'my.validation.ward', too_big: 'my.validation.max100' })} {...register('ward')} />
      <TextField label={t('my.address.district')} error={fieldMessage(t, errors.district, { too_small: 'my.validation.district', too_big: 'my.validation.max100' })} {...register('district')} />
      <TextField
        label={t('my.address.province')}
        autoComplete="address-level1"
        error={fieldMessage(t, errors.province, { too_small: 'my.validation.province', too_big: 'my.validation.max100' })}
        {...register('province')}
      />
      <label className="flex min-h-11 items-center gap-3 text-ink">
        <input type="checkbox" className="size-5" {...register('isDefault')} />
        <span>{t('my.address.useDefault')}</span>
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('my.common.saving') : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            {t('my.common.cancel')}
          </button>
        )}
      </div>
    </form>
  )
}
