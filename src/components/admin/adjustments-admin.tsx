'use client'

import { ADJUSTMENT_ROLES } from '@/configs/admin-access'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import {
  decideStockAdjustment,
  listStockAdjustments,
  STOCK_ADJUSTMENTS_KEY,
} from '@/procurement/procurement-api'
import type { StockAdjustment } from '@/types/procurement'
import { useI18n, type MessageKey } from '@/i18n'
import { InventoryNav } from './inventory-nav'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'
import { apiErrorMessage } from '@/services/api/error-message'

const FIRST_APPROVAL_LABEL = {
  OPS_MGR: 'admin.adj.roleOperations',
  FINANCE_MGR: 'admin.adj.roleFinance',
} as const

const STATUS_KEYS: Record<StockAdjustment['status'], MessageKey> = {
  PENDING_APPROVAL: 'admin.adj.status.PENDING_APPROVAL',
  APPROVED: 'admin.adj.status.APPROVED',
  REJECTED: 'admin.adj.status.REJECTED',
}

const STATUS_TONES: Record<StockAdjustment['status'], StatusTone> = {
  PENDING_APPROVAL: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
}

export function AdjustmentsAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={ADJUSTMENT_ROLES} what={t('admin.adj.what')}>
      <AdjustmentsAdminView />
    </StaffOnly>
  )
}

function AdjustmentsAdminView() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const currentUserId = session?.user?.id ?? ''

  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [rejectItem, setRejectItem] = useState<StockAdjustment | null>(null)
  const [rejectNote, setRejectNote] = useState<string>('')
  const [actionError, setActionError] = useState<string>('')

  const { data: adjustments = [], isLoading } = useQuery({
    queryKey: STOCK_ADJUSTMENTS_KEY,
    queryFn: () => listStockAdjustments(),
  })

  const decideMutation = useMutation({
    mutationFn: ({
      id,
      action,
      note,
    }: {
      id: string
      action: 'APPROVE' | 'REJECT'
      note?: string
    }) => decideStockAdjustment(id, action, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STOCK_ADJUSTMENTS_KEY })
      setRejectItem(null)
      setRejectNote('')
      setActionError('')
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, t, 'admin.adj.actionFailed')
      setActionError(msg)
    },
  })

  const filtered = adjustments.filter((adj) => {
    if (statusFilter === 'ALL') return true
    return adj.status === statusFilter
  })

  const handleApprove = (adj: StockAdjustment) => {
    setActionError('')
    decideMutation.mutate({ id: adj.adjustmentId, action: 'APPROVE' })
  }

  const handleConfirmReject = () => {
    if (!rejectItem) return
    setActionError('')
    decideMutation.mutate({ id: rejectItem.adjustmentId, action: 'REJECT', note: rejectNote.trim() })
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader title={t('admin.adj.title')} intro={t('admin.adj.intro')} />

      <InventoryNav />

      {/* Threshold Guide */}
      <div className="rounded-card border border-rule bg-paper-2 p-4 text-sm text-ink-2 space-y-1">
        <div className="font-semibold text-ink">{t('admin.adj.limits')}</div>
        <ul className="list-disc pl-4 space-y-0.5">
          <li>
            <span className="font-medium">{t('admin.adj.standardLabel')}</span> {t('admin.adj.standardRule')}
          </li>
          <li>
            <span className="font-medium">{t('admin.adj.highLabel')}</span> {t('admin.adj.highRule')}
          </li>
          <li>
            <span className="font-bold text-error">{t('admin.adj.secondLabel')}</span> {t('admin.adj.secondRule')}
          </li>
        </ul>
      </div>

      {actionError && (
        <div className="rounded-card border border-error bg-error-soft p-3 text-sm text-error">
          {actionError}
        </div>
      )}

      {/* Reject Modal */}
      {rejectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-6 shadow-xl space-y-4 text-sm">
            <h3 className="font-heading text-lg font-bold text-ink">
              {t('admin.adj.rejectTitle', { id: rejectItem.adjustmentId })}
            </h3>
            <p className="text-ink-2">
              {t('admin.adj.rejectIntro', { sku: rejectItem.skuId, diff: rejectItem.diffQty.toLocaleString(locale) })}
            </p>
            <div>
              <label className="block font-semibold text-ink mb-1">{t('admin.adj.rejectReason')}</label>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder={t('admin.adj.rejectPlaceholder')}
                className="w-full"
                required
              />
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-rule">
              <button
                type="button"
                onClick={() => setRejectItem(null)}
                className="btn btn-secondary"
              >
                {t('admin.panel.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={decideMutation.isPending}
                className="btn btn-secondary text-error"
              >
                {decideMutation.isPending ? t('admin.adj.rejecting') : t('admin.adj.confirmReject')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter and List */}
      <div className="rounded-card border border-rule bg-paper p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold text-ink">{t('admin.adj.list')}</h2>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-label text-ink">{t('admin.adj.statusFilter')}</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">{t('admin.adj.allStatuses')}</option>
              <option value="PENDING_APPROVAL">{t('admin.adj.optionPending')}</option>
              <option value="APPROVED">{t('admin.adj.optionApproved')}</option>
              <option value="REJECTED">{t('admin.adj.optionRejected')}</option>
            </select>
          </label>
        </div>

        {isLoading ? (
          <p className="text-sm text-ink-2">{t('admin.adj.loading')}</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-ink-2">{t('admin.adj.empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
                <tr>
                  <th className="px-3 py-2.5">{t('admin.adj.id')}</th>
                  <th className="px-3 py-2.5">{t('admin.adj.skuWarehouse')}</th>
                  <th className="px-3 py-2.5">{t('admin.adj.discrepancy')}</th>
                  <th className="px-3 py-2.5">{t('admin.adj.value')}</th>
                  <th className="px-3 py-2.5">{t('admin.adj.maker')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.status')}</th>
                  <th className="px-3 py-2.5 text-right">{t('admin.adj.approvalAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {filtered.map((adj) => {
                  const isMaker = currentUserId && adj.makerId === currentUserId
                  const gaveFirstApproval = currentUserId && adj.firstCheckerId === currentUserId
                  const isApproved = adj.status === 'APPROVED'
                  const isPending = adj.status === 'PENDING_APPROVAL'

                  return (
                    <tr key={adj.adjustmentId} className="hover:bg-paper-2">
                      <td className="px-3 py-2.5 font-medium text-ink">
                        <div>{adj.adjustmentId}</div>
                        <div className="text-[11px] text-ink-2 font-mono">{adj.stocktakeId}</div>
                      </td>
                      <td className="px-3 py-2.5 text-ink">
                        <div className="font-mono font-medium">{adj.skuId}</div>
                        <div className="text-xs text-ink-2">{adj.warehouseId}</div>
                      </td>
                      <td className="px-3 py-2.5 font-bold">
                        {adj.diffQty < 0 ? (
                          <span className="text-error">
                            {t('admin.adj.shortage', { qty: adj.diffQty.toLocaleString(locale) })}
                          </span>
                        ) : (
                          <span className="text-ink">
                            {t('admin.adj.surplus', { qty: adj.diffQty.toLocaleString(locale) })}
                          </span>
                        )}
                        <div className="text-[11px] font-normal text-ink-2">
                          {adj.requiresJointApproval ? t('admin.adj.highImpact') : t('admin.adj.standard')}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-ink font-medium">
                        {formatVnd(Math.abs(adj.diffAmountVnd))}
                      </td>
                      <td className="px-3 py-2.5 text-ink-2 text-xs">
                        <div>{adj.makerId}</div>
                        {adj.checkerId && <div className="text-ink">{t('admin.adj.checker', { name: adj.checkerId })}</div>}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={STATUS_TONES[adj.status]}>
                          {t(STATUS_KEYS[adj.status])}
                        </StatusBadge>
                        {isPending && adj.firstCheckerRole && (
                          <div className="mt-1 text-[11px] text-ink-2">
                            {t('admin.adj.firstApproval', { role: t(FIRST_APPROVAL_LABEL[adj.firstCheckerRole]) })}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {isPending && (
                          <div className="flex items-center justify-end gap-2">
                            {isMaker ? (
                              <button
                                type="button"
                                disabled
                                title={t('admin.adj.selfTitle')}
                                className="btn-row"
                              >
                                {t('admin.adj.selfBlocked')}
                              </button>
                            ) : (
                              <>
                                {!gaveFirstApproval && (
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(adj)}
                                    disabled={decideMutation.isPending}
                                    className="btn-row"
                                  >
                                    {t('admin.adj.approve')}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setRejectItem(adj)}
                                  disabled={decideMutation.isPending}
                                  className="btn-row text-error"
                                >
                                  {t('admin.adj.reject')}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                        {!isPending && (
                          <span className="text-xs text-ink-2">
                            {isApproved ? t('admin.adj.ledgerAdjusted') : t('admin.adj.countRejected')}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
