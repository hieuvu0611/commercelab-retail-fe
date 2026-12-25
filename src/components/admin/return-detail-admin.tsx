'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import {
  approveBackofficeReturn,
  decideApproval,
  disburseRefund,
  getBackofficeReturn,
  listApprovals,
  receiveBackofficeReturn,
  rejectBackofficeReturn,
  requestRefundApproval,
  STAFF_APPROVALS_KEY,
  STAFF_RETURNS_KEY,
  staffReturnKey,
  submitQcBackofficeReturn,
} from '@/returns/backoffice-returns-api'
import { useI18n } from '@/i18n'
import { ReturnDecisionPanel } from './return-decision-panel'
import { ReturnExchangePanel } from './return-exchange-panel'
import { holdsAny, RETURN_STAFF_ROLES } from '@/configs/admin-access'
import {
  canDecideApproval,
  RETURN_REFUND_ROLES,
  RETURN_SUPPORT_ROLES,
  RETURN_WAREHOUSE_ROLES,
} from '@/configs/admin-actions'
import { ORDER_VIEW_ROLES } from '@/orders/staff-roles'
import { PageHeader } from './page-header'
import { RETURN_STATUS_TONES, isMessageKey, useDateTime, useReturnProblem } from './sales-display'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'

export function ReturnDetailAdmin({ rmaId }: { rmaId: string }) {
  const { t } = useI18n()
  return (
    <StaffOnly role={RETURN_STAFF_ROLES} what={t('admin.sales.rma.what')}>
      <ReturnWorkbench rmaId={rmaId} />
    </StaffOnly>
  )
}

const LINE_COLUMNS = [
  ['item', 'py-2 pr-4 font-label'],
  ['requested', 'py-2 pr-4 font-label'],
  ['received', 'py-2 pr-4 font-label'],
  ['pass', 'py-2 pr-4 font-label text-success'],
  ['fail', 'py-2 pr-4 font-label text-error'],
  ['paid', 'py-2 text-right font-label'],
] as const

function ReturnWorkbench({ rmaId }: { rmaId: string }) {
  const { t } = useI18n()
  const dateTime = useDateTime()
  const returnProblem = useReturnProblem()
  const labelOr = (key: string, fallback: string) => (isMessageKey(key) ? t(key) : fallback)
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const currentUserId = session?.user?.id ?? ''
  const roles = session?.user?.roles ?? []
  const canSupport = holdsAny(roles, RETURN_SUPPORT_ROLES)
  const canHandleParcel = holdsAny(roles, RETURN_WAREHOUSE_ROLES)
  const canReadOrders = holdsAny(roles, ORDER_VIEW_ROLES)

  const [qcInputs, setQcInputs] = useState<Record<string, { passed: number; failed: number }>>({})
  const [rejectNote, setRejectNote] = useState('')
  const [approvalReason, setApprovalReason] = useState('')
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [feedback, setFeedback] = useState<string>()

  const rmaQuery = useQuery({
    queryKey: staffReturnKey(rmaId),
    queryFn: () => getBackofficeReturn(rmaId),
  })

  const approvalsQuery = useQuery({
    queryKey: STAFF_APPROVALS_KEY,
    queryFn: () => listApprovals(),
  })

  const rma = rmaQuery.data
  const refundApprovals = approvalsQuery.data?.filter(
    (a) => a.requestType === 'RETURN_REFUND' && a.rmaId === rmaId && a.amountVnd === rma?.refund?.amountVnd
  )
  const pendingApproval = refundApprovals?.find((a) => a.status === 'PENDING')
  const approvedRecord = refundApprovals?.find((a) => a.status === 'APPROVED')

  const invalidate = (msg?: string) => {
    setProblem(undefined)
    if (msg) setFeedback(msg)
    void queryClient.invalidateQueries({ queryKey: staffReturnKey(rmaId) })
    void queryClient.invalidateQueries({ queryKey: STAFF_RETURNS_KEY })
    void queryClient.invalidateQueries({ queryKey: STAFF_APPROVALS_KEY })
  }

  const approveReturnMutation = useMutation({
    mutationFn: () => approveBackofficeReturn(rmaId),
    onSuccess: () => invalidate(t('admin.sales.rma.msg.approved')),
    onError: (err) => setProblem(returnProblem(err)),
  })

  const receiveMutation = useMutation({
    mutationFn: () => receiveBackofficeReturn(rmaId),
    onSuccess: () => invalidate(t('admin.sales.rma.msg.received')),
    onError: (err) => setProblem(returnProblem(err)),
  })

  const qcMutation = useMutation({
    mutationFn: () => {
      if (!rma) return Promise.reject(new Error(t('admin.sales.rma.noRecord')))
      const results = rma.lines.map((l) => {
        const rawPassed = qcInputs[l.skuId]?.passed ?? l.quantity
        const passedQuantity = Math.min(l.quantity, Math.max(0, Math.trunc(rawPassed)))
        const rawFailed = qcInputs[l.skuId]?.failed ?? l.quantity - passedQuantity
        const failedQuantity = Math.min(l.quantity, Math.max(0, Math.trunc(rawFailed)))
        return {
          skuId: l.skuId,
          passedQuantity,
          failedQuantity,
        }
      })
      const invalidLine = rma.lines.find((l, idx) => {
        const r = results[idx]
        return r.passedQuantity + r.failedQuantity !== l.quantity
      })
      if (invalidLine) {
        return Promise.reject(
          new Error(t('admin.sales.rma.qcMismatch', { count: invalidLine.quantity, sku: invalidLine.skuId }))
        )
      }
      return submitQcBackofficeReturn(rmaId, results)
    },
    onSuccess: () => invalidate(t('admin.sales.rma.msg.qcSaved')),
    onError: (err) => setProblem(returnProblem(err)),
  })

  const refundMutation = useMutation({
    mutationFn: () => disburseRefund(rmaId),
    onSuccess: () => invalidate(t('admin.sales.rma.msg.refunded')),
    onError: (err) => setProblem(returnProblem(err)),
  })

  const requestApprovalMutation = useMutation({
    mutationFn: () => requestRefundApproval(rmaId, approvalReason),
    onSuccess: () => {
      setShowApprovalModal(false)
      invalidate(t('admin.sales.rma.msg.requested'))
    },
    onError: (err) => setProblem(returnProblem(err)),
  })

  const decideApprovalMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'APPROVE' | 'REJECT' }) =>
      decideApproval(id, action, 'Verified by checker'),
    onSuccess: (_, vars) =>
      invalidate(
        t(vars.action === 'APPROVE' ? 'admin.sales.rma.msg.approvalApproved' : 'admin.sales.rma.msg.approvalRejected')
      ),
    onError: (err) => setProblem(returnProblem(err)),
  })

  const rejectMutation = useMutation({
    mutationFn: () => rejectBackofficeReturn(rmaId, rejectNote),
    onSuccess: () => {
      setShowRejectModal(false)
      invalidate(t('admin.sales.rma.msg.rejected'))
    },
    onError: (err) => setProblem(returnProblem(err)),
  })

  if (rmaQuery.isLoading) {
    return <p role="status" className="mt-6 text-ink-2">{t('admin.sales.rma.loading')}</p>
  }

  if (rmaQuery.isError || !rma) {
    return (
      <div className="flex flex-col gap-3">
        <PageHeader
          title={t('admin.sales.rma.genericTitle')}
          actions={
            <Link href="/admin/returns" className="btn-row">
              {t('admin.sales.rma.backToReturns')}
            </Link>
          }
        />
        <FormAlert message={t('admin.sales.rma.loadError')} />
      </div>
    )
  }

  const isHighValue = (rma.refund?.amountVnd ?? 0) > 500000
  const linkedOrderId = rma.linkedOrderId === `CLAIM-${rmaId}` ? undefined : rma.linkedOrderId
  const inspected = rma.status === 'QC_PASSED' || rma.status === 'QC_FAILED'
  const awaitingDecision = inspected && !rma.decidedAt && !linkedOrderId
  const refundable = Boolean(rma.decidedAt) && (inspected || rma.status === 'REFUND_PENDING')
  const canDisburse =
    !rma.linkedOrderId &&
    refundable &&
    rma.refund !== null &&
    rma.refund.status !== 'COMPLETED' &&
    (!isHighValue || approvedRecord !== undefined)

  return (
    <div className="flex max-w-[56rem] flex-col gap-6">
      {/* Header Info */}
      <PageHeader
        title={t('admin.sales.rma.title', { id: rma.returnId })}
        intro={
          <>
            <span className="mr-2">
              <StatusBadge tone={RETURN_STATUS_TONES[rma.status]}>
                {t(`admin.sales.returnStatus.${rma.status}`)}
              </StatusBadge>
            </span>
            {t('admin.sales.rma.order')}{' '}
            {canReadOrders ? (
              <Link href={`/admin/orders/${encodeURIComponent(rma.orderId)}`} className="text-accent underline">
                {rma.orderId}
              </Link>
            ) : (
              <span>{rma.orderId}</span>
            )}{' '}
            · {t('admin.sales.rma.warehouse')} <strong>{rma.warehouseId}</strong> ·{' '}
            {t('admin.sales.rma.customer', { id: rma.userId })}
            <span className="block text-xs text-muted">
              {t('admin.sales.rma.createdReason', {
                time: dateTime(rma.createdAt),
                reason: labelOr(`admin.sales.returnReason.${rma.reason}`, rma.reason),
              })}
            </span>
          </>
        }
        actions={
          <Link href="/admin/returns" className="btn-row">
            {t('admin.sales.rma.backToQueue')}
          </Link>
        }
      />

      {feedback && (
        <div className="border-l-4 border-success bg-paper-2 p-3 text-sm text-ink">
          {feedback}
        </div>
      )}

      {problem && (
        <div className="mt-2">
          <FormAlert message={problem} />
        </div>
      )}

      {rma.rejectionNote && (
        <div className="border-l-4 border-error bg-paper-2 p-4 text-sm text-ink">
          <strong>{t('admin.sales.rma.rejectionNotice')}</strong> {rma.rejectionNote}
        </div>
      )}

      {linkedOrderId && (
        <div className="border-l-4 border-accent bg-paper-2 p-4 text-sm text-ink">
          <strong>{t('admin.sales.rma.linkedOrder')} </strong>
          {canReadOrders ? (
            <Link href={`/admin/orders/${encodeURIComponent(linkedOrderId)}`} className="text-accent underline font-bold">
              {linkedOrderId}
            </Link>
          ) : (
            <span className="font-bold">{linkedOrderId}</span>
          )}
          <p className="mt-1 text-ink-2">
            {t('admin.sales.rma.linkedNote')}
          </p>
        </div>
      )}

      {/* Items Section */}
      <section aria-labelledby="rma-items-title" className="rounded-card border border-rule bg-paper p-5">
        <h2 id="rma-items-title" className="font-label text-lg text-ink">
          {t('admin.sales.rma.lines')}
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {LINE_COLUMNS.map(([column, style]) => (
                  <th key={column} className={style}>
                    {t(`admin.sales.rma.col.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rma.lines.map((l) => (
                <tr key={l.skuId}>
                  <td className="py-3 pr-4">
                    <p className="font-label text-ink">{l.skuName}</p>
                    <p className="text-xs text-muted">SKU {l.skuId}</p>
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{l.quantity}</td>
                  <td className="py-3 pr-4 tabular-nums">{l.receivedQuantity}</td>
                  <td className="py-3 pr-4 tabular-nums font-semibold text-success">{l.passedQuantity}</td>
                  <td className="py-3 pr-4 tabular-nums font-semibold text-error">{l.failedQuantity}</td>
                  <td className="py-3 text-right tabular-nums">{formatVnd(l.allocatedUnitPaidVnd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Refund Breakdown */}
      {rma.refund && (
        <section aria-labelledby="rma-refund-title" className="rounded-card border border-rule bg-paper p-5">
          <h2 id="rma-refund-title" className="font-label text-lg text-ink">
            {t('admin.sales.rma.refundTitle')}
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-control bg-paper-2 p-3 text-sm">
              <span className="text-muted block text-xs">{t('admin.sales.rma.goodsAmount')}</span>
              <span className="font-bold text-ink text-base">{formatVnd(rma.refund.goodsVnd)}</span>
            </div>
            <div className="rounded-control bg-paper-2 p-3 text-sm">
              <span className="text-muted block text-xs">{t('admin.sales.rma.shippingRefund')}</span>
              <span className="font-bold text-ink text-base">{formatVnd(rma.refund.shippingVnd)}</span>
            </div>
            <div className="rounded-control bg-paper-2 p-3 text-sm border border-rule-2">
              <span className="text-muted block text-xs">{t('admin.sales.rma.totalRefund')}</span>
              <span className="font-bold text-accent text-base">{formatVnd(rma.refund.amountVnd)}</span>
              <span className="block text-xs font-semibold text-ink mt-0.5">
                {t('admin.sales.rma.refundStatusLine', {
                  status: t(`admin.sales.refundState.${rma.refund.status}`),
                })}
              </span>
            </div>
          </div>
          {isHighValue && (
            <p className="mt-2 text-xs text-ink-2">
              {t('admin.sales.rma.highValueNote')}
            </p>
          )}
        </section>
      )}

      {/* Action Workbench */}
      <section aria-labelledby="rma-actions-title" className="rounded-card border border-rule bg-paper p-5">
        <h2 id="rma-actions-title" className="font-label text-lg text-ink">
          {t('admin.sales.rma.actions')}
        </h2>

        <div className="mt-4 flex flex-wrap gap-4">
          {canSupport && rma.status === 'REQUESTED' && (
            <button
              type="button"
              disabled={approveReturnMutation.isPending}
              onClick={() => approveReturnMutation.mutate()}
              className="btn btn-primary"
            >
              {t('admin.sales.rma.approve')}
            </button>
          )}

          {/* Action 1: Receive Parcel */}
          {canHandleParcel && (rma.status === 'REQUESTED' || rma.status === 'APPROVED') && (
            <button
              type="button"
              disabled={receiveMutation.isPending}
              onClick={() => receiveMutation.mutate()}
              className="btn btn-primary"
            >
              {t(receiveMutation.isPending ? 'admin.sales.rma.receiving' : 'admin.sales.rma.receive')}
            </button>
          )}

          {/* Action 2: QC Inspection */}
          {canHandleParcel && rma.status === 'RECEIVED' && (
            <div className="w-full rounded-control bg-paper-2 p-4">
              <h3 className="font-label text-sm text-ink">{t('admin.sales.rma.qcTitle')}</h3>
              <p className="text-xs text-muted mt-1">
                {t('admin.sales.rma.qcHint')}
              </p>
              <div className="mt-3 space-y-3">
                {rma.lines.map((l) => {
                  const currentPassed = qcInputs[l.skuId]?.passed ?? l.quantity
                  const currentFailed = qcInputs[l.skuId]?.failed ?? 0
                  return (
                    <div key={l.skuId} className="flex items-center gap-4 text-sm">
                      <span className="w-48 font-label text-ink">
                        {t('admin.sales.rma.qcLine', { name: l.skuName, count: l.quantity })}
                      </span>
                      <label className="flex items-center gap-1.5 text-xs text-ink">
                        <span>{t('admin.sales.rma.passed')}</span>
                        <input
                          type="number"
                          min={0}
                          max={l.quantity}
                          value={currentPassed}
                          onChange={(e) => {
                            const raw = parseInt(e.target.value, 10)
                            const p = Number.isNaN(raw) ? 0 : Math.min(l.quantity, Math.max(0, raw))
                            setQcInputs((prev) => ({
                              ...prev,
                              [l.skuId]: { passed: p, failed: l.quantity - p },
                            }))
                          }}
                          className="h-8 w-16 rounded border border-rule bg-paper px-2 text-center text-sm"
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-ink">
                        <span>{t('admin.sales.rma.failed')}</span>
                        <input
                          type="number"
                          min={0}
                          max={l.quantity}
                          value={currentFailed}
                          onChange={(e) => {
                            const raw = parseInt(e.target.value, 10)
                            const f = Number.isNaN(raw) ? 0 : Math.min(l.quantity, Math.max(0, raw))
                            setQcInputs((prev) => ({
                              ...prev,
                              [l.skuId]: { passed: l.quantity - f, failed: f },
                            }))
                          }}
                          className="h-8 w-16 rounded border border-rule bg-paper px-2 text-center text-sm"
                        />
                      </label>
                    </div>
                  )
                })}
              </div>
              <button
                type="button"
                disabled={qcMutation.isPending}
                onClick={() => qcMutation.mutate()}
                className="btn btn-primary mt-4"
              >
                {t(qcMutation.isPending ? 'admin.sales.rma.qcSubmitting' : 'admin.sales.rma.qcSubmit')}
              </button>
            </div>
          )}

          {/* Action 3: Disburse Refund */}
          {canDisburse && holdsAny(roles, RETURN_REFUND_ROLES) && (
            <button
              type="button"
              disabled={refundMutation.isPending}
              onClick={() => refundMutation.mutate()}
              className="btn btn-primary"
            >
              {refundMutation.isPending
                ? t('admin.sales.rma.disbursing')
                : t('admin.sales.rma.disburse', { amount: formatVnd(rma.refund?.amountVnd ?? 0) })}
            </button>
          )}

          {/* Action 4: Request Maker-Checker Approval */}
          {canSupport &&
            refundable &&
            isHighValue &&
            !rma.linkedOrderId &&
            !approvedRecord &&
            !pendingApproval && (
              <button
                type="button"
                onClick={() => setShowApprovalModal(true)}
                className="btn btn-secondary"
              >
                {t('admin.sales.rma.requestHighValueShort')}
              </button>
            )}

          {canSupport && awaitingDecision && !linkedOrderId && (
            <ReturnDecisionPanel key={`decision-${rma.updatedAt}`} rma={rma} onSaved={invalidate} onError={setProblem} />
          )}

          {canSupport && awaitingDecision && (
            <ReturnExchangePanel rma={rma} onSaved={invalidate} onError={setProblem} />
          )}

          {/* Action 6: Reject RMA */}
          {canSupport && (rma.status === 'REQUESTED' || rma.status === 'APPROVED') && !rma.linkedOrderId && (
            <button
              type="button"
              onClick={() => setShowRejectModal(true)}
              className="btn btn-secondary text-error"
            >
              {t('admin.sales.rma.reject')}
            </button>
          )}
        </div>

        {/* Checker Decision Box if Pending Approval exists */}
        {pendingApproval && (
          <div className="mt-4 rounded-card border-2 border-accent bg-paper-2 p-4">
            <h3 className="font-bold text-ink">
              {t('admin.sales.rma.pendingApproval', { id: pendingApproval.id })}
            </h3>
            <p className="text-xs text-ink-2 mt-1">
              {t('admin.sales.rma.maker')} <strong>{pendingApproval.makerUserId}</strong> ·{' '}
              {t('admin.sales.rma.amountReason', {
                amount: formatVnd(pendingApproval.amountVnd),
                reason: pendingApproval.reason ?? '',
              })}
            </p>
            {Boolean(currentUserId) && pendingApproval.makerUserId === currentUserId ? (
              <p className="mt-2 text-xs text-error font-semibold">
                {t('admin.sales.rma.selfProposed')}
              </p>
            ) : canDecideApproval(roles, pendingApproval) && (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={decideApprovalMutation.isPending}
                  onClick={() =>
                    decideApprovalMutation.mutate({ id: pendingApproval.id, action: 'APPROVE' })
                  }
                  className="btn btn-primary text-xs"
                >
                  {t('admin.sales.rma.approveRefund')}
                </button>
                <button
                  type="button"
                  disabled={decideApprovalMutation.isPending}
                  onClick={() =>
                    decideApprovalMutation.mutate({ id: pendingApproval.id, action: 'REJECT' })
                  }
                  className="btn btn-secondary text-xs text-error"
                >
                  {t('admin.sales.rma.rejectShort')}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Audit History */}
      <section aria-labelledby="rma-history-title" className="rounded-card border border-rule bg-paper p-5">
        <h2 id="rma-history-title" className="font-label text-lg text-ink">
          {t('admin.sales.rma.history')}
        </h2>
        <ol className="mt-3 flex flex-col border-l border-rule-2 pl-4 space-y-3">
          {rma.history.map((event, idx) => (
            <li key={idx} className="text-sm">
              <span className="font-semibold text-ink">{labelOr(`admin.sales.history.${event.type}`, event.type)}</span>{' '}
              {t('admin.sales.rma.by')}{' '}
              <span className="text-muted">{event.actor}</span>
              <p className="text-xs text-muted">{dateTime(event.at)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Reject Modal */}
      {showRejectModal && (
        <div role="dialog" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card bg-paper p-6 shadow-xl">
            <h3 className="text-lg font-bold text-ink">{t('admin.sales.rma.reject')}</h3>
            <p className="text-xs text-muted mt-1">{t('admin.sales.rma.rejectBody')}</p>
            <textarea
              rows={3}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder={t('admin.sales.rma.rejectPlaceholder')}
              className="mt-3 w-full rounded border border-rule p-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="btn btn-secondary text-sm"
              >
                {t('admin.sales.rma.cancel')}
              </button>
              <button
                type="button"
                disabled={rejectMutation.isPending || !rejectNote.trim()}
                onClick={() => rejectMutation.mutate()}
                className="btn border-error bg-error text-sm text-paper"
              >
                {t(rejectMutation.isPending ? 'admin.sales.rma.rejecting' : 'admin.sales.rma.confirmReject')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Approval Modal */}
      {showApprovalModal && (
        <div role="dialog" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card bg-paper p-6 shadow-xl">
            <h3 className="text-lg font-bold text-ink">{t('admin.sales.rma.requestTitle')}</h3>
            <p className="text-xs text-muted mt-1">
              {t('admin.sales.rma.requestBody', { amount: formatVnd(rma.refund?.amountVnd ?? 0) })}
            </p>
            <textarea
              rows={3}
              value={approvalReason}
              onChange={(e) => setApprovalReason(e.target.value)}
              placeholder={t('admin.sales.rma.requestPlaceholder')}
              className="mt-3 w-full rounded border border-rule p-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowApprovalModal(false)}
                className="btn btn-secondary text-sm"
              >
                {t('admin.sales.rma.cancel')}
              </button>
              <button
                type="button"
                disabled={requestApprovalMutation.isPending}
                onClick={() => requestApprovalMutation.mutate()}
                className="btn btn-primary text-sm"
              >
                {t(requestApprovalMutation.isPending ? 'admin.sales.rma.submitting' : 'admin.sales.rma.submitRequest')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
