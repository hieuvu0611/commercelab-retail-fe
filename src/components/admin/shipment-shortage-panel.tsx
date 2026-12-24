'use client'

import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { reportShortage } from '@/fulfillment/shipments-api'
import { useI18n } from '@/i18n'
import type { ShipmentDetail, ShipmentLine } from '@/types/fulfillment'
import { AdminPanel } from './admin-panel'
import { useShipmentProblem } from './sales-display'

/** Reports that a SKU of the pick list cannot be found in good condition; the shipment is blocked and never dispatched. */
export function ShortagePanel({
  shipmentId,
  lines,
  version,
  onCancel,
  onDone,
  onFailed,
}: {
  shipmentId: string
  lines: ShipmentLine[]
  version: number
  onCancel: () => void
  onDone: (shipment: ShipmentDetail) => void
  onFailed: (error: unknown) => void
}) {
  const { t } = useI18n()
  const shipmentProblem = useShipmentProblem()
  const [skuId, setSkuId] = useState(lines[0]?.skuId ?? '')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string>()
  const report = useMutation({
    mutationFn: () => {
      // The whole unpicked rest of the line is missing.
      const line = lines.find((entry) => entry.skuId === skuId)
      const missing = line ? line.orderedQuantity - line.pickedQuantity : 0
      return reportShortage(shipmentId, {
        skuId,
        quantity: missing,
        reason: reason.trim(),
        version,
      })
    },
    onSuccess: onDone,
    onError: (failure) => {
      setError(shipmentProblem(failure))
      onFailed(failure)
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!reason.trim()) return setError(t('admin.sales.shortage.needReason'))
    setError(undefined)
    report.mutate()
  }

  return (
    <AdminPanel title={t('admin.sales.shortage.title')} onCancel={onCancel}>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4" noValidate>
        <p className="text-sm text-ink-2">
          {t('admin.sales.shortage.body')}
        </p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shortage-sku" className="font-label text-sm text-ink">
            SKU
          </label>
          <select
            id="shortage-sku"
            value={skuId}
            onChange={(event) => setSkuId(event.target.value)}
            className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-ink"
          >
            {lines.map((line) => (
              <option key={line.skuId} value={line.skuId}>
                {line.skuId}
              </option>
            ))}
          </select>
        </div>
        <TextField
          label={t('admin.sales.shortage.reason')}
          value={reason}
          maxLength={500}
          onChange={(event) => setReason(event.target.value)}
        />
        <FormAlert message={error} />
        <div>
          <button type="submit" className="btn btn-primary" disabled={report.isPending}>
            {t('admin.sales.shortage.block')}
          </button>
        </div>
      </form>
    </AdminPanel>
  )
}
