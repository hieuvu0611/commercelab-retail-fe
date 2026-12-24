'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { ORDERS_KEY, listOrders } from '@/orders/order-api'
import { orderStatusLabel } from '@/orders/order-state'

const PAGE_SIZE = 10

export function OrderHistory() {
  const { t } = useI18n()
  const dateFormat = new Intl.DateTimeFormat(t('my.dateLocale'), { dateStyle: 'medium', timeStyle: 'short' })
  const [page, setPage] = useState(1)
  const orders = useQuery({
    queryKey: [...ORDERS_KEY, page],
    queryFn: () => listOrders({ page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })

  if (orders.isError)
    return (
      <div className="mt-6">
        <FormAlert message={t('my.orders.loadError')} />
      </div>
    )
  if (!orders.data)
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('my.orders.loading')}
      </p>
    )
  if (orders.data.items.length === 0)
    return (
      <div className="mt-6 max-w-[40rem] border-t border-rule-2 bg-paper-2 px-6 py-8">
        <p className="font-label text-lg text-ink">{t('my.orders.empty')}</p>
        <Link href="/" className="btn btn-primary mt-4">
          {t('my.orders.startShopping')}
        </Link>
      </div>
    )

  return (
    <div className="mt-6 max-w-[48rem]">
      <ul aria-label={t('my.orders.title')} className="divide-y divide-rule border-y border-rule">
        {orders.data.items.map((order) => (
          <li
            key={order.orderId}
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/account/orders/${encodeURIComponent(order.orderId)}`}
                  className="font-label text-ink"
                >
                  {t('my.orders.order', { id: order.orderId })}
                </Link>
                {order.paymentMethod === 'COD' && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                    COD
                  </span>
                )}
                {order.paymentMethod === 'EXCHANGE' && (
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-xs font-semibold text-sky-800">
                    {t('order.exchange.method')}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted">
                {dateFormat.format(new Date(order.createdAt))} ·{' '}
                {order.itemCount === 1
                  ? t('my.orders.oneItem')
                  : t('my.orders.items', { count: order.itemCount })}
              </p>
            </div>
            <div className="text-right">
              <p className="font-label text-ink">{formatVnd(order.totalPayableVnd)}</p>
              <p className="text-sm text-ink-2">{orderStatusLabel(order.status, t)}</p>
            </div>
          </li>
        ))}
      </ul>
      {orders.data.pageCount > 1 && (
        <nav aria-label={t('my.orders.pages')} className="mt-4 flex items-center gap-4 text-sm">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            {t('my.orders.previous')}
          </button>
          <span>
            {t('my.orders.page', { page, total: orders.data.pageCount })}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= orders.data.pageCount}
            onClick={() => setPage((current) => current + 1)}
          >
            {t('my.orders.next')}
          </button>
        </nav>
      )}
    </div>
  )
}
