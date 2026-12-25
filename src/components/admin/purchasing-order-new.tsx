'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { WAREHOUSES } from '@/configs/roles'
import { createPurchaseOrder, listSuppliers, PURCHASE_ORDERS_KEY, SUPPLIERS_KEY } from '@/procurement/procurement-api'
import type { PurchaseOrderLine } from '@/types/procurement'
import { useI18n } from '@/i18n'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { PURCHASE_CREATOR_ROLES } from '@/configs/admin-actions'
import { apiErrorMessage } from '@/services/api/error-message'

const SAMPLE_SKUS = [
  { id: 'SKU-BACKPACK-BLK', name: 'Everest Outdoor Backpack 20L - Black', defaultCost: 150_000 },
  { id: 'SKU-BACKPACK-BLU', name: 'Everest Outdoor Backpack 20L - Navy Blue', defaultCost: 150_000 },
  { id: 'SKU-BOTTLE-BLUE-500ML', name: 'Hydro Flask Vacuum Bottle 500ml - Blue', defaultCost: 100_000 },
  { id: 'SKU-BOTTLE-RED-500ML', name: 'Hydro Flask Vacuum Bottle 500ml - Red', defaultCost: 100_000 },
]

export function PurchasingOrderNew() {
  const { t } = useI18n()
  return (
    <StaffOnly role={PURCHASE_CREATOR_ROLES} what={t('admin.po.whatCreate')}>
      <PurchasingOrderForm />
    </StaffOnly>
  )
}

function PurchasingOrderForm() {
  const { t } = useI18n()
  const router = useRouter()
  const queryClient = useQueryClient()

  const { data: suppliers = [], isLoading: loadingSuppliers } = useQuery({
    queryKey: SUPPLIERS_KEY,
    queryFn: listSuppliers,
  })

  const [supplierId, setSupplierId] = useState<string>('')
  const [warehouseId, setWarehouseId] = useState<string>('WH-HCM-01')
  const [notes, setNotes] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string>('')

  const [lines, setLines] = useState<PurchaseOrderLine[]>([
    { skuId: 'SKU-BACKPACK-BLK', orderedQty: 100, unitCostVnd: 150_000 },
  ])

  const totalAmountVnd = lines.reduce((sum, l) => sum + (l.orderedQty || 0) * (l.unitCostVnd || 0), 0)

  const handleLineChange = (index: number, field: keyof PurchaseOrderLine, value: unknown) => {
    setLines((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const handleAddLine = () => {
    setLines((prev) => [...prev, { skuId: 'SKU-BOTTLE-BLUE-500ML', orderedQty: 50, unitCostVnd: 100_000 }])
  }

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 1) return
    setLines((prev) => prev.filter((_, i) => i !== index))
  }

  const mutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_KEY })
      router.push(`/admin/purchasing/orders/${data.poId}`)
    },
    onError: (err: unknown) => {
      const message = apiErrorMessage(err, t, 'admin.po.createFailed')
      setErrorMsg(message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    const effectiveSupplierId = supplierId || (suppliers[0]?.supplierId ?? '')
    if (!effectiveSupplierId) {
      setErrorMsg(t('admin.po.selectSupplier'))
      return
    }
    mutation.mutate({
      supplierId: effectiveSupplierId,
      warehouseId,
      notes,
      lines,
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={t('admin.po.newTitle')}
        intro={t('admin.po.newIntro')}
        actions={
          <Link href="/admin/purchasing" className="btn btn-secondary">
            {t('admin.po.back')}
          </Link>
        }
      />

      {errorMsg && (
        <div className="rounded-card border border-error bg-error-soft p-4 text-sm text-error">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header fields */}
        <div className="grid grid-cols-1 gap-4 rounded-card border border-rule bg-paper p-5 sm:grid-cols-2">
          <div>
            <label htmlFor="po-supplier" className="font-label block text-sm font-medium text-ink">
              {t('admin.po.supplierRequired')}
            </label>
            <select
              id="po-supplier"
              value={supplierId || (suppliers[0]?.supplierId ?? '')}
              onChange={(e) => setSupplierId(e.target.value)}
              className="mt-1 block w-full"
              disabled={loadingSuppliers}
            >
              {suppliers.map((s) => (
                <option key={s.supplierId} value={s.supplierId}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="po-warehouse" className="font-label block text-sm font-medium text-ink">
              {t('admin.po.destination')}
            </label>
            <select
              id="po-warehouse"
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="mt-1 block w-full"
            >
              {WAREHOUSES.map((wh) => (
                <option key={wh} value={wh}>
                  {wh}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="po-notes" className="font-label block text-sm font-medium text-ink">
              {t('admin.po.notes')}
            </label>
            <textarea
              id="po-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('admin.po.notesPlaceholder')}
              className="mt-1 block w-full"
            />
          </div>
        </div>

        {/* Lines */}
        <div className="rounded-card border border-rule bg-paper p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold text-ink">{t('admin.po.orderItems')}</h2>
            <button
              type="button"
              onClick={handleAddLine}
              className="btn-row"
            >
              {t('admin.po.addItem')}
            </button>
          </div>

          <div className="space-y-3">
            {lines.map((line, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-3 border-b border-rule-2 pb-3">
                <div className="flex-1 min-w-[200px]">
                  <label htmlFor={`sku-${idx}`} className="block text-xs font-medium text-ink-2">
                    {t('admin.po.skuProduct')}
                  </label>
                  <select
                    id={`sku-${idx}`}
                    value={line.skuId}
                    onChange={(e) => {
                      const selected = SAMPLE_SKUS.find((s) => s.id === e.target.value)
                      handleLineChange(idx, 'skuId', e.target.value)
                      if (selected) {
                        handleLineChange(idx, 'unitCostVnd', selected.defaultCost)
                      }
                    }}
                    className="mt-1 w-full"
                  >
                    {SAMPLE_SKUS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-28">
                  <label htmlFor={`qty-${idx}`} className="block text-xs font-medium text-ink-2">
                    {t('admin.inv.quantity')}
                  </label>
                  <input
                    id={`qty-${idx}`}
                    type="number"
                    min={1}
                    value={line.orderedQty}
                    onChange={(e) => handleLineChange(idx, 'orderedQty', parseInt(e.target.value, 10) || 0)}
                    className="mt-1 w-full text-right"
                  />
                </div>

                <div className="w-36">
                  <label htmlFor={`cost-${idx}`} className="block text-xs font-medium text-ink-2">
                    {t('admin.po.unitCostVnd')}
                  </label>
                  <input
                    id={`cost-${idx}`}
                    type="number"
                    min={0}
                    step={1000}
                    value={line.unitCostVnd}
                    onChange={(e) => handleLineChange(idx, 'unitCostVnd', parseInt(e.target.value, 10) || 0)}
                    className="mt-1 w-full text-right"
                  />
                </div>

                <div className="w-36 text-right">
                  <span className="block text-xs font-medium text-ink-2">{t('admin.po.lineTotal')}</span>
                  <span className="mt-2 block text-sm font-semibold text-ink">
                    {formatVnd((line.orderedQty || 0) * (line.unitCostVnd || 0))}
                  </span>
                </div>

                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveLine(idx)}
                    className="btn-row mt-4 text-error"
                  >
                    {t('admin.po.remove')}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Total summary */}
          <div className="mt-4 flex items-center justify-between border-t border-rule pt-4">
            <span className="text-base font-semibold text-ink">{t('admin.po.total')}</span>
            <span className="font-heading text-xl font-bold text-accent">{formatVnd(totalAmountVnd)}</span>
          </div>

          {/* Threshold alert */}
          <div className="mt-4 rounded border border-rule-2 bg-paper-2 p-3 text-xs text-ink-2">
            {totalAmountVnd <= 20_000_000 ? (
              <span className="text-ink font-medium">
                {t('admin.po.standardNotice')}
              </span>
            ) : (
              <span className="text-warning font-medium">
                {t('admin.po.highNotice')}
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            href="/admin/purchasing"
            className="btn btn-secondary"
          >
            {t('admin.panel.cancel')}
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="btn btn-primary"
          >
            {mutation.isPending ? t('admin.po.submitting') : t('admin.po.submit')}
          </button>
        </div>
      </form>
    </div>
  )
}
