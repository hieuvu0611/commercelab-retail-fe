'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { receiveReturnedShipment } from '@/fulfillment/shipments-api'
import { useI18n } from '@/i18n'
import type { ShipmentDetail } from '@/types/fulfillment'

interface ParcelReturnPanelProps {
  shipment: ShipmentDetail
  onReceived: (updated: ShipmentDetail) => void
  onFailed: (error: unknown) => void
}

export function ParcelReturnPanel({ shipment, onReceived, onFailed }: ParcelReturnPanelProps) {
  const { t } = useI18n()
  const [counts, setCounts] = useState<Record<string, { passed: string; failed: string }>>({})
  const [problem, setProblem] = useState<string>()
  const lines = shipment.lines
    .map((line) => ({ skuId: line.skuId, outstanding: line.pickedQuantity - (line.deliveredQuantity ?? 0) }))
    .filter((line) => line.outstanding > 0)
  const countsOf = (skuId: string, outstanding: number) =>
    counts[skuId] ?? { passed: String(outstanding), failed: '0' }

  const receive = useMutation({
    mutationFn: (results: Parameters<typeof receiveReturnedShipment>[2]) =>
      receiveReturnedShipment(shipment.shipmentId, shipment.version, results),
    onSuccess: onReceived,
    onError: onFailed,
  })

  const submit = () => {
    const results = lines.map((line) => {
      const entry = countsOf(line.skuId, line.outstanding)
      return { skuId: line.skuId, passedQuantity: Number(entry.passed), failedQuantity: Number(entry.failed) }
    })
    const invalid = lines.find((line, index) => {
      const { passedQuantity, failedQuantity } = results[index]
      return (
        ![passedQuantity, failedQuantity].every((n) => Number.isInteger(n) && n >= 0) ||
        passedQuantity + failedQuantity !== line.outstanding
      )
    })
    if (invalid)
      return setProblem(t('admin.sales.parcelReturn.mismatch', { count: invalid.outstanding, sku: invalid.skuId }))
    setProblem(undefined)
    receive.mutate(results)
  }

  return (
    <div className="mt-4 flex max-w-[34rem] flex-col gap-3 rounded-control bg-paper-2 p-4">
      <h3 className="font-label text-sm text-ink">{t('admin.sales.parcelReturn.title')}</h3>
      {lines.map((line) => {
        const entry = countsOf(line.skuId, line.outstanding)
        return (
          <fieldset key={line.skuId} className="flex flex-wrap items-center gap-4 text-sm text-ink">
            <legend className="font-label">
              {t('admin.sales.parcelReturn.units', { sku: line.skuId, count: line.outstanding })}
            </legend>
            {(['passed', 'failed'] as const).map((kind) => (
              <label key={kind} className="flex items-center gap-1.5">
                <span>{t(`admin.sales.parcelReturn.${kind}`)}</span>
                <input
                  type="number"
                  min={0}
                  max={line.outstanding}
                  aria-label={t(`admin.sales.parcelReturn.${kind}For`, { sku: line.skuId })}
                  value={entry[kind]}
                  onChange={(event) =>
                    setCounts((prev) => ({ ...prev, [line.skuId]: { ...entry, [kind]: event.target.value } }))
                  }
                  className="h-8 w-16 rounded border border-rule bg-paper px-2 text-center"
                />
              </label>
            ))}
          </fieldset>
        )
      })}
      {problem && <FormAlert message={problem} />}
      <button type="button" className="btn btn-primary self-start" disabled={receive.isPending} onClick={submit}>
        {t(receive.isPending ? 'admin.sales.parcelReturn.receiving' : 'admin.sales.parcelReturn.receive')}
      </button>
    </div>
  )
}
