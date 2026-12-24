'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { createExchangeOrder } from '@/returns/backoffice-returns-api'
import { useI18n } from '@/i18n'
import type { BackofficeReturnDetail } from '@/types/returns'
import { useReturnProblem } from './sales-display'

interface ReturnExchangePanelProps {
  rma: BackofficeReturnDetail
  onSaved: (message: string) => void
  onError: (message: string) => void
}

export function ReturnExchangePanel({ rma, onSaved, onError }: ReturnExchangePanelProps) {
  const { t } = useI18n()
  const returnProblem = useReturnProblem()
  const [skus, setSkus] = useState<Record<string, string>>({})
  const [sellerFault, setSellerFault] = useState(false)
  const eligible = rma.lines.filter((l) => (sellerFault ? l.receivedQuantity : l.passedQuantity) > 0)
  const lines = eligible.map((l) => ({ skuId: l.skuId, replacementSkuId: (skus[l.skuId] ?? '').trim() }))
  const complete = lines.length > 0 && lines.every((l) => l.replacementSkuId)

  const exchange = useMutation({
    mutationFn: () => createExchangeOrder(rma.returnId, { lines, sellerFault }),
    onSuccess: (data) => onSaved(t('admin.sales.exchange.created', { id: data.linkedOrderId ?? '' })),
    onError: (err) => onError(returnProblem(err)),
  })

  return (
    <div className="w-full rounded-control bg-paper-2 p-4">
      <h3 className="font-label text-sm text-ink">{t('admin.sales.exchange.title')}</h3>
      <p className="mt-1 text-xs text-muted">{t('admin.sales.exchange.hint')}</p>
      <div className="mt-3 space-y-3">
        {eligible.map((l) => (
          <label key={l.skuId} className="flex flex-wrap items-center gap-3 text-sm text-ink">
            <span>{t('admin.sales.exchange.replacementFor', { name: l.skuName })}</span>
            <input
              type="text"
              value={skus[l.skuId] ?? ''}
              onChange={(e) => setSkus((prev) => ({ ...prev, [l.skuId]: e.target.value }))}
              className="h-8 rounded border border-rule bg-paper px-2 text-sm"
            />
          </label>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={sellerFault} onChange={(e) => setSellerFault(e.target.checked)} />
        {t('admin.sales.decision.sellerFault')}
      </label>
      <button
        type="button"
        disabled={!complete || exchange.isPending}
        onClick={() => exchange.mutate()}
        className="btn btn-secondary mt-3"
      >
        {t(exchange.isPending ? 'admin.sales.exchange.creating' : 'admin.sales.exchange.create')}
      </button>
    </div>
  )
}
