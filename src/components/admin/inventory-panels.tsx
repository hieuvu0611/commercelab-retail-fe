'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getMovements, postOpeningStock } from '@/inventory/admin-inventory-api'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type I18nContextValue, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import { OpeningStockFormSchema } from '@/validations/inventory'
import type { MovementType } from '@/types/inventory'
import { AdminPanel } from './admin-panel'

const MOVEMENT_KEYS: Record<MovementType, MessageKey> = {
  OPENING: 'admin.inv.movement.OPENING',
  RESERVE: 'admin.inv.movement.RESERVE',
  COMMIT: 'admin.inv.movement.COMMIT',
  RELEASE: 'admin.inv.movement.RELEASE',
  HANDOVER: 'admin.inv.movement.HANDOVER',
  RETURN_RECEIVE: 'admin.inv.movement.RETURN_RECEIVE',
  QC_PASS: 'admin.inv.movement.QC_PASS',
  ADJUST: 'admin.inv.movement.ADJUST',
  PO_RECEIVE_GOOD: 'admin.inv.movement.PO_RECEIVE_GOOD',
  PO_RECEIVE_DAMAGED: 'admin.inv.movement.PO_RECEIVE_DAMAGED',
  SUPPLIER_RETURN: 'admin.inv.movement.SUPPLIER_RETURN',
  TRANSFER_OUT: 'admin.inv.movement.TRANSFER_OUT',
  TRANSFER_IN_GOOD: 'admin.inv.movement.TRANSFER_IN_GOOD',
  TRANSFER_IN_DAMAGED: 'admin.inv.movement.TRANSFER_IN_DAMAGED',
}

const HISTORY_HEADINGS: MessageKey[] = [
  'admin.inv.type',
  'admin.inv.quantity',
  'admin.inv.by',
  'admin.inv.reason',
  'admin.inv.when',
]

const VALIDATION_KEYS: Partial<Record<string, MessageKey>> = {
  'Enter a SKU': 'admin.inv.valid.sku',
  'Choose a warehouse': 'admin.inv.valid.warehouse',
  'Quantity must be a whole number from 1 to 1,000,000': 'admin.inv.valid.qty',
  'Give a reason of at least 3 characters': 'admin.inv.valid.reasonShort',
  'The reason must be at most 500 characters': 'admin.inv.valid.reasonLong',
}

function openingStockFailure(error: unknown, t: I18nContextValue['t']): string {
  if (!(error instanceof ApiError)) return t('admin.inv.errorGeneric')
  if (error.status === 403) return t('admin.inv.outOfScope')
  if (error.code === 'OPENING_STOCK_ALREADY_RECORDED') return t('admin.inv.alreadyRecorded')
  if (error.code === 'VALIDATION_FAILED') return error.message
  if (error.status === 404) return t('admin.inv.errorNotFound')
  if (error.kind === 'network' || error.kind === 'timeout' || error.status === 503)
    return t('admin.inv.errorUnavailable')
  return t('admin.inv.errorGeneric')
}

export function MovementsPanel({
  skuId,
  warehouseId,
  onCancel,
}: {
  skuId: string
  warehouseId: string
  onCancel: () => void
}) {
  const { t, locale } = useI18n()
  const movements = useQuery({
    queryKey: ['admin-inventory-movements', skuId, warehouseId],
    queryFn: () => getMovements(skuId, warehouseId),
  })
  return (
    <AdminPanel title={t('admin.inv.historyTitle', { sku: skuId })} onCancel={onCancel} wide>
      <p className="mt-2 text-sm text-ink-2">
        {t('admin.inv.historySubtitle', { warehouse: warehouseId })}
      </p>
      <div className="relative mt-4 overflow-x-auto">
        {movements.isError ? (
          <FormAlert message={t('admin.inv.historyFailed')} />
        ) : !movements.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.inv.historyLoading')}
          </p>
        ) : movements.data.length === 0 ? (
          <p className="text-ink-2">{t('admin.inv.historyEmpty')}</p>
        ) : (
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.inv.movements')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {HISTORY_HEADINGS.map((heading) => (
                  <th key={heading} scope="col" className="font-label py-2 pr-3">
                    {t(heading)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {movements.data.map((movement) => (
                <tr key={movement.id} className="border-b border-rule align-top">
                  <td className="py-2 pr-3">{t(MOVEMENT_KEYS[movement.type])}</td>
                  <td className="py-2 pr-3">{movement.qty.toLocaleString(locale)}</td>
                  <td className="py-2 pr-3">{movement.actor}</td>
                  <td className="py-2 pr-3">{movement.reason}</td>
                  <td className="py-2">
                    {new Date(movement.at).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminPanel>
  )
}

export function OpeningStockPanel({
  warehouses,
  onDone,
  onCancel,
}: {
  warehouses: string[]
  onDone: (message: string) => void
  onCancel: () => void
}) {
  const { t } = useI18n()
  const [values, setValues] = useState({
    skuId: '',
    warehouseId: warehouses[0] ?? '',
    qty: '',
    reason: '',
  })
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string>()
  const fieldMessage = (text?: string) => {
    if (!text) return undefined
    const key = VALIDATION_KEYS[text]
    return key ? t(key) : text
  }
  const set = (field: keyof typeof values) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }))

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setFormError(undefined)
    const parsed = OpeningStockFormSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors)
      return
    }
    setErrors({})
    setBusy(true)
    try {
      await postOpeningStock(parsed.data)
      onDone(
        t('admin.inv.recorded', {
          qty: parsed.data.qty,
          sku: parsed.data.skuId,
          warehouse: parsed.data.warehouseId,
        })
      )
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0)
        setErrors({ ...error.fieldErrors })
      else setFormError(openingStockFailure(error, t))
      setBusy(false)
    }
  }

  const onText = (field: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    set(field)(e.target.value)

  return (
    <AdminPanel title={t('admin.inv.addOpening')} onCancel={onCancel}>
      <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-5" aria-busy={busy}>
        <FormAlert message={formError} />
        <TextField
          label={t('admin.inv.sku')}
          autoFocus
          value={values.skuId}
          error={fieldMessage(errors.skuId?.[0])}
          onChange={onText('skuId')}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="opening-warehouse" className="font-label text-sm text-ink">
            {t('admin.inv.warehouse')}
          </label>
          <select
            id="opening-warehouse"
            value={values.warehouseId}
            aria-invalid={errors.warehouseId ? true : undefined}
            onChange={(e) => set('warehouseId')(e.target.value)}
            className="h-11 w-full"
          >
            {warehouses.map((warehouse) => (
              <option key={warehouse} value={warehouse}>
                {warehouse}
              </option>
            ))}
          </select>
          {errors.warehouseId?.[0] && (
            <p role="alert" className="text-sm text-error">
              {fieldMessage(errors.warehouseId[0])}
            </p>
          )}
        </div>
        <TextField
          label={t('admin.inv.quantity')}
          inputMode="numeric"
          value={values.qty}
          hint={t('admin.inv.quantityHint')}
          error={fieldMessage(errors.qty?.[0])}
          onChange={onText('qty')}
        />
        <TextField
          label={t('admin.inv.reason')}
          value={values.reason}
          hint={t('admin.inv.reasonHint')}
          error={fieldMessage(errors.reason?.[0])}
          onChange={onText('reason')}
        />
        <button type="submit" disabled={busy} className="btn btn-primary self-start">
          {busy ? t('admin.inv.saving') : t('admin.inv.record')}
        </button>
      </form>
    </AdminPanel>
  )
}
