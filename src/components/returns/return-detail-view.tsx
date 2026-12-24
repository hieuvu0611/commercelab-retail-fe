'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { getReturn, returnKey } from '@/returns/returns-api'
import { returnReasonLabel, returnStatusLabel } from '@/returns/return-state'

export function ReturnDetailView({ returnId }: { returnId: string }) {
  const { t } = useI18n()
  const dateFormat = new Intl.DateTimeFormat(t('my.dateLocale'), { dateStyle: 'medium', timeStyle: 'short' })
  const { data: rma, isLoading, isError } = useQuery({
    queryKey: returnKey(returnId),
    queryFn: () => getReturn(returnId),
  })

  if (isLoading) {
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('my.return.loading')}
      </p>
    )
  }

  if (isError || !rma) {
    return (
      <div className="mt-6">
        <FormAlert message={t('my.return.loadError')} />
        <Link href="/account/orders" className="btn btn-secondary mt-4 inline-block">
          {t('my.return.backToOrders')}
        </Link>
      </div>
    )
  }

  return (
    <div className="mt-6 flex max-w-[48rem] flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold text-ink">{t('my.return.title', { id: rma.returnId })}</h2>
          <span className="inline-flex rounded-full bg-paper-2 px-3 py-1 text-sm font-semibold text-ink">
            {returnStatusLabel(rma.status, t)}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted">
          {t('my.return.forOrder')}{' '}
          <Link
            href={`/account/orders/${encodeURIComponent(rma.orderId)}`}
            className="font-label text-ink underline"
          >
            {rma.orderId}
          </Link>{' '}
          · {t('my.return.requestedOn', { date: dateFormat.format(new Date(rma.createdAt)) })}
        </p>
        <p className="mt-2 text-sm text-ink-2">
          <span className="font-label text-ink">{t('my.returns.reason')}</span>
          {returnReasonLabel(rma.reason, t)}
        </p>
      </div>

      {rma.rejectionNote && (
        <div className="border-l-4 border-error bg-paper-2 p-4 text-sm text-ink">
          <p className="font-bold">{t('my.return.rejected')}</p>
          <p className="mt-1">{rma.rejectionNote}</p>
        </div>
      )}

      {/* Items table */}
      <section aria-labelledby="items-heading" className="border-t border-rule pt-4">
        <h3 id="items-heading" className="text-lg font-bold text-ink">
          {t('my.return.items')}
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                <th className="py-2 pr-4 font-label">{t('my.return.item')}</th>
                <th className="py-2 pr-4 font-label">{t('my.return.requested')}</th>
                <th className="py-2 pr-4 font-label">{t('my.return.received')}</th>
                <th className="py-2 pr-4 font-label">{t('my.return.passed')}</th>
                <th className="py-2 pr-4 font-label">{t('my.return.failed')}</th>
                <th className="py-2 text-right font-label">{t('my.return.unitPaid')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rma.lines.map((line) => (
                <tr key={line.skuId}>
                  <td className="py-3 pr-4">
                    <p className="font-label text-ink">{line.skuName}</p>
                    <p className="text-xs text-muted">{t('my.common.sku', { sku: line.skuId })}</p>
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{line.quantity}</td>
                  <td className="py-3 pr-4 tabular-nums">{line.receivedQuantity}</td>
                  <td className="py-3 pr-4 tabular-nums text-success">{line.passedQuantity}</td>
                  <td className="py-3 pr-4 tabular-nums text-error">{line.failedQuantity}</td>
                  <td className="py-3 text-right tabular-nums">
                    {formatVnd(line.allocatedUnitPaidVnd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Refund breakdown */}
      {rma.refund && (
        <section aria-labelledby="refund-heading" className="border-t border-rule pt-4">
          <h3 id="refund-heading" className="text-lg font-bold text-ink">
            {t('my.return.summary')}
          </h3>
          <dl className="mt-3 flex max-w-[24rem] flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-2">{t('my.return.goodsRefund')}</dt>
              <dd className="tabular-nums">{formatVnd(rma.refund.goodsVnd)}</dd>
            </div>
            {rma.refund.shippingVnd > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-2">{t('my.return.shippingRefund')}</dt>
                <dd className="tabular-nums">{formatVnd(rma.refund.shippingVnd)}</dd>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-rule-2 pt-2 text-base font-bold text-ink">
              <dt>{t('my.return.totalRefund')}</dt>
              <dd className="tabular-nums">{formatVnd(rma.refund.amountVnd)}</dd>
            </div>
            <div className="flex justify-between text-xs text-muted">
              <dt>{t('my.return.status')}</dt>
              <dd className="font-semibold text-ink">{t(`my.refundStatus.${rma.refund.status}`)}</dd>
            </div>
          </dl>
        </section>
      )}

      {/* Return Instructions / Next Steps */}
      <section className="rounded-card bg-paper-2 p-4 text-sm text-ink-2">
        <h4 className="font-bold text-ink">{t('my.return.instructions')}</h4>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>{t('my.return.step.pack')}</li>
          <li>
            {t('my.return.step.attachBefore')} <strong>{rma.returnId}</strong>{' '}
            {t('my.return.step.attachAfter')}
          </li>
          <li>{t('my.return.step.inspect')}</li>
          <li>{t('my.return.step.refund')}</li>
        </ul>
      </section>

      <div>
        <Link
          href={`/account/orders/${encodeURIComponent(rma.orderId)}`}
          className="btn btn-secondary inline-block"
        >
          {t('my.return.backToOrder', { id: rma.orderId })}
        </Link>
      </div>
    </div>
  )
}
