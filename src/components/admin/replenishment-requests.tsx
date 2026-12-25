'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useCallback, useState } from 'react'
import { holdsAny } from '@/configs/admin-access'
import { PURCHASE_CREATOR_ROLES, REPLENISHMENT_APPROVER_ROLES } from '@/configs/admin-actions'
import { useI18n } from '@/i18n'
import {
  cancelReplenishment,
  decideReplenishment,
  listReplenishmentRequests,
  listSuppliers,
  LOW_STOCK_KEY,
  orderReplenishment,
  PURCHASE_ORDERS_KEY,
  REPLENISHMENTS_KEY,
  SUPPLIERS_KEY,
} from '@/procurement/procurement-api'
import type { ReplenishmentRequest, ReplenishmentStatus } from '@/types/procurement'
import { ReplenishmentDialog } from './replenishment-dialog'
import { StatusBadge, type StatusTone } from './status-badge'

const TONES: Record<ReplenishmentStatus, StatusTone> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  ORDERED: 'neutral',
  CANCELLED: 'neutral',
}

type Action = { request: ReplenishmentRequest; kind: 'approve' | 'reject' | 'order' | 'cancel' }

export function ReplenishmentRequests({
  warehouseId,
  linkedRequestId,
}: {
  warehouseId: string
  linkedRequestId?: string
}) {
  const { t } = useI18n()
  const user = useSession().data?.user
  const canDecide = holdsAny(user?.roles ?? [], REPLENISHMENT_APPROVER_ROLES)
  const canOrder = holdsAny(user?.roles ?? [], PURCHASE_CREATOR_ROLES)
  const [action, setAction] = useState<Action | null>(null)
  const query = useQuery({
    queryKey: [...REPLENISHMENTS_KEY, warehouseId],
    queryFn: () => listReplenishmentRequests(warehouseId),
  })
  const requests = query.data ?? []
  const close = () => setAction(null)
  const showLinkedRow = useCallback((row: HTMLTableRowElement | null) => row?.scrollIntoView?.({ block: 'center' }), [])

  return (
    <section className="rounded-card border border-rule bg-paper">
      <h2 className="font-heading border-b border-rule bg-paper-2 px-4 py-3 text-base font-semibold text-ink">
        {t('admin.repl.requestsTitle')}
      </h2>
      {query.isLoading ? (
        <p className="p-6 text-sm text-muted">{t('admin.repl.loading')}</p>
      ) : query.isError ? (
        <p className="p-6 text-sm text-error">{t('admin.repl.loadFailed')}</p>
      ) : requests.length === 0 ? (
        <p className="p-6 text-sm text-muted">{t('admin.repl.requestsEmpty')}</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule text-xs font-semibold text-ink-2">
              <tr>
                <th className="px-4 py-3">{t('admin.inv.sku')}</th>
                <th className="px-4 py-3 text-right">{t('admin.inv.quantity')}</th>
                <th className="px-4 py-3">{t('admin.inv.reason')}</th>
                <th className="px-4 py-3">{t('admin.repl.requestedBy')}</th>
                <th className="px-4 py-3">{t('admin.inv.status')}</th>
                <th className="px-4 py-3 text-right">{t('admin.inv.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {requests.map((request) => (
                <tr
                  key={request.requestId}
                  {...(request.requestId === linkedRequestId && {
                    ref: showLinkedRow,
                    'aria-current': true,
                    className: 'bg-warning-soft',
                  })}
                >
                  <td className="px-4 py-3 font-medium text-ink">{request.skuId}</td>
                  <td className="px-4 py-3 text-right text-ink">{request.quantity}</td>
                  <td className="px-4 py-3 text-ink-2">
                    {request.reason}
                    {request.decisionNote && <span className="block text-xs">{request.decisionNote}</span>}
                    {request.cancellationReason && <span className="block text-xs">{request.cancellationReason}</span>}
                    {request.cancellationCode && (
                      <span className="block text-xs">{t(`admin.repl.cancelled.${request.cancellationCode}`)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-2">{request.requestedBy}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={TONES[request.status]}>{t(`admin.repl.status.${request.status}`)}</StatusBadge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {request.status === 'PENDING' &&
                      canDecide &&
                      (request.requestedBy === user?.id ? (
                        <span className="text-xs text-muted">{t('admin.repl.secondPerson')}</span>
                      ) : (
                        <span className="inline-flex gap-2">
                          <button
                            type="button"
                            className="btn-row"
                            aria-label={t('admin.repl.approveFor', { id: request.requestId })}
                            onClick={() => setAction({ request, kind: 'approve' })}
                          >
                            {t('admin.repl.approve')}
                          </button>
                          <button
                            type="button"
                            className="btn-row text-error"
                            aria-label={t('admin.repl.rejectFor', { id: request.requestId })}
                            onClick={() => setAction({ request, kind: 'reject' })}
                          >
                            {t('admin.repl.reject')}
                          </button>
                        </span>
                      ))}
                    {request.status === 'APPROVED' && canOrder && (
                      <button
                        type="button"
                        className="btn-row"
                        aria-label={t('admin.repl.orderFor', { id: request.requestId })}
                        onClick={() => setAction({ request, kind: 'order' })}
                      >
                        {t('admin.repl.order')}
                      </button>
                    )}
                    {(request.status === 'PENDING' || request.status === 'APPROVED') &&
                      (canDecide || request.requestedBy === user?.id) && (
                        <button
                          type="button"
                          className="btn-row text-error"
                          aria-label={t('admin.repl.cancelFor', { id: request.requestId })}
                          onClick={() => setAction({ request, kind: 'cancel' })}
                        >
                          {t('admin.repl.cancel')}
                        </button>
                      )}
                    {request.poId && (
                      <Link href={`/admin/purchasing/orders/${request.poId}`} className="text-accent hover:underline">
                        {request.poId}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {action?.kind === 'order' && <OrderDialog request={action.request} onClose={close} />}
      {action?.kind === 'cancel' && <CancelDialog request={action.request} onClose={close} />}
      {(action?.kind === 'approve' || action?.kind === 'reject') && (
        <DecisionDialog request={action.request} decision={action.kind} onClose={close} />
      )}
    </section>
  )
}

function useRefresh(onClose: () => void) {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: REPLENISHMENTS_KEY })
    queryClient.invalidateQueries({ queryKey: LOW_STOCK_KEY })
    queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_KEY })
    onClose()
  }
}

function DecisionDialog({
  request,
  decision,
  onClose,
}: {
  request: ReplenishmentRequest
  decision: 'approve' | 'reject'
  onClose: () => void
}) {
  const { t } = useI18n()
  const [note, setNote] = useState('')
  const refresh = useRefresh(onClose)
  const decide = useMutation({ mutationFn: decideReplenishment, onSuccess: refresh })
  const isApproval = decision === 'approve'

  return (
    <ReplenishmentDialog
      title={t(isApproval ? 'admin.repl.approveTitle' : 'admin.repl.rejectTitle', { id: request.requestId })}
      submitLabel={t(isApproval ? 'admin.repl.confirmApprove' : 'admin.repl.confirmReject')}
      isBusy={decide.isPending}
      error={decide.error}
      onClose={onClose}
      onSubmit={() => decide.mutate({ requestId: request.requestId, action: decision, note: note.trim() })}
    >
      <label className="block text-sm text-ink">
        {t('admin.repl.note')}
        <textarea
          rows={2}
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="mt-1 block w-full"
        />
      </label>
    </ReplenishmentDialog>
  )
}

function CancelDialog({ request, onClose }: { request: ReplenishmentRequest; onClose: () => void }) {
  const { t } = useI18n()
  const [reason, setReason] = useState('')
  const refresh = useRefresh(onClose)
  const cancel = useMutation({ mutationFn: cancelReplenishment, onSuccess: refresh })

  return (
    <ReplenishmentDialog
      title={t('admin.repl.cancelTitle', { id: request.requestId })}
      submitLabel={t('admin.repl.confirmCancel')}
      isBusy={cancel.isPending}
      error={cancel.error}
      onClose={onClose}
      onSubmit={() => cancel.mutate({ requestId: request.requestId, reason: reason.trim() })}
    >
      <label className="block text-sm text-ink">
        {t('admin.repl.cancelReason')}
        <textarea
          rows={2}
          required
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="mt-1 block w-full"
        />
      </label>
    </ReplenishmentDialog>
  )
}

function OrderDialog({ request, onClose }: { request: ReplenishmentRequest; onClose: () => void }) {
  const { t } = useI18n()
  const { data: suppliers = [] } = useQuery({ queryKey: SUPPLIERS_KEY, queryFn: listSuppliers })
  const [supplierId, setSupplierId] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [notes, setNotes] = useState(request.reason)
  const refresh = useRefresh(onClose)
  const order = useMutation({ mutationFn: orderReplenishment, onSuccess: refresh })
  const chosenSupplierId = supplierId || (suppliers[0]?.supplierId ?? '')

  return (
    <ReplenishmentDialog
      title={t('admin.repl.orderTitle', { quantity: request.quantity, sku: request.skuId })}
      submitLabel={t('admin.repl.orderConfirm')}
      isBusy={order.isPending || !chosenSupplierId}
      error={order.error}
      onClose={onClose}
      onSubmit={() =>
        order.mutate({
          requestId: request.requestId,
          supplierId: chosenSupplierId,
          unitCostVnd: Number(unitCost),
          notes: notes.trim(),
        })
      }
    >
      <label className="block text-sm text-ink">
        {t('admin.po.supplier')}
        <select
          value={chosenSupplierId}
          onChange={(event) => setSupplierId(event.target.value)}
          className="mt-1 block w-full"
        >
          {suppliers.map((supplier) => (
            <option key={supplier.supplierId} value={supplier.supplierId}>
              {supplier.name} ({supplier.code})
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-ink">
        {t('admin.po.unitCostVnd')}
        <input
          type="number"
          min={0}
          max={1_000_000_000}
          required
          value={unitCost}
          onChange={(event) => setUnitCost(event.target.value)}
          className="mt-1 block w-full"
        />
      </label>
      <label className="block text-sm text-ink">
        {t('admin.po.notes')}
        <textarea rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-1 block w-full" />
      </label>
    </ReplenishmentDialog>
  )
}
