'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { DEFAULT_LOCALE, translate, useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import { fromLocalInput, toLocalInput } from '@/vouchers/adapters'
import type { VoucherCampaign, VoucherCampaignInput } from '@/types/voucher'
import {
  VoucherFormSchema,
  type VoucherFormInput,
  type VoucherFormOutput,
} from '@/validations/voucher'

const FIELDS = [
  'code',
  'name',
  'discountPct',
  'totalQuota',
  'perCustomerLimit',
  'startsAt',
  'endsAt',
] as const

const EMPTY: VoucherFormInput = {
  code: '',
  name: '',
  discountPct: '10',
  totalQuota: '100',
  perCustomerLimit: '1',
  startsAt: '',
  endsAt: '',
}

const VALIDATION_MESSAGES: Record<string, MessageKey> = Object.fromEntries(
  (
    [
      'admin.catalog.voucherForm.codeExists',
      'admin.catalog.voucherForm.discountInUse',
      'admin.catalog.voucherForm.invalid.codeFormat',
      'admin.catalog.voucherForm.invalid.nameRequired',
      'admin.catalog.voucherForm.invalid.nameLength',
      'admin.catalog.voucherForm.invalid.discountWhole',
      'admin.catalog.voucherForm.invalid.discountMin',
      'admin.catalog.voucherForm.invalid.discountMax',
      'admin.catalog.voucherForm.invalid.quotaWhole',
      'admin.catalog.voucherForm.invalid.quotaMin',
      'admin.catalog.voucherForm.invalid.limitWhole',
      'admin.catalog.voucherForm.invalid.limitMin',
      'admin.catalog.voucherForm.invalid.endBeforeStart',
    ] satisfies MessageKey[]
  ).map((key) => [translate(DEFAULT_LOCALE, key), key])
)

function failureMessage(error: unknown): MessageKey {
  if (error instanceof ApiError && error.status === 403)
    return 'admin.catalog.voucherForm.forbidden'
  if (error instanceof ApiError && (error.status === 503 || error.kind === 'network'))
    return 'admin.catalog.voucherForm.unavailable'
  return 'admin.catalog.voucherForm.saveError'
}

/** Create a campaign, or edit one (the code and, once the voucher is in use, the discount are fixed). */
export function VoucherForm({
  campaign,
  onSubmit,
  onCancel,
}: {
  campaign?: VoucherCampaign
  onSubmit: (input: VoucherCampaignInput) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const [formError, setFormError] = useState<MessageKey>()
  const describe = (message: string | undefined) =>
    message && VALIDATION_MESSAGES[message] ? t(VALIDATION_MESSAGES[message]) : message
  const isUsed = campaign ? campaign.reservedQuota + campaign.consumedQuota > 0 : false
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VoucherFormInput, unknown, VoucherFormOutput>({
    resolver: zodResolver(VoucherFormSchema),
    defaultValues: campaign
      ? {
          code: campaign.code,
          name: campaign.name,
          discountPct: String(campaign.discountPct),
          totalQuota: String(campaign.totalQuota),
          perCustomerLimit: String(campaign.perCustomerLimit),
          startsAt: toLocalInput(campaign.startsAt),
          endsAt: toLocalInput(campaign.endsAt),
        }
      : EMPTY,
  })

  async function submit(values: VoucherFormOutput) {
    setFormError(undefined)
    try {
      await onSubmit({
        ...values,
        startsAt: fromLocalInput(values.startsAt),
        endsAt: fromLocalInput(values.endsAt),
        status: campaign?.status ?? 'ACTIVE',
      })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VOUCHER_CODE_EXISTS') {
        setError('code', {
          message: translate(DEFAULT_LOCALE, 'admin.catalog.voucherForm.codeExists'),
        })
        return
      }
      if (error instanceof ApiError && error.code === 'VOUCHER_IN_USE') {
        setError('discountPct', {
          message: translate(DEFAULT_LOCALE, 'admin.catalog.voucherForm.discountInUse'),
        })
        return
      }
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
      setFormError(failureMessage(error))
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit)}
      className="mt-4 flex flex-col gap-5"
      aria-busy={isSubmitting}
    >
      <FormAlert message={formError && t(formError)} />
      <TextField
        label={t('admin.catalog.voucherForm.code')}
        autoCapitalize="characters"
        autoComplete="off"
        readOnly={Boolean(campaign)}
        hint={t(
          campaign
            ? 'admin.catalog.voucherForm.codeFixed'
            : 'admin.catalog.voucherForm.codeHint'
        )}
        error={describe(errors.code?.message)}
        {...register('code')}
      />
      <TextField
        label={t('admin.catalog.voucherForm.name')}
        error={describe(errors.name?.message)}
        {...register('name')}
      />
      <TextField
        label={t('admin.catalog.voucherForm.discount')}
        inputMode="numeric"
        readOnly={isUsed}
        hint={t(
          isUsed
            ? 'admin.catalog.voucherForm.discountLocked'
            : 'admin.catalog.voucherForm.discountHint'
        )}
        error={describe(errors.discountPct?.message)}
        {...register('discountPct')}
      />
      <TextField
        label={t('admin.catalog.voucherForm.totalQuota')}
        inputMode="numeric"
        hint={
          campaign
            ? t('admin.catalog.voucherForm.quotaMinimum', {
                count: campaign.reservedQuota + campaign.consumedQuota,
              })
            : t('admin.catalog.voucherForm.quotaHint')
        }
        error={describe(errors.totalQuota?.message)}
        {...register('totalQuota')}
      />
      <TextField
        label={t('admin.catalog.voucherForm.perCustomer')}
        inputMode="numeric"
        error={describe(errors.perCustomerLimit?.message)}
        {...register('perCustomerLimit')}
      />
      <TextField
        label={t('admin.catalog.voucherForm.starts')}
        type="datetime-local"
        hint={t('admin.catalog.voucherForm.startsHint')}
        error={describe(errors.startsAt?.message)}
        {...register('startsAt')}
      />
      <TextField
        label={t('admin.catalog.voucherForm.ends')}
        type="datetime-local"
        hint={t('admin.catalog.voucherForm.endsHint')}
        error={describe(errors.endsAt?.message)}
        {...register('endsAt')}
      />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting
            ? t('admin.catalog.saving')
            : campaign
              ? t('admin.catalog.voucherForm.saveChanges')
              : t('admin.catalog.voucherForm.create')}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          {t('admin.panel.cancel')}
        </button>
      </div>
    </form>
  )
}
