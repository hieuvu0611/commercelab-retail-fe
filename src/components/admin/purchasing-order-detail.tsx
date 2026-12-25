'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { formatVnd } from '@/catalog/money'
import { approvePurchaseOrder, getPurchaseOrder, purchaseOrderKey, rejectPurchaseOrder, LOW_STOCK_KEY, PURCHASE_ORDERS_KEY, REPLENISHMENTS_KEY } from '@/procurement/procurement-api'
import type { POStatus } from '@/types/procurement'
import { useI18n, type MessageKey } from '@/i18n'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'
import { holdsAny, PROCUREMENT_ROLES } from '@/configs/admin-access'
import { purchaseApproverRoles } from '@/configs/admin-actions'
import { apiErrorMessage } from '@/services/api/error-message'

const STATUS_LABELS: Record<POStatus, { labelKey: MessageKey; tone: StatusTone }> = {
  DRAFT: { labelKey: 'admin.po.status.DRAFT', tone: 'neutral' },
  PENDING_APPROVAL: { labelKey: 'admin.po.status.PENDING_APPROVAL', tone: 'warning' },
  APPROVED: { labelKey: 'admin.po.status.APPROVED', tone: 'success' },
  REJECTED: { labelKey: 'admin.po.status.REJECTED', tone: 'danger' },
  ORDERED: { labelKey: 'admin.po.status.ORDERED', tone: 'neutral' },
  PARTIALLY_RECEIVED: { labelKey: 'admin.po.status.PARTIALLY_RECEIVED', tone: 'warning' },
  COMPLETED: { labelKey: 'admin.po.status.COMPLETED', tone: 'success' },
  CANCELLED: { labelKey: 'admin.po.status.CANCELLED', tone: 'neutral' },
}

interface PurchasingOrderDetailProps {
  poId: string
}

export function PurchasingOrderDetail({ poId }: PurchasingOrderDetailProps) {
  const { t } = useI18n()
  return (
    <StaffOnly role={PROCUREMENT_ROLES} what={t('admin.po.whatDetail')}>
      <PurchasingOrderDetailView poId={poId} />
    </StaffOnly>
  )
}

function PurchasingOrderDetailView({ poId }: PurchasingOrderDetailProps) {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()

  const [rejectReason, setRejectReason] = useState<string>('')
  const [showRejectModal, setShowRejectModal] = useState<boolean>(false)
  const [actionError, setActionError] = useState<string>('')

  const { data: po, isLoading, error } = useQuery({
    queryKey: purchaseOrderKey(poId),
    queryFn: () => getPurchaseOrder(poId),
  })

  const approveMutation = useMutation({
    mutationFn: () => approvePurchaseOrder(poId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKey(poId) })
      queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_KEY })
      setActionError('')
    },
    onError: (err: unknown) => {
      const message = apiErrorMessage(err, t, 'admin.po.approvalFailed')
      setActionError(message)
    },
  })

  const rejectMutation = useMutation({
    mutationFn: (reason: string) => rejectPurchaseOrder(poId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKey(poId) })
      queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_KEY })
      queryClient.invalidateQueries({ queryKey: REPLENISHMENTS_KEY })
      queryClient.invalidateQueries({ queryKey: LOW_STOCK_KEY })
      setShowRejectModal(false)
      setActionError('')
    },
    onError: (err: unknown) => {
      const message = apiErrorMessage(err, t, 'admin.po.rejectionFailed')
      setActionError(message)
    },
  })

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-muted">{t('admin.po.detailLoading')}</div>
  }

  if (error || !po) {
    return <div className="p-8 text-center text-sm text-error">{t('admin.po.detailFailed', { id: poId })}</div>
  }

  const currentUserId = session?.user?.id || session?.user?.name || session?.user?.email
  const canDecide = holdsAny(session?.user?.roles ?? [], purchaseApproverRoles(po.totalAmountVnd))
  const isMaker = Boolean(currentUserId && po.createdBy === currentUserId)
  const badge = STATUS_LABELS[po.status]
  const isHighValue = po.totalAmountVnd > 20_000_000

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Bar */}
      <PageHeader
        title={po.poId}
        intro={
          <>
            <StatusBadge tone={badge?.tone}>{badge ? t(badge.labelKey) : po.status}</StatusBadge>{' '}
            <span>
              {t('admin.po.createdOn', {
                name: po.createdBy,
                date: new Date(po.createdAt).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US'),
              })}
            </span>
          </>
        }
        actions={
          <Link href="/admin/purchasing" className="btn btn-secondary">
            {t('admin.po.back')}
          </Link>
        }
      />

      {po.replenishmentRequestId && (
        <Link
          href={`/admin/purchasing/replenishment?${new URLSearchParams({ warehouseId: po.warehouseId, requestId: po.replenishmentRequestId })}`}
          className="text-sm text-accent hover:underline"
        >
          {t('admin.po.fromReplenishment', { id: po.replenishmentRequestId })}
        </Link>
      )}

      {actionError && (
        <div className="rounded-card border border-error bg-error-soft p-4 text-sm text-error">
          {actionError}
        </div>
      )}

      {/* Threshold & Maker-Checker alerts */}
      <div className="space-y-3">
        <div className={`rounded-card border p-4 text-sm ${isHighValue ? 'border-rule bg-warning-soft text-warning' : 'border-rule bg-paper-2 text-ink-2'}`}>
          <div className="font-semibold">
            {isHighValue ? t('admin.po.highTitle') : t('admin.po.standardTitle')}
          </div>
          <p className="mt-1 text-xs">
            {isHighValue ? t('admin.po.highRule') : t('admin.po.standardRule')}
          </p>
        </div>

        {po.status === 'PENDING_APPROVAL' && isMaker && (
          <div className="rounded-card border border-error bg-error-soft p-4 text-sm text-error">
            <strong>{t('admin.po.secondLabel')}</strong> {t('admin.po.secondText')}
          </div>
        )}
      </div>

      {/* Summary card */}
      <div className="grid grid-cols-2 gap-4 rounded-card border border-rule bg-paper p-5 sm:grid-cols-4">
        <div>
          <span className="block text-xs font-medium text-ink-2">{t('admin.po.supplier')}</span>
          <span className="font-medium text-ink">{po.supplierName || po.supplierId}</span>
        </div>
        <div>
          <span className="block text-xs font-medium text-ink-2">{t('admin.inv.warehouse')}</span>
          <span className="font-medium text-ink">{po.warehouseId}</span>
        </div>
        <div>
          <span className="block text-xs font-medium text-ink-2">{t('admin.po.totalAmount')}</span>
          <span className="font-heading text-lg font-bold text-accent">{formatVnd(po.totalAmountVnd)}</span>
        </div>
        <div>
          <span className="block text-xs font-medium text-ink-2">{t('admin.po.approvedBy')}</span>
          <span className="font-medium text-ink">{po.approvedBy ? `${po.approvedBy}` : '—'}</span>
        </div>
      </div>

      {/* Lines Table */}
      <div className="rounded-card border border-rule bg-paper">
        <div className="border-b border-rule bg-paper-2 px-4 py-3">
          <h2 className="font-heading text-base font-semibold text-ink">{t('admin.po.lines')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
              <tr>
                <th className="px-4 py-3">{t('admin.inv.sku')}</th>
                <th className="px-4 py-3 text-right">{t('admin.po.ordered')}</th>
                <th className="px-4 py-3 text-right">{t('admin.po.unitCost')}</th>
                <th className="px-4 py-3 text-right">{t('admin.po.lineTotal')}</th>
                <th className="px-4 py-3 text-right">{t('admin.po.received')}</th>
                <th className="px-4 py-3 text-right">{t('admin.po.damaged')}</th>
                <th className="px-4 py-3 text-right">{t('admin.po.short')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {po.lines.map((l, i) => (
                <tr key={i} className="hover:bg-paper-2">
                  <td className="px-4 py-3 font-medium text-ink">{l.skuId}</td>
                  <td className="px-4 py-3 text-right font-semibold text-ink">{l.orderedQty.toLocaleString(locale)}</td>
                  <td className="px-4 py-3 text-right text-ink-2">{formatVnd(l.unitCostVnd)}</td>
                  <td className="px-4 py-3 text-right font-medium text-ink">{formatVnd(l.orderedQty * l.unitCostVnd)}</td>
                  <td className="px-4 py-3 text-right text-success font-medium">{(l.receivedQty || 0).toLocaleString(locale)}</td>
                  <td className="px-4 py-3 text-right text-warning font-medium">{(l.damagedQty || 0).toLocaleString(locale)}</td>
                  <td className="px-4 py-3 text-right text-error font-medium">{(l.shortQty || 0).toLocaleString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons for Pending Approval */}
      {po.status === 'PENDING_APPROVAL' && canDecide && (
        <div className="flex justify-end gap-3 rounded-card border border-rule bg-paper p-4">
          <button
            type="button"
            onClick={() => setShowRejectModal(true)}
            className="btn btn-secondary text-error"
          >
            {t('admin.po.reject')}
          </button>
          <button
            type="button"
            disabled={Boolean(isMaker) || approveMutation.isPending}
            onClick={() => approveMutation.mutate()}
            className="btn btn-primary"
          >
            {approveMutation.isPending
              ? t('admin.po.approving')
              : isMaker
                ? t('admin.po.selfBlocked')
                : t('admin.po.approve')}
          </button>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-5 shadow-lg">
            <h3 className="font-heading text-lg font-semibold text-ink">{t('admin.po.rejectTitle')}</h3>
            <p className="mt-1 text-sm text-ink-2">{t('admin.po.rejectHint')}</p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={t('admin.po.rejectPlaceholder')}
              className="mt-3 block w-full"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="btn btn-secondary"
              >
                {t('admin.panel.cancel')}
              </button>
              <button
                type="button"
                disabled={rejectMutation.isPending}
                onClick={() => rejectMutation.mutate(rejectReason)}
                className="btn btn-secondary text-error"
              >
                {rejectMutation.isPending ? t('admin.po.rejecting') : t('admin.po.confirmReject')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
