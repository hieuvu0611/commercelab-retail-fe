'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState, type FormEvent } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import {
  STAFF_APPROVALS_KEY,
  exceptionalRefundsKey,
  listExceptionalRefunds,
  payExceptionalRefund,
  requestExceptionalRefund,
} from '@/returns/backoffice-returns-api'
import { useI18n } from '@/i18n'
import type { ExceptionalRefund } from '@/types/returns'
import { StatusBadge, type StatusTone } from './status-badge'
import { apiErrorMessage } from '@/services/api/error-message'

const REQUEST_ROLES = ['CSKH', 'SUPPORT_AGENT', 'SUPPORT_LEAD', 'OPS_MGR', 'ADMIN']
export const REFUND_PAY_ROLES = ['FINANCE', 'FINANCE_MGR', 'ADMIN']

function stateKey(refund: ExceptionalRefund) {
  if (refund.status === 'PAID') return 'admin.sales.exceptional.state.paid'
  if (refund.status === 'PAYING') return 'admin.sales.exceptional.state.paying'
  if (refund.approvalStatus === 'REJECTED') return 'admin.sales.exceptional.state.rejected'
  if (refund.approvalStatus === 'APPROVED') return 'admin.sales.exceptional.state.approved'
  return 'admin.sales.exceptional.state.waiting'
}

function stateTone(refund: ExceptionalRefund): StatusTone {
  if (refund.status === 'PAID') return 'success'
  if (refund.approvalStatus === 'REJECTED') return 'danger'
  return 'warning'
}

export function ExceptionalRefundPanel({ orderId }: { orderId: string }) {
  const { data: session } = useSession()
  const roles: string[] = session?.user?.roles ?? []
  const canRequest = REQUEST_ROLES.some((role) => roles.includes(role))
  const canPay = REFUND_PAY_ROLES.some((role) => roles.includes(role))
  if (!canRequest && !canPay) return null
  return <RefundSection orderId={orderId} canRequest={canRequest} canPay={canPay} />
}

function RefundSection({ orderId, canRequest, canPay }: { orderId: string; canRequest: boolean; canPay: boolean }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const refunds = useQuery({
    queryKey: exceptionalRefundsKey(orderId),
    queryFn: () => listExceptionalRefunds(orderId),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: exceptionalRefundsKey(orderId) })
    void queryClient.invalidateQueries({ queryKey: STAFF_APPROVALS_KEY })
  }
  const request = useMutation({
    mutationFn: () => requestExceptionalRefund(orderId, { amountVnd: Number(amount), reason: reason.trim() }),
    onSuccess: () => {
      setAmount('')
      setReason('')
      refresh()
    },
  })
  const pay = useMutation({
    mutationFn: (refundId: string) => payExceptionalRefund(refundId),
    onSettled: refresh,
  })

  const isComplete = Number.isSafeInteger(Number(amount)) && Number(amount) > 0 && reason.trim().length > 0
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (isComplete) request.mutate()
  }
  const failure = request.error ?? pay.error ?? refunds.error

  return (
    <section aria-labelledby="exceptional-refund-heading" className="flex max-w-[44rem] flex-col gap-3">
      <h3 id="exceptional-refund-heading" className="font-label text-lg text-ink">
        {t('admin.sales.exceptional.title')}
      </h3>
      {refunds.data && refunds.data.length > 0 && (
        <ul className="divide-y divide-rule border-y border-rule">
          {refunds.data.map((refund) => (
            <li key={refund.refundId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-label text-ink">{formatVnd(refund.amountVnd)}</p>
                <p className="text-ink-2">{refund.reason}</p>
                <p className="text-muted">
                  {t('admin.sales.exceptional.approval', {
                    status: t(`admin.sales.exceptional.approvalStatus.${refund.approvalStatus}`),
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge tone={stateTone(refund)}>{t(stateKey(refund))}</StatusBadge>
                {canPay && refund.status !== 'PAID' && refund.approvalStatus === 'APPROVED' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={pay.isPending}
                    onClick={() => pay.mutate(refund.refundId)}
                  >
                    {t('admin.sales.exceptional.pay')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {canRequest && (
        <form onSubmit={submit} className="flex flex-col items-start gap-3">
          <label className="block text-sm text-ink">
            {t('admin.sales.exceptional.amount')}
            <input
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-1 h-11 w-full rounded-control border border-rule-2 bg-paper px-3"
            />
          </label>
          <label className="block w-full text-sm text-ink">
            {t('admin.sales.exceptional.reason')}
            <textarea
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 w-full rounded border border-rule bg-paper p-2"
            />
          </label>
          <button type="submit" className="btn btn-secondary" disabled={!isComplete || request.isPending}>
            {t('admin.sales.exceptional.request')}
          </button>
        </form>
      )}
      {failure && <FormAlert message={apiErrorMessage(failure, t, 'apiError.UNKNOWN_ERROR')} />}
    </section>
  )
}
