'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import type { TrackingQuantity } from '@/types/fulfillment'
import { getOrderTracking, trackingKey } from '@/fulfillment/tracking-api'
import { getOrderDetail, orderDetailKey } from '@/orders/order-api'
import { OrderReturnsList } from '@/components/returns/order-returns-list'
import { RequestReturnDialog, type ReturnableLineItem } from '@/components/returns/request-return-dialog'
import { CancelOrder } from './cancel-order'
import { OrderTracking } from './order-tracking'
import {
  canCancelOrder,
  describePayment,
  isPaidStatus,
  orderStatusLabel,
} from '@/orders/order-state'

/** The page asks again while the warehouse is still stopping the parcel, so the customer sees the outcome. */
const CANCEL_POLL_MS = 10_000

/** Tracking statuses that mean the parcel is with the carrier or beyond. */
const LEFT_WAREHOUSE = new Set([
  'HANDED_OVER',
  'IN_TRANSIT',
  'DELIVERY_FAILED',
  'RETURN_TO_SENDER',
  'RETURNED_TO_WAREHOUSE',
  'PARTIALLY_DELIVERED',
])

/** One order with its frozen commercial snapshot. `isNew` shows the confirmation message right after paying. */
export function OrderDetailView({ orderId, isNew }: { orderId: string; isNew: boolean }) {
  const { t } = useI18n()
  const dateFormat = new Intl.DateTimeFormat(t('my.dateLocale'), { dateStyle: 'medium', timeStyle: 'short' })
  const [returnParcel, setReturnParcel] = useState<number | null>(null)
  const order = useQuery({
    queryKey: orderDetailKey(orderId),
    queryFn: () => getOrderDetail(orderId),
    refetchInterval: (query) =>
      query.state.data?.status === 'CANCEL_REQUESTED' ? CANCEL_POLL_MS : false,
  })

  // Same query as the tracking section, so it is fetched once: a parcel with the carrier can no longer be cancelled.
  const tracking = useQuery({
    queryKey: trackingKey(orderId),
    queryFn: () => getOrderTracking(orderId),
    enabled: order.data !== undefined && isPaidStatus(order.data.status),
  })

  if (order.isError)
    return (
      <div className="mt-6">
        <FormAlert message={t('my.detail.loadError')} />
      </div>
    )
  if (!order.data)
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('my.detail.loading')}
      </p>
    )

  const data = order.data
  const isCOD = data.paymentMethod === 'COD'
  const isExchange = data.paymentMethod === 'EXCHANGE'
  const isConfirmed = isPaidStatus(data.status)
  const needsPayment = (data.status === 'RESERVED' || data.status === 'UNKNOWN_HOLD') && !isCOD
  const payment = describePayment(data, t)
  // A refused request (parcel handed over first) is not stored: the order is back in fulfilment, and the tracking shows why.
  const isRefused =
    data.cancellation?.status === 'REFUSED' ||
    (data.status === 'IN_FULFILLMENT' &&
      tracking.data !== undefined &&
      tracking.data !== null &&
      LEFT_WAREHOUSE.has(tracking.data.status))
  const hasMoneyBack = data.status === 'CANCELLED' && data.refund !== null
  const showsTracking = isConfirmed || data.status === 'CANCEL_REQUESTED' || hasMoneyBack

  const isDelivered = data.status === 'DELIVERED' || tracking.data?.status === 'DELIVERED'
  const now = Date.now()
  const windowOpen = (endsAt: string | null | undefined) =>
    Boolean(endsAt && now <= Date.parse(endsAt))
  const parcels = tracking.data?.parcels ?? []
  const eligibleParcels = parcels.filter(
    (parcel) => parcel.status === 'DELIVERED' && windowOpen(parcel.returnWindowEndsAt),
  )
  const linesForReturn = (quantities: TrackingQuantity[], fallbackToOrder = false): ReturnableLineItem[] =>
    data.lines.map((line) => {
      const tracked = quantities.find((quantity) => quantity.skuId === line.skuId)
      const delivered = tracked?.delivered ?? (fallbackToOrder ? line.quantity : 0)
      return {
        skuId: line.skuId,
        skuName: line.skuName,
        maxQuantity: Math.max(0, delivered - (tracked?.returned ?? 0)),
        allocatedUnitPaidVnd: line.allocatedUnitPaidVnd,
      }
    }).filter((line) => line.maxQuantity > 0)

  const returnOptions = parcels.length > 0
    ? eligibleParcels.map((parcel) => ({ index: parcel.parcelIndex, lines: linesForReturn(parcel.quantities) }))
    : isDelivered && windowOpen(tracking.data?.returnWindowEndsAt)
      ? [{ index: 0, lines: linesForReturn(tracking.data?.quantities ?? [], true) }]
      : []
  const eligibleReturns = isExchange ? [] : returnOptions.filter((option) => option.lines.length > 0)
  const selectedReturn = eligibleReturns.find((option) => option.index === returnParcel)

  return (
    <div className="mt-6 flex max-w-[48rem] flex-col gap-8">
      {isNew && isConfirmed && (
        <section className="border-t-4 border-success bg-paper-2 px-5 py-5">
          <h2 className="text-xl">{t('my.detail.thanks')}</h2>
          <p className="mt-2 text-ink-2">{t('my.detail.confirmed', { id: data.orderId })}</p>
        </section>
      )}

      <div>
        <div className="flex items-center gap-3">
          <h2 className="text-2xl">{t('my.orders.order', { id: data.orderId })}</h2>
          {isCOD && (
            <span className="rounded bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              COD
            </span>
          )}
          {isExchange && (
            <span className="rounded bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
              {t('order.exchange.method')}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          {t('my.detail.placed', { date: dateFormat.format(new Date(data.createdAt)) })}
        </p>
        <div className="mt-2 flex items-center gap-3">
          <p className="font-label text-ink">{orderStatusLabel(data.status, t)}</p>
          {isCOD && data.paymentStatus === 'COD_PENDING' && (
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
              {t('my.detail.codPrepare', { amount: formatVnd(data.totalPayableVnd) })}
            </span>
          )}
          {isCOD && data.paymentStatus === 'COLLECTED' && (
            <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
              {t('my.detail.paidCash', {
                amount: formatVnd(data.capturedAmountVnd ?? data.totalPayableVnd),
              })}
            </span>
          )}
        </div>
        {!isConfirmed && <p className="mt-1 text-ink-2">{payment.body}</p>}
        {isRefused && (
          <p className="mt-3 max-w-[40rem] border-l-4 border-error bg-paper-2 px-4 py-3 text-sm text-ink">
            {t('my.detail.cancelRefused')}
          </p>
        )}
        {data.status === 'CANCELLED' && data.refund && (
          <p className="mt-2 text-ink-2">
            {t(
              data.refund.status === 'COMPLETED'
                ? 'my.detail.refundCompleted'
                : 'my.detail.refundPending',
              { amount: formatVnd(data.refund.amountVnd) }
            )}
          </p>
        )}
        {canCancelOrder(data.status) && !isExchange && !isRefused && <CancelOrder orderId={data.orderId} />}
        {eligibleReturns.map(({ index }) => (
          <button
            key={index}
            type="button"
            className="btn btn-secondary mt-3 mr-2"
            onClick={() => setReturnParcel(index)}
          >
            {eligibleReturns.length === 1
              ? t('my.detail.requestReturn')
              : t('my.detail.requestReturnParcel', { index })}
          </button>
        ))}
        {needsPayment && (
          <Link
            href={`/checkout/payment/${encodeURIComponent(data.orderId)}`}
            className="btn btn-primary mt-3"
          >
            {t('my.detail.continuePayment')}
          </Link>
        )}
      </div>

      {showsTracking && <OrderTracking orderId={data.orderId} />}

      <OrderReturnsList orderId={data.orderId} />

      <ul aria-label={t('my.detail.items')} className="divide-y divide-rule border-y border-rule">
        {data.lines.map((line) => (
          <li key={line.skuId} className="flex gap-4 py-4">
            <div className="size-16 shrink-0 bg-paper-2">
              {line.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={line.imageUrl} alt="" className="size-full object-cover" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-label text-ink">{line.skuName}</p>
              <p className="text-muted">{t('my.common.sku', { sku: line.skuId })}</p>
              <p className="flex justify-between text-ink-2">
                <span>
                  {line.quantity} × {formatVnd(line.unitPriceVnd)}
                </span>
                <span>{formatVnd(line.lineSubtotalVnd)}</span>
              </p>
              {line.lineDiscountVnd > 0 && (
                <p className="flex justify-between text-ink-2">
                  <span>{isExchange ? t('order.exchange.credit') : t('my.detail.voucherShare')}</span>
                  <span>−{formatVnd(line.lineDiscountVnd)}</span>
                </p>
              )}
              <p className="text-muted">{t('my.detail.paidPerUnit', { amount: formatVnd(line.allocatedUnitPaidVnd) })}</p>
            </div>
          </li>
        ))}
      </ul>

      <dl className="flex max-w-[24rem] flex-col gap-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-2">{t('my.detail.goods')}</dt>
          <dd>{formatVnd(data.subtotalVnd)}</dd>
        </div>
        {data.discountVnd > 0 && (
          <div className="flex justify-between">
            <dt className="text-ink-2">
              {isExchange ? t('order.exchange.credit') : t('my.detail.voucher', { code: data.voucherCode ?? '' })}
            </dt>
            <dd>−{formatVnd(data.discountVnd)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-ink-2">{t('my.detail.shipping')}</dt>
          <dd>{data.shippingFeeVnd === 0 ? t('my.detail.free') : formatVnd(data.shippingFeeVnd)}</dd>
        </div>
        <div className="font-label mt-2 flex justify-between border-t border-rule-2 pt-3 text-lg text-ink">
          <dt>{t('my.detail.total')}</dt>
          <dd>{formatVnd(data.totalPayableVnd)}</dd>
        </div>
      </dl>

      {data.address && (
        <section aria-labelledby="delivery-heading">
          <h3 id="delivery-heading" className="font-label text-lg text-ink">
            {t('my.detail.address')}
          </h3>
          <address className="mt-1 text-sm not-italic text-ink-2">
            <span className="font-label block text-ink">{data.address.recipient}</span>
            {data.address.phone}
            <br />
            {data.address.line1}, {data.address.ward}, {data.address.district},{' '}
            {data.address.province}
          </address>
        </section>
      )}

      {selectedReturn && (
        <RequestReturnDialog
          key={selectedReturn.index}
          orderId={data.orderId}
          lines={selectedReturn.lines}
          parcelIndex={selectedReturn.index || undefined}
          shippingFeeVnd={parcels.length > 1 ? 0 : data.shippingFeeVnd}
          isOpen
          onClose={() => setReturnParcel(null)}
        />
      )}
    </div>
  )
}
