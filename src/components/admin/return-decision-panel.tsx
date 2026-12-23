'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { decideReturnRefund } from '@/returns/backoffice-returns-api'
import { returnProblem } from '@/returns/return-state'
import type { BackofficeReturnDetail } from '@/types/returns'

interface ReturnDecisionPanelProps {
  rma: BackofficeReturnDetail
  onSaved: (message: string) => void
  onError: (message: string) => void
}

export function ReturnDecisionPanel({ rma, onSaved, onError }: ReturnDecisionPanelProps) {
  const [accepted, setAccepted] = useState<Record<string, number>>({})
  const [sellerFault, setSellerFault] = useState(false)
  const [note, setNote] = useState('')

  const decision = useMutation({
    mutationFn: () =>
      decideReturnRefund(rma.returnId, {
        lines: rma.lines.map((l) => ({ skuId: l.skuId, acceptedQuantity: accepted[l.skuId] ?? l.passedQuantity })),
        sellerFault,
        note: note.trim(),
      }),
    onSuccess: () => onSaved('Refund decision saved.'),
    onError: (err) => onError(returnProblem(err)),
  })

  return (
    <div className="w-full rounded-control bg-paper-2 p-4">
      <h3 className="font-label text-sm text-ink">Refund decision</h3>
      <p className="mt-1 text-xs text-muted">
        Passed units are accepted by default. Confirm a seller fault to accept failed units and refund shipping.
      </p>
      <div className="mt-3 space-y-3">
        {rma.lines.map((l) => (
          <label key={l.skuId} className="flex flex-wrap items-center gap-3 text-sm text-ink">
            <span className="font-label">{l.skuName}</span>
            <span className="text-xs text-muted">
              received {l.receivedQuantity} · passed {l.passedQuantity}
            </span>
            <input
              type="number"
              aria-label={`Accepted ${l.skuName}`}
              min={0}
              max={sellerFault ? l.receivedQuantity : l.passedQuantity}
              value={accepted[l.skuId] ?? l.passedQuantity}
              onChange={(e) => {
                const raw = parseInt(e.target.value, 10)
                setAccepted((prev) => ({ ...prev, [l.skuId]: Number.isNaN(raw) ? 0 : Math.max(0, raw) }))
              }}
              className="h-8 w-16 rounded border border-rule bg-paper px-2 text-center text-sm"
            />
          </label>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={sellerFault} onChange={(e) => setSellerFault(e.target.checked)} />
        Seller fault confirmed
      </label>
      <label className="mt-3 block text-sm text-ink">
        Note
        <textarea
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full rounded border border-rule bg-paper p-2 text-sm"
        />
      </label>
      <button
        type="button"
        disabled={decision.isPending}
        onClick={() => decision.mutate()}
        className="btn btn-primary mt-3"
      >
        {decision.isPending ? 'Saving…' : 'Save decision'}
      </button>
    </div>
  )
}
