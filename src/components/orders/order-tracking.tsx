'use client'

import { useQuery } from '@tanstack/react-query'
import { FormAlert } from '@/components/auth/form-alert'
import { getOrderTracking, trackingKey } from '@/fulfillment/tracking-api'
import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import {
  isTrackingEventType,
  TRACKING_STATUSES,
  type OrderTracking as Tracking,
  type ParcelTracking,
  type TrackingEvent,
} from '@/types/fulfillment'

const POLL_MS = 15_000

/** Delivery tracking of a confirmed order: the status, the timeline and, after delivery, how long returns stay open. */
export function OrderTracking({ orderId }: { orderId: string }) {
  const { t } = useI18n()
  const tracking = useQuery({
    queryKey: trackingKey(orderId),
    queryFn: () => getOrderTracking(orderId),
    refetchInterval: (query) => (query.state.data?.status === 'DELIVERED' ? false : POLL_MS),
  })

  return (
    <section aria-labelledby="tracking-heading">
      <h3 id="tracking-heading" className="font-label text-lg text-ink">
        {t('my.tracking.title')}
      </h3>
      {tracking.isError ? (
        <div className="mt-2">
          <FormAlert message={t('my.tracking.loadError')} />
        </div>
      ) : tracking.data === undefined ? (
        <p role="status" className="mt-2 text-ink-2">
          {t('my.tracking.loading')}
        </p>
      ) : tracking.data === null ? (
        <p className="mt-2 text-ink-2">
          {t('my.tracking.notStarted')}
        </p>
      ) : (
        <Timeline tracking={tracking.data} />
      )}
    </section>
  )
}

function useEventWording(): (event: TrackingEvent) => string {
  const { t } = useI18n()
  return ({ type, label, detail }) => {
    if (!isTrackingEventType(type)) return label
    if (type === 'DELIVERY_FAILED' && detail) return t('my.event.deliveryFailedBecause', { reason: detail })
    return t(`my.event.${type}`)
  }
}

function Timeline({ tracking }: { tracking: Tracking }) {
  const { t } = useI18n()
  const dateTime = new Intl.DateTimeFormat(t('my.dateLocale'), { dateStyle: 'medium', timeStyle: 'short' })
  const newestFirst = [...tracking.events].reverse()
  const wording = useEventWording()

  return (
    <div className="mt-2">
      <p className="font-label text-ink">{t(`my.headline.${tracking.status}`)}</p>
      {tracking.status === 'DELIVERED' && tracking.returnWindowEndsAt && (
        <ReturnWindow endsAt={tracking.returnWindowEndsAt} />
      )}
      {tracking.quantities.length > 0 && (
        <div className="mt-4 max-w-[34rem] overflow-x-auto">
          <table className="w-full min-w-[22rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('my.tracking.caption')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {(['item', 'ordered', 'dispatched', 'delivered', 'returned'] as const).map((heading) => (
                  <th key={heading} scope="col" className="font-label py-2 pr-4">
                    {t(`my.tracking.${heading}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tracking.quantities.map((line) => (
                <tr key={line.skuId} className="border-b border-rule">
                  <th scope="row" className="py-2 pr-4 font-normal text-ink">
                    {line.skuId}
                  </th>
                  <td className="py-2 pr-4 tabular-nums">{line.ordered}</td>
                  <td className="py-2 pr-4 tabular-nums">{line.dispatched}</td>
                  <td className="py-2 pr-4 tabular-nums">{line.delivered}</td>
                  <td className="py-2 tabular-nums">{line.returned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ol aria-label={t('my.tracking.timeline')} className="mt-4 flex flex-col border-l border-rule-2">
        {newestFirst.map((event, index) => (
          <li
            key={`${event.time}|${event.type}|${index}`}
            className="relative pb-5 pl-5 text-sm last:pb-0"
          >
            <span
              aria-hidden="true"
              className={`absolute -left-[5px] top-1.5 size-2.5 rounded-full ${index === 0 ? 'bg-ink' : 'bg-rule-2'}`}
            />
            <p className={index === 0 ? 'font-label text-ink' : 'text-ink-2'}>
              {wording(event)}
            </p>
            <p className="text-muted">
              <time dateTime={event.time}>{dateTime.format(new Date(event.time))}</time>
            </p>
          </li>
        ))}
      </ol>
      {tracking.parcels && tracking.parcels.length > 1 && (
        <div className="mt-6 flex flex-col gap-3">
          <h4 className="font-label text-sm text-ink-2">
            {t('my.tracking.parcels', { count: tracking.parcels.length })}
          </h4>
          <div className="grid gap-3 md:grid-cols-2">
            {tracking.parcels.map((parcel) => (
              <ParcelCard key={parcel.shipmentId} parcel={parcel} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function ParcelCard({ parcel }: { parcel: ParcelTracking }) {
  const { t } = useI18n()
  return (
    <div className="rounded border border-rule bg-paper-2 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-ink">
          {t('my.tracking.parcel', {
            index: parcel.parcelIndex,
            total: parcel.totalParcels,
            warehouse: parcel.warehouseId,
          })}
        </span>
        <span className="rounded border border-rule px-2 py-0.5 text-xs text-ink-2">
          {TRACKING_STATUSES.includes(parcel.status) ? t(`my.headline.${parcel.status}`) : parcel.status}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">{t('my.tracking.shipment', { id: parcel.shipmentId })}</p>
      {parcel.paymentMethod === 'COD' && (parcel.codAmountToCollect ?? 0) > 0 && (
        <p className="mt-1 text-xs font-medium text-amber-800">
          {t('my.tracking.codAmount', { amount: formatVnd(parcel.codAmountToCollect ?? 0) })}
        </p>
      )}
      {parcel.quantities.length > 0 && (
        <ul className="mt-2 divide-y divide-rule border-t border-rule pt-2 text-xs text-ink-2">
          {parcel.quantities.map((q) => (
            <li key={q.skuId} className="flex justify-between py-1">
              <span>{q.skuId}</span>
              <span className="tabular-nums">
                {t('my.tracking.parcelQuantity', { ordered: q.ordered, delivered: q.delivered })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ReturnWindow({ endsAt }: { endsAt: string }) {
  const { t } = useI18n()
  const dateOnly = new Intl.DateTimeFormat(t('my.dateLocale'), { dateStyle: 'medium' })
  const date = dateOnly.format(new Date(endsAt))
  const isOpen = Date.now() <= Date.parse(endsAt)
  return (
    <p className="mt-2 border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink">
      {t(isOpen ? 'my.tracking.returnsOpen' : 'my.tracking.returnsClosed', { date })}
    </p>
  )
}
