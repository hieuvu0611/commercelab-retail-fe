'use client'

import { holdsAny, WAREHOUSE_OPS_ROLES } from '@/configs/admin-access'
import { STOCK_HANDLING_ROLES } from '@/configs/admin-actions'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import {
  listPurchaseOrders,
  listReceivingInspections,
  PURCHASE_ORDERS_KEY,
  RECEIVING_INSPECTIONS_KEY,
  recordReceivingInspection,
} from '@/procurement/procurement-api'
import type { POStatus, PurchaseOrder } from '@/types/procurement'
import { useI18n, type MessageKey } from '@/i18n'
import { InventoryNav } from './inventory-nav'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { apiErrorMessage } from '@/services/api/error-message'

const PO_STATUS_KEYS: Record<POStatus, MessageKey> = {
  DRAFT: 'admin.recv.status.DRAFT',
  PENDING_APPROVAL: 'admin.recv.status.PENDING_APPROVAL',
  APPROVED: 'admin.recv.status.APPROVED',
  REJECTED: 'admin.recv.status.REJECTED',
  ORDERED: 'admin.recv.status.ORDERED',
  PARTIALLY_RECEIVED: 'admin.recv.status.PARTIALLY_RECEIVED',
  COMPLETED: 'admin.recv.status.COMPLETED',
  CANCELLED: 'admin.recv.status.CANCELLED',
}

interface LineInspectionInput {
  skuId: string
  orderedQty: number
  deliveredQty: number
  passedQty: number
  damagedQty: number
}

export function ReceivingAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={WAREHOUSE_OPS_ROLES} what={t('admin.recv.what')}>
      <ReceivingAdminView />
    </StaffOnly>
  )
}

function ReceivingAdminView() {
  const { data: session } = useSession()
  const canWrite = holdsAny(session?.user?.roles ?? [], STOCK_HANDLING_ROLES)
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [lineInputs, setLineInputs] = useState<LineInspectionInput[]>([])
  const [notes, setNotes] = useState<string>('')
  const [formError, setFormError] = useState<string>('')

  const { data: inspections = [], isLoading: loadingInspections } = useQuery({
    queryKey: RECEIVING_INSPECTIONS_KEY,
    queryFn: () => listReceivingInspections(),
  })

  const { data: approvedPOs = [], isLoading: loadingPOs } = useQuery({
    queryKey: PURCHASE_ORDERS_KEY,
    queryFn: () => listPurchaseOrders(),
    select: (orders) =>
      orders.filter((po) => po.status === 'APPROVED' || po.status === 'PARTIALLY_RECEIVED'),
  })

  const openInspectionModal = (po: PurchaseOrder) => {
    setSelectedPO(po)
    setNotes(t('admin.recv.defaultNotes', { id: po.poId }))
    setFormError('')
    setLineInputs(
      (po.lines ?? []).map((l) => ({
        skuId: l.skuId,
        orderedQty: l.orderedQty,
        deliveredQty: l.orderedQty,
        passedQty: l.orderedQty,
        damagedQty: 0,
      }))
    )
  }

  const receiveMutation = useMutation({
    mutationFn: recordReceivingInspection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RECEIVING_INSPECTIONS_KEY })
      queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_KEY })
      setSelectedPO(null)
      setFormError('')
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, t, 'admin.recv.failed')
      setFormError(msg)
    },
  })

  const handleUpdateLine = (index: number, field: keyof LineInspectionInput, value: number) => {
    setLineInputs((prev) => {
      const next = [...prev]
      const current = { ...next[index], [field]: Math.max(0, value) }
      if (field === 'deliveredQty') {
        current.passedQty = Math.max(0, current.deliveredQty - current.damagedQty)
      } else if (field === 'passedQty') {
        current.deliveredQty = current.passedQty + current.damagedQty
      } else if (field === 'damagedQty') {
        current.passedQty = Math.max(0, current.deliveredQty - current.damagedQty)
      }
      next[index] = current
      return next
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!selectedPO) return
    if (lineInputs.length === 0) {
      setFormError(t('admin.recv.noLines'))
      return
    }

    for (const l of lineInputs) {
      if (l.deliveredQty !== l.passedQty + l.damagedQty) {
        setFormError(
          t('admin.recv.lineMismatch', {
            sku: l.skuId,
            delivered: l.deliveredQty,
            passed: l.passedQty,
            damaged: l.damagedQty,
          })
        )
        return
      }
    }

    receiveMutation.mutate({
      poId: selectedPO.poId,
      notes,
      lines: lineInputs.map((l) => ({
        skuId: l.skuId,
        deliveredQty: l.deliveredQty,
        passedQty: l.passedQty,
        damagedQty: l.damagedQty,
      })),
    })
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader title={t('admin.recv.title')} intro={t('admin.recv.intro')} />

      <InventoryNav />

      {/* Ready POs section */}
      <div className="rounded-card border border-rule bg-paper p-5 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-ink">
          {t('admin.recv.awaiting')}
        </h2>
        {loadingPOs ? (
          <p className="text-sm text-ink-2">{t('admin.recv.loadingOrders')}</p>
        ) : approvedPOs.length === 0 ? (
          <p className="text-sm text-ink-2">{t('admin.recv.noOrders')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
                <tr>
                  <th className="px-3 py-2.5">{t('admin.recv.poNumber')}</th>
                  <th className="px-3 py-2.5">{t('admin.recv.supplier')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.warehouse')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.status')}</th>
                  <th className="px-3 py-2.5">{t('admin.recv.items')}</th>
                  <th className="px-3 py-2.5 text-right">{t('admin.inv.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {approvedPOs.map((po) => (
                  <tr key={po.poId} className="hover:bg-paper-2">
                    <td className="px-3 py-2.5 font-medium text-ink">{po.poId}</td>
                    <td className="px-3 py-2.5 text-ink">{po.supplierName || po.supplierId}</td>
                    <td className="px-3 py-2.5 text-ink-2">{po.warehouseId}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={po.status === 'PARTIALLY_RECEIVED' ? 'warning' : 'neutral'}>
                        {t(PO_STATUS_KEYS[po.status])}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 text-ink-2">
                      {(po.lines ?? []).map((l) => `${l.skuId} (x${l.orderedQty})`).join(', ')}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => openInspectionModal(po)}
                          className="btn-row"
                        >
                          {t('admin.recv.receive')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receiving & QC Modal / Drawer */}
      {selectedPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-3xl rounded-card border border-rule bg-paper p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-ink">
                  {t('admin.recv.modalTitle', { id: selectedPO.poId })}
                </h3>
                <p className="text-xs text-ink-2">
                  {t('admin.recv.modalSubtitle', {
                    warehouse: selectedPO.warehouseId,
                    supplier: selectedPO.supplierName || selectedPO.supplierId,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPO(null)}
                className="btn-row"
              >
                {t('admin.inv.close')}
              </button>
            </div>

            {formError && (
              <div className="rounded-card border border-error bg-error-soft p-3 text-sm text-error">
                {formError}
              </div>
            )}

            {/* SC09 & P01 Rule Callout */}
            <div className="rounded-card border border-rule bg-paper-2 p-4 text-sm text-ink-2 space-y-1">
              <div className="font-semibold text-ink">{t('admin.recv.ruleTitle')}</div>
              <div>{t('admin.recv.ruleAvailable')}</div>
              <div>{t('admin.recv.ruleMath')}</div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-rule bg-paper-2 text-ink font-semibold">
                    <tr>
                      <th className="p-2">{t('admin.inv.sku')}</th>
                      <th className="p-2">{t('admin.recv.ordered')}</th>
                      <th className="p-2">{t('admin.recv.delivered')}</th>
                      <th className="p-2">{t('admin.recv.passed')}</th>
                      <th className="p-2">{t('admin.recv.damaged')}</th>
                      <th className="p-2">{t('admin.recv.short')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {lineInputs.map((line, idx) => {
                      const short = Math.max(0, line.orderedQty - line.deliveredQty)
                      const mathValid = line.deliveredQty === line.passedQty + line.damagedQty
                      return (
                        <tr key={line.skuId} className={mathValid ? '' : 'bg-error-soft'}>
                          <td className="p-2 font-medium text-ink">{line.skuId}</td>
                          <td className="p-2 text-ink-2">{line.orderedQty.toLocaleString(locale)}</td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={line.deliveredQty}
                              onChange={(e) => handleUpdateLine(idx, 'deliveredQty', Number(e.target.value))}
                              className="w-20"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={line.passedQty}
                              onChange={(e) => handleUpdateLine(idx, 'passedQty', Number(e.target.value))}
                              className="w-20"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={line.damagedQty}
                              onChange={(e) => handleUpdateLine(idx, 'damagedQty', Number(e.target.value))}
                              className="w-20 text-error font-medium"
                            />
                          </td>
                          <td className="p-2 font-semibold text-warning">
                            {short > 0 ? t('admin.recv.shortCount', { count: short.toLocaleString(locale) }) : '0'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1">{t('admin.recv.notesLabel')}</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full"
                  placeholder={t('admin.recv.notesPlaceholder')}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setSelectedPO(null)}
                  className="btn btn-secondary"
                >
                  {t('admin.panel.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={receiveMutation.isPending}
                  className="btn btn-primary"
                >
                  {receiveMutation.isPending ? t('admin.recv.recording') : t('admin.recv.confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Completed Inspections History */}
      <div className="rounded-card border border-rule bg-paper p-5 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-ink">{t('admin.recv.history')}</h2>
        {loadingInspections ? (
          <p className="text-sm text-ink-2">{t('admin.recv.loadingHistory')}</p>
        ) : inspections.length === 0 ? (
          <p className="text-sm text-ink-2">{t('admin.recv.noHistory')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
                <tr>
                  <th className="px-3 py-2.5">{t('admin.recv.inspectionId')}</th>
                  <th className="px-3 py-2.5">{t('admin.recv.poNumber')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.warehouse')}</th>
                  <th className="px-3 py-2.5">{t('admin.recv.inspector')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.status')}</th>
                  <th className="px-3 py-2.5">{t('admin.recv.summary')}</th>
                  <th className="px-3 py-2.5">{t('admin.recv.date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {inspections.map((insp) => (
                  <tr key={insp.inspectionId} className="hover:bg-paper-2">
                    <td className="px-3 py-2.5 font-medium text-ink">{insp.inspectionId}</td>
                    <td className="px-3 py-2.5 text-ink">{insp.poId}</td>
                    <td className="px-3 py-2.5 text-ink-2">{insp.warehouseId}</td>
                    <td className="px-3 py-2.5 text-ink-2">{insp.inspectorId}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone="success">
                        {insp.status === 'COMPLETED' ? t('admin.recv.status.COMPLETED') : insp.status}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink-2">
                      {(insp.lines ?? []).map((l) => (
                        <div key={l.skuId}>
                          {t('admin.recv.lineSummary', {
                            sku: l.skuId,
                            passed: l.passedQty.toLocaleString(locale),
                            damaged: l.damagedQty.toLocaleString(locale),
                            short: l.shortQty.toLocaleString(locale),
                          })}
                        </div>
                      ))}
                    </td>
                    <td className="px-3 py-2.5 text-ink-2 text-xs">
                      {new Date(insp.createdAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
