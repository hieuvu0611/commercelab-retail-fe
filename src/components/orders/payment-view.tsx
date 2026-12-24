'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useEffect } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { describePayment, isPaidStatus, type PaymentTone } from '@/orders/order-state'
import { useI18n, type MessageKey } from '@/i18n'
import {
  getOrder,
  getPaymentMode,
  orderKey,
  paymentConfigKey,
  processLocalPayment,
  reportPaymentOutcome,
} from '@/orders/order-api'
import type { Order, SimulatorOutcome } from '@/types/order'

const POLL_MS = 3000

const TONE_BORDER: Record<PaymentTone, string> = {
  waiting: 'border-ink',
  verifying: 'border-ink',
  success: 'border-success',
  failed: 'border-error',
  closed: 'border-error',
  late: 'border-error',
}

const WAITING_ACTIONS: Array<{ outcome: SimulatorOutcome; labelKey: MessageKey }> = [
  { outcome: 'CAPTURED', labelKey: 'my.payment.action.paySuccess' },
  { outcome: 'FAILED', labelKey: 'my.payment.action.payFails' },
  { outcome: 'UNKNOWN', labelKey: 'my.payment.action.unknown' },
]

/** While the result is unknown there is nothing to pay: only what the provider could still report. */
const UNKNOWN_ACTIONS: Array<{ outcome: SimulatorOutcome; labelKey: MessageKey }> = [
  { outcome: 'CAPTURED', labelKey: 'my.payment.action.arrivesPaid' },
  { outcome: 'FAILED', labelKey: 'my.payment.action.arrivesFailed' },
]

const CLOSED_ACTIONS: Array<{ outcome: SimulatorOutcome; labelKey: MessageKey }> = [
  { outcome: 'CAPTURED', labelKey: 'my.payment.action.late' },
]

/** Payment page of one order: waiting, verifying (never pay again), paid, failed, closed or paid too late. */
export function PaymentView({ orderId }: { orderId: string }) {
  const queryClient = useQueryClient()
  const order = useQuery({
    queryKey: orderKey(orderId),
    queryFn: () => getOrder(orderId),
    refetchInterval: (query) =>
      query.state.data && describePayment(query.state.data).isPending ? POLL_MS : false,
  })
  const report = useMutation({
    mutationFn: (outcome: SimulatorOutcome) =>
      reportPaymentOutcome(order.data!.paymentAttemptId, outcome),
    onSuccess: (updated: Order) => {
      queryClient.setQueryData(orderKey(orderId), updated)
    },
  })
  const { t } = useI18n()
  const paymentMode = useQuery({ queryKey: paymentConfigKey, queryFn: getPaymentMode })
  const pay = useMutation({
    mutationFn: () => processLocalPayment(order.data!.paymentAttemptId),
    onSuccess: (updated: Order) => {
      queryClient.setQueryData(orderKey(orderId), updated)
    },
  })
  const isConfirmed = order.data ? isPaidStatus(order.data.status) : false
  useEffect(() => {
    // A confirmed order empties the cart on the server.
    if (isConfirmed) void queryClient.invalidateQueries({ queryKey: ['cart'] })
  }, [isConfirmed, queryClient])

  if (order.isPending)
    return (
      <p role="status" className="mt-8 text-ink-2">
        {t('my.detail.loading')}
      </p>
    )
  if (order.isError)
    return (
      <div className="mt-6">
        <FormAlert message={t('my.detail.loadError')} />
      </div>
    )

  const view = describePayment(order.data, t)
  const isCOD = order.data.paymentMethod === 'COD'
  const canPayLocally =
    !isCOD && paymentMode.data === 'local' && order.data.status === 'RESERVED'
  const actions =
    isCOD || paymentMode.data !== 'simulator'
      ? []
      : order.data.status === 'RESERVED'
        ? WAITING_ACTIONS
        : order.data.status === 'UNKNOWN_HOLD'
          ? UNKNOWN_ACTIONS
          : view.canSimulate
            ? CLOSED_ACTIONS
            : []

  return (
    <div className="mt-6 flex max-w-[40rem] flex-col gap-6">
      <section
        aria-labelledby="payment-heading"
        aria-busy={view.isPending}
        className={`border-t-4 bg-paper-2 px-5 py-5 ${TONE_BORDER[view.tone]}`}
      >
        <div className="flex items-center gap-2">
          <h2 id="payment-heading" className="text-xl">
            {view.title}
          </h2>
          {isCOD && (
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              COD
            </span>
          )}
        </div>
        <p role="status" className="mt-2 text-ink-2">
          {view.body}
        </p>
        <p className="font-label mt-3 text-sm text-muted">
          {t('my.orders.order', { id: order.data.orderId })}
        </p>
        {(view.tone === 'failed' || view.tone === 'closed' || view.tone === 'late') && (
          <Link href="/cart" className="btn btn-secondary mt-4">
            {t('my.payment.backToCart')}
          </Link>
        )}
        {(view.tone === 'success' || isCOD) && (
          <Link
            href={`/account/orders/${encodeURIComponent(order.data.orderId)}?placed=1`}
            className="btn btn-primary mt-4"
          >
            {t('my.payment.viewOrder')}
          </Link>
        )}
      </section>

      {canPayLocally && (
        <section
          aria-labelledby="local-payment-heading"
          aria-busy={pay.isPending}
          className="border-t border-rule-2 pt-4"
        >
          <h2 id="local-payment-heading" className="font-label text-lg text-ink">
            {t('payment.local.heading')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('payment.local.notice')}</p>
          {pay.isError && (
            <div className="mt-3">
              <FormAlert message={t('payment.local.error')} />
            </div>
          )}
          <button
            type="button"
            disabled={pay.isPending}
            onClick={() => pay.mutate()}
            className="btn btn-primary mt-3 inline-flex items-center gap-2"
          >
            {pay.isPending && (
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            )}
            {pay.isPending ? t('payment.local.processing') : t('payment.local.pay')}
          </button>
        </section>
      )}

      {actions.length > 0 && (
        <section aria-labelledby="simulator-heading" className="border-t border-rule-2 pt-4">
          <h2 id="simulator-heading" className="font-label text-lg text-ink">
            {t('my.payment.simulator')}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {t('my.payment.simulatorNotice')}
          </p>
          {report.isError && (
            <div className="mt-3">
              <FormAlert message={t('my.payment.reportError')} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3">
            {actions.map((action) => (
              <button
                key={action.outcome}
                type="button"
                disabled={report.isPending}
                onClick={() => report.mutate(action.outcome)}
                className="btn btn-secondary"
              >
                {t(action.labelKey)}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
