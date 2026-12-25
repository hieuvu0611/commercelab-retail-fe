'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import {
  createSupplierReturn,
  dispatchSupplierReturn,
  listSupplierReturns,
  listSuppliers,
  SUPPLIER_RETURNS_KEY,
  SUPPLIERS_KEY,
} from '@/procurement/procurement-api'
import type { SupplierReturn } from '@/types/procurement'
import { WAREHOUSES } from '@/configs/roles'
import { useI18n, type MessageKey } from '@/i18n'
import { InventoryNav } from './inventory-nav'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { holdsAny, WAREHOUSE_OPS_ROLES } from '@/configs/admin-access'
import { STOCK_HANDLING_ROLES } from '@/configs/admin-actions'
import { apiErrorMessage } from '@/services/api/error-message'

const STATUS_KEYS: Record<SupplierReturn['status'], MessageKey> = {
  DRAFT: 'admin.rtv.status.DRAFT',
  DISPATCHED: 'admin.rtv.status.DISPATCHED',
  COMPLETED: 'admin.rtv.status.COMPLETED',
  CANCELLED: 'admin.rtv.status.CANCELLED',
}

export function SupplierReturnsAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={WAREHOUSE_OPS_ROLES} what={t('admin.rtv.what')}>
      <SupplierReturnsAdminView />
    </StaffOnly>
  )
}

function SupplierReturnsAdminView() {
  const { data: session } = useSession()
  const canWrite = holdsAny(session?.user?.roles ?? [], STOCK_HANDLING_ROLES)
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [dispatchReturnItem, setDispatchReturnItem] = useState<SupplierReturn | null>(null)
  const [trackingNumber, setTrackingNumber] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [warehouseId, setWarehouseId] = useState(WAREHOUSES[0] || 'WH-HCM-01')
  const [skuId, setSkuId] = useState('SKU-BACKPACK-BLK')
  const [quantity, setQuantity] = useState(5)
  const [editedReason, setReason] = useState<string>()
  const reason = editedReason ?? t('admin.rtv.defaultReason')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState('')

  const { data: returns = [], isLoading: loadingReturns } = useQuery({
    queryKey: SUPPLIER_RETURNS_KEY,
    queryFn: () => listSupplierReturns(),
  })

  const { data: suppliers = [] } = useQuery({
    queryKey: SUPPLIERS_KEY,
    queryFn: listSuppliers,
  })

  const createMutation = useMutation({
    mutationFn: createSupplierReturn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUPPLIER_RETURNS_KEY })
      setShowCreateModal(false)
      setFormError('')
      setNotes('')
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, t, 'admin.rtv.createFailed')
      setFormError(msg)
    },
  })

  const dispatchMutation = useMutation({
    mutationFn: ({ returnId, tracking }: { returnId: string; tracking?: string }) =>
      dispatchSupplierReturn(returnId, tracking),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUPPLIER_RETURNS_KEY })
      setDispatchReturnItem(null)
      setTrackingNumber('')
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, t, 'admin.rtv.dispatchFailed')
      setFormError(msg)
    },
  })

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!supplierId) {
      setFormError(t('admin.rtv.selectSupplierError'))
      return
    }
    if (!skuId.trim() || quantity <= 0) {
      setFormError(t('admin.rtv.invalidLine'))
      return
    }

    createMutation.mutate({
      supplierId,
      warehouseId,
      notes,
      lines: [
        {
          skuId: skuId.trim(),
          quantity,
          reason,
        },
      ],
    })
  }

  const handleConfirmDispatch = () => {
    if (!dispatchReturnItem) return
    dispatchMutation.mutate({
      returnId: dispatchReturnItem.returnId,
      tracking: trackingNumber.trim() || undefined,
    })
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title={t('admin.rtv.title')}
        intro={t('admin.rtv.intro')}
        actions={
          canWrite && <button
            type="button"
            onClick={() => {
              setShowCreateModal(true)
              if (suppliers.length > 0 && !supplierId) {
                setSupplierId(suppliers[0].supplierId)
              }
            }}
            className="btn btn-primary"
          >
            {t('admin.rtv.create')}
          </button>
        }
      />

      <InventoryNav />

      {/* Return to vendor policy alert */}
      <div className="rounded-card border border-rule bg-paper-2 p-4 text-sm text-ink-2 space-y-1">
        <div className="font-semibold text-ink">{t('admin.rtv.ruleTitle')}</div>
        <div>{t('admin.rtv.rule')}</div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-lg rounded-card border border-rule bg-paper p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h3 className="font-heading text-lg font-bold text-ink">{t('admin.rtv.newTitle')}</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="btn-row"
              >
                {t('admin.inv.close')}
              </button>
            </div>

            {formError && (
              <div className="rounded-card border border-error bg-error-soft p-3 text-xs text-error">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-ink mb-1">{t('admin.rtv.targetSupplier')}</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full"
                  required
                >
                  <option value="">{t('admin.rtv.selectSupplier')}</option>
                  {suppliers.map((s) => (
                    <option key={s.supplierId} value={s.supplierId}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">{t('admin.inv.warehouse')}</label>
                <select
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(e.target.value)}
                  className="w-full"
                >
                  {WAREHOUSES.map((wh) => (
                    <option key={wh} value={wh}>
                      {wh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-ink mb-1">{t('admin.inv.sku')}</label>
                  <input
                    type="text"
                    value={skuId}
                    onChange={(e) => setSkuId(e.target.value)}
                    className="w-full font-mono"
                    placeholder="SKU-BACKPACK-BLK"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink mb-1">{t('admin.rtv.quantity')}</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">{t('admin.rtv.reason')}</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full"
                  placeholder={t('admin.rtv.reasonPlaceholder')}
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">{t('admin.inv.notes')}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full"
                  placeholder={t('admin.rtv.notesPlaceholder')}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  {t('admin.panel.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn btn-primary"
                >
                  {createMutation.isPending ? t('admin.rtv.saving') : t('admin.rtv.submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispatch Modal */}
      {dispatchReturnItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-6 shadow-xl space-y-4 text-sm">
            <h3 className="font-heading text-lg font-bold text-ink">
              {t('admin.rtv.dispatchTitle', { id: dispatchReturnItem.returnId })}
            </h3>
            <p className="text-ink-2">
              {t('admin.rtv.dispatchText', {
                supplier: dispatchReturnItem.supplierName || dispatchReturnItem.supplierId,
                qty: (dispatchReturnItem.lines ?? [])
                  .reduce((s, l) => s + l.quantity, 0)
                  .toLocaleString(locale),
              })}
            </p>

            <div>
              <label className="block font-semibold text-ink mb-1">{t('admin.rtv.trackingLabel')}</label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="VNPOST-RTV-987654"
                className="w-full"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-rule">
              <button
                type="button"
                onClick={() => setDispatchReturnItem(null)}
                className="btn btn-secondary"
              >
                {t('admin.panel.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDispatch}
                disabled={dispatchMutation.isPending}
                className="btn btn-primary"
              >
                {dispatchMutation.isPending ? t('admin.rtv.dispatching') : t('admin.rtv.confirmDispatch')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Returns List */}
      <div className="rounded-card border border-rule bg-paper p-5 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-ink">{t('admin.rtv.list')}</h2>
        {loadingReturns ? (
          <p className="text-sm text-ink-2">{t('admin.rtv.loading')}</p>
        ) : returns.length === 0 ? (
          <p className="text-sm text-ink-2">{t('admin.rtv.empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
                <tr>
                  <th className="px-3 py-2.5">{t('admin.rtv.id')}</th>
                  <th className="px-3 py-2.5">{t('admin.rtv.supplier')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.warehouse')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.status')}</th>
                  <th className="px-3 py-2.5">{t('admin.rtv.skus')}</th>
                  <th className="px-3 py-2.5">{t('admin.rtv.tracking')}</th>
                  <th className="px-3 py-2.5 text-right">{t('admin.inv.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {returns.map((ret) => (
                  <tr key={ret.returnId} className="hover:bg-paper-2">
                    <td className="px-3 py-2.5 font-medium text-ink">{ret.returnId}</td>
                    <td className="px-3 py-2.5 text-ink">{ret.supplierName || ret.supplierId}</td>
                    <td className="px-3 py-2.5 text-ink-2">{ret.warehouseId}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={ret.status === 'DISPATCHED' ? 'success' : 'warning'}>
                        {t(STATUS_KEYS[ret.status])}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink-2">
                      {(ret.lines ?? []).map((l) => (
                        <div key={l.skuId}>
                          {l.skuId} (x{l.quantity}) - {l.reason}
                        </div>
                      ))}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink font-mono">
                      {ret.trackingNumber || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {canWrite && ret.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => setDispatchReturnItem(ret)}
                          className="btn-row"
                        >
                          {t('admin.rtv.dispatch')}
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
    </div>
  )
}
