'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import {
  STAFF_ORDERS_KEY,
  getStaffOrder,
  listStaffOrders,
  openUndeliveredRefund,
  staffOrderKey,
} from '@/orders/staff-orders-api'
import { listOrderShipments } from '@/fulfillment/shipments-api'
import { ORDER_VIEW_ROLES } from '@/orders/staff-roles'
import { holdsAny } from '@/configs/admin-access'
import { SHIPMENT_ROLES } from '@/fulfillment/shipment-state'
import { ORDER_STATUSES, type OrderStatus, type StaffOrderDetail } from '@/types/order'
import type { ShipmentRow } from '@/types/fulfillment'
import { ExceptionalRefundPanel } from './exceptional-refund-panel'
import { PageHeader } from './page-header'
import { Pager } from './pager'
import {
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_TONES,
  SHIPMENT_STATUS_TONES,
  isMessageKey,
  useDateTime,
} from './sales-display'
import { StaffCancelDialog } from './staff-cancel-dialog'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { apiErrorMessage } from '@/services/api/error-message'

const PAGE_SIZE = 15

const CANCEL_ROLES = ['SUPPORT_AGENT', 'SUPPORT_LEAD', 'OPS_MGR']
const REFUND_ROLES = ['CSKH', 'SUPPORT_AGENT', 'SUPPORT_STAFF', 'SUPPORT_LEAD', 'OPS_MGR', 'ADMIN']
const NOT_CANCELLABLE: OrderStatus[] = ['DELIVERED', 'PARTIALLY_DELIVERED', 'CANCELLED', 'FAILED_CLOSED']
const DELIVERED_PARCELS = ['DELIVERED', 'PARTIALLY_DELIVERED']
const SENT_PARCELS = [...DELIVERED_PARCELS, 'HANDED_OVER', 'IN_TRANSIT', 'DELIVERY_FAILED', 'RETURN_TO_SENDER']
const UNDELIVERED_PARCELS = ['RETURNED_TO_WAREHOUSE', 'STOPPED_FOR_CANCEL']

const COLUMNS = ['order', 'placed', 'recipient', 'items', 'total', 'status', 'payment'] as const

export function OrdersAdmin() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t('admin.sales.orders.title')} intro={t('admin.sales.orders.intro')} />
      <StaffOnly role={ORDER_VIEW_ROLES} what={t('admin.sales.orders.what')}>
        <OrderList />
      </StaffOnly>
    </>
  )
}

function OrderList() {
  const { t } = useI18n()
  const dateTime = useDateTime()
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [page, setPage] = useState(1)
  const orders = useQuery({
    queryKey: [...STAFF_ORDERS_KEY, { status, page }],
    queryFn: () => listStaffOrders({ status, page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="order-status" className="font-label text-sm text-ink">
            {t('admin.sales.orders.status')}
          </label>
          <select
            id="order-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | '')
              setPage(1)
            }}
            className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-ink"
          >
            <option value="">{t('admin.sales.all')}</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`admin.sales.orderStatus.${value}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="relative mt-8 overflow-x-auto">
        {orders.isError ? (
          <FormAlert message={t('admin.sales.orders.loadError')} />
        ) : !orders.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.sales.orders.loading')}
          </p>
        ) : orders.data.items.length === 0 ? (
          <p className="text-ink-2">{t('admin.sales.orders.empty')}</p>
        ) : (
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.sales.orders.title')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="font-label py-3 pr-4">
                    {t(`admin.sales.orders.col.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.data.items.map((order) => (
                <tr key={order.orderId} className="border-b border-rule align-top">
                  <th scope="row" className="py-3 pr-4 font-normal text-ink">
                    <Link href={`/admin/orders/${encodeURIComponent(order.orderId)}`}>
                      {order.orderId}
                    </Link>
                  </th>
                  <td className="py-3 pr-4">{dateTime(order.createdAt)}</td>
                  <td className="py-3 pr-4">{order.shipTo?.recipient ?? '—'}</td>
                  <td className="py-3 pr-4">{order.itemCount}</td>
                  <td className="py-3 pr-4">{formatVnd(order.totalPayableVnd)}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>
                      {t(`admin.sales.orderStatus.${order.status}`)}
                    </StatusBadge>
                  </td>
                  <td className="py-3 pr-4">
                    {order.paymentMethod === 'COD' && (
                      <span className="mr-1.5">
                        <StatusBadge>COD</StatusBadge>
                      </span>
                    )}
                    {order.paymentMethod === 'EXCHANGE' ? (
                      t('order.exchange.method')
                    ) : (
                      <StatusBadge tone={PAYMENT_STATUS_TONES[order.paymentStatus]}>
                        {t(`admin.sales.paymentStatus.${order.paymentStatus}`)}
                      </StatusBadge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {orders.data && <Pager page={page} pageCount={orders.data.pageCount} onPageChange={setPage} />}
    </div>
  )
}

export function OrderAdminDetail({ orderId }: { orderId: string }) {
  const { t } = useI18n()
  return (
    <StaffOnly role={ORDER_VIEW_ROLES} what={t('admin.sales.orders.what')}>
      <OrderDetail orderId={orderId} />
    </StaffOnly>
  )
}

function OrderDetail({ orderId }: { orderId: string }) {
  const { t } = useI18n()
  const { data: session } = useSession()
  const canReadShipments = holdsAny(session?.user?.roles ?? [], SHIPMENT_ROLES)
  const dateTime = useDateTime()
  const order = useQuery({
    queryKey: staffOrderKey(orderId),
    queryFn: () => getStaffOrder(orderId),
  })
  const shipments = useQuery({
    queryKey: ['staff-order-shipments', orderId],
    queryFn: () => listOrderShipments(orderId),
  })

  const backLink = (
    <Link href="/admin/orders" className="btn-row">
      {t('admin.sales.order.back')}
    </Link>
  )

  if (order.isError)
    return (
      <div className="flex flex-col gap-3">
        <PageHeader title={t('admin.sales.order.genericTitle')} actions={backLink} />
        <FormAlert message={t('admin.sales.order.loadError')} />
      </div>
    )
  if (!order.data)
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('admin.sales.loadingOrder')}
      </p>
    )

  const data = order.data
  const isExchange = data.paymentMethod === 'EXCHANGE'
  const cancelReasonText = (code: string) => {
    const key = `admin.sales.cancelReasonCode.${code}`
    return isMessageKey(key) ? t(key) : code
  }
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t('admin.sales.order.title', { id: data.orderId })}
        intro={t('admin.sales.order.placedAt', { time: dateTime(data.createdAt) })}
        actions={backLink}
      />

      <dl className="grid max-w-[32rem] grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        <dt className="text-ink-2">{t('admin.sales.order.status')}</dt>
        <dd>
          <StatusBadge tone={ORDER_STATUS_TONES[data.status]}>
            {t(`admin.sales.orderStatus.${data.status}`)}
          </StatusBadge>
        </dd>
        <dt className="text-ink-2">{t('admin.sales.order.paymentMethod')}</dt>
        <dd>
          {data.paymentMethod === 'COD'
            ? t('admin.sales.order.cod')
            : isExchange
              ? t('order.exchange.method')
              : t('admin.sales.order.prepaid')}
        </dd>
        {!isExchange && (
          <>
            <dt className="text-ink-2">{t('admin.sales.order.paymentStatus')}</dt>
            <dd>
              {data.paymentMethod === 'COD' && (
                <span className="mr-1.5">
                  <StatusBadge>COD</StatusBadge>
                </span>
              )}
              <StatusBadge tone={PAYMENT_STATUS_TONES[data.paymentStatus]}>
                {t(`admin.sales.paymentStatus.${data.paymentStatus}`)}
              </StatusBadge>
            </dd>
          </>
        )}
        {data.failureCode && (
          <>
            <dt className="text-ink-2">{t('admin.sales.order.failureCode')}</dt>
            <dd>{data.failureCode}</dd>
          </>
        )}
        {data.cancelReason && (
          <>
            <dt className="text-ink-2">{t('admin.sales.order.cancelReason')}</dt>
            <dd>{cancelReasonText(data.cancelReason)}</dd>
          </>
        )}
        {data.refundObligationVnd > 0 && (
          <>
            <dt className="text-ink-2">{t('admin.sales.order.refundOwed')}</dt>
            <dd>{formatVnd(data.refundObligationVnd)}</dd>
          </>
        )}
        {data.paymentAttemptId && (
          <>
            <dt className="text-ink-2">{t('admin.sales.order.paymentAttempt')}</dt>
            <dd>{data.paymentAttemptId}</dd>
          </>
        )}
      </dl>

      <ul aria-label={t('admin.sales.order.items')} className="max-w-[44rem] divide-y divide-rule border-y border-rule">
        {data.lines.map((line) => (
          <li key={line.skuId} className="py-3 text-sm">
            <p className="font-label text-ink">{line.skuName}</p>
            <p className="text-muted">SKU {line.skuId}</p>
            <p className="flex justify-between text-ink-2">
              <span>
                {line.quantity} × {formatVnd(line.unitPriceVnd)}
              </span>
              <span>{formatVnd(line.lineSubtotalVnd)}</span>
            </p>
            {line.lineDiscountVnd > 0 && (
              <p className="flex justify-between text-ink-2">
                <span>{isExchange ? t('order.exchange.credit') : t('admin.sales.order.voucherShare')}</span>
                <span>−{formatVnd(line.lineDiscountVnd)}</span>
              </p>
            )}
            <p className="text-muted">
              {t('admin.sales.order.paidPerUnit', { amount: formatVnd(line.allocatedUnitPaidVnd) })}
            </p>
          </li>
        ))}
      </ul>

      <dl className="flex max-w-[24rem] flex-col gap-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-2">{t('admin.sales.order.goods')}</dt>
          <dd>{formatVnd(data.subtotalVnd)}</dd>
        </div>
        {data.discountVnd > 0 && (
          <div className="flex justify-between">
            <dt className="text-ink-2">
              {isExchange
                ? t('order.exchange.credit')
                : t('admin.sales.order.voucher', { code: data.voucherCode ?? '' })}
            </dt>
            <dd>−{formatVnd(data.discountVnd)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-ink-2">{t('admin.sales.order.shipping')}</dt>
          <dd>{data.shippingFeeVnd === 0 ? t('admin.sales.order.free') : formatVnd(data.shippingFeeVnd)}</dd>
        </div>
        <div className="font-label mt-2 flex justify-between border-t border-rule-2 pt-3 text-lg text-ink">
          <dt>{t('admin.sales.order.total')}</dt>
          <dd>{formatVnd(data.totalPayableVnd)}</dd>
        </div>
      </dl>

      {shipments.data && shipments.data.length > 0 && (
        <section aria-labelledby="parcels-heading">
          <h3 id="parcels-heading" className="font-label text-lg text-ink">
            {t('admin.sales.order.parcels', { count: shipments.data.length })}
          </h3>
          <ul className="mt-2 grid max-w-[44rem] gap-3 sm:grid-cols-2">
            {shipments.data.map((parcel) => (
              <li key={parcel.shipmentId} className="rounded border border-rule bg-paper-2 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  {canReadShipments ? (
                    <Link href={`/admin/shipments/${parcel.shipmentId}`} className="btn-row">
                      {parcel.shipmentId}
                    </Link>
                  ) : (
                    <span className="font-label text-ink">{parcel.shipmentId}</span>
                  )}
                  <span className="text-xs text-muted">{parcel.warehouseId}</span>
                </div>
                <p className="mt-1">
                  <StatusBadge tone={SHIPMENT_STATUS_TONES[parcel.status]}>
                    {t(`admin.sales.shipmentStatus.${parcel.status}`)}
                  </StatusBadge>
                </p>
                <p className="mt-1 text-xs text-ink-2">
                  {t('admin.sales.order.parcel', {
                    index: parcel.parcelIndex ?? 1,
                    total: parcel.totalParcels ?? 1,
                    status: t(`admin.sales.shipmentStatus.${parcel.status}`),
                    count: parcel.itemCount,
                  })}
                </p>
                {parcel.paymentMethod === 'COD' && (parcel.codAmountToCollect ?? 0) > 0 && (
                  <p className="mt-1 text-xs font-medium text-warning">
                    {t('admin.sales.order.codShare', { amount: formatVnd(parcel.codAmountToCollect ?? 0) })}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <OrderActions order={data} parcels={shipments.data ?? []} />

      {!isExchange && <ExceptionalRefundPanel orderId={data.orderId} />}

      {data.shipTo && (
        <section aria-labelledby="ship-heading">
          <h3 id="ship-heading" className="font-label text-lg text-ink">
            {t('admin.sales.order.deliverTo')}
          </h3>
          <p className="mt-1 text-sm text-ink-2">
            {data.shipTo.recipient} · {data.shipTo.phone}
            <br />
            {data.shipTo.district}, {data.shipTo.province}
          </p>
          <p className="mt-1 text-sm text-muted">
            {t('admin.sales.order.addressNote')}
          </p>
        </section>
      )}
    </div>
  )
}

function OrderActions({ order, parcels }: { order: StaffOrderDetail; parcels: ShipmentRow[] }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const roles: string[] = session?.user?.roles ?? []
  const [isCancelling, setIsCancelling] = useState(false)
  const [sellerFault, setSellerFault] = useState(false)

  const refund = useMutation({
    mutationFn: (shipmentId: string) => openUndeliveredRefund(order.orderId, { shipmentId, sellerFault }),
  })

  const canCancel =
    CANCEL_ROLES.some((role) => roles.includes(role)) &&
    !NOT_CANCELLABLE.includes(order.status) &&
    !parcels.some((parcel) => DELIVERED_PARCELS.includes(parcel.status))
  const somethingSent =
    order.status === 'PARTIALLY_DELIVERED' || parcels.some((parcel) => SENT_PARCELS.includes(parcel.status))
  const refundable =
    REFUND_ROLES.some((role) => roles.includes(role)) &&
    order.status !== 'CANCELLED' &&
    order.paymentMethod === 'PREPAID' &&
    somethingSent
      ? parcels.filter((parcel) => UNDELIVERED_PARCELS.includes(parcel.status))
      : []

  if (!canCancel && refundable.length === 0) return null

  return (
    <section aria-labelledby="order-actions-heading" className="flex max-w-[44rem] flex-col items-start gap-3">
      <h3 id="order-actions-heading" className="font-label text-lg text-ink">
        {t('admin.sales.order.actions')}
      </h3>
      {canCancel && (
        <button type="button" className="btn btn-secondary text-error" onClick={() => setIsCancelling(true)}>
          {t('admin.sales.order.cancel')}
        </button>
      )}
      {refundable.length > 0 && (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={sellerFault} onChange={(event) => setSellerFault(event.target.checked)} />
          {t('admin.sales.order.sellerFault')}
        </label>
      )}
      {refundable.map((parcel) => (
        <button
          key={parcel.shipmentId}
          type="button"
          className="btn btn-secondary"
          disabled={refund.isPending}
          onClick={() => refund.mutate(parcel.shipmentId)}
        >
          {t('admin.sales.order.refundUndelivered', { id: parcel.shipmentId })}
        </button>
      ))}
      {refund.isError && <FormAlert message={apiErrorMessage(refund.error, t, 'apiError.UNKNOWN_ERROR')} />}
      {refund.data && (
        <Link href={`/admin/returns/${encodeURIComponent(refund.data.returnId)}`} className="underline">
          {t('admin.sales.order.openReturn', { id: refund.data.returnId })}
        </Link>
      )}
      {isCancelling && (
        <StaffCancelDialog
          orderId={order.orderId}
          onClose={() => setIsCancelling(false)}
          onCancelled={() => {
            setIsCancelling(false)
            void queryClient.invalidateQueries({ queryKey: staffOrderKey(order.orderId) })
            void queryClient.invalidateQueries({ queryKey: ['staff-order-shipments', order.orderId] })
            void queryClient.invalidateQueries({ queryKey: STAFF_ORDERS_KEY })
          }}
        />
      )}
    </section>
  )
}
