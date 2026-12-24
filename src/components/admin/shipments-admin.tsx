'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { warehousesInScope } from '@/inventory/scope'
import { SHIPMENTS_KEY, listShipments } from '@/fulfillment/shipments-api'
import { SHIPMENT_ROLES } from '@/fulfillment/shipment-state'
import { SHIPMENT_STATUSES, type ShipmentStatus } from '@/types/fulfillment'
import { formatVnd } from '@/catalog/money'
import { PageHeader } from './page-header'
import { Pager } from './pager'
import { SHIPMENT_STATUS_TONES, useDateTime } from './sales-display'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { StopAlertBanner } from './stop-alert-banner'

const PAGE_SIZE = 15

const COLUMNS = ['shipment', 'order', 'warehouse', 'items', 'payment', 'status', 'created'] as const

export function ShipmentsAdmin() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t('admin.sales.shipments.title')} intro={t('admin.sales.shipments.intro')} />
      <StaffOnly role={SHIPMENT_ROLES} what={t('admin.sales.shipments.what')}>
        <StopAlertBanner />
        <ShipmentQueue />
      </StaffOnly>
    </>
  )
}

function ShipmentQueue() {
  const { data: session } = useSession()
  const warehouses = warehousesInScope(session?.user?.warehouseScopes ?? [])
  const [status, setStatus] = useState<ShipmentStatus | ''>('')
  const { t } = useI18n()
  const dateTime = useDateTime()
  const [page, setPage] = useState(1)
  const shipments = useQuery({
    queryKey: [...SHIPMENTS_KEY, { status, page }],
    queryFn: () => listShipments({ status, page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shipment-status" className="font-label text-sm text-ink">
            {t('admin.sales.shipments.status')}
          </label>
          <select
            id="shipment-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ShipmentStatus | '')
              setPage(1)
            }}
            className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-ink"
          >
            <option value="">{t('admin.sales.all')}</option>
            {SHIPMENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`admin.sales.shipmentStatus.${value}`)}
              </option>
            ))}
          </select>
        </div>
        {warehouses.length > 0 && (
          <p className="pb-3 text-sm text-ink-2">
            {t(warehouses.length === 1 ? 'admin.sales.shipments.showingOne' : 'admin.sales.shipments.showingMany', {
              list: warehouses.join(', '),
            })}
          </p>
        )}
      </div>

      <div className="relative mt-8 overflow-x-auto">
        {shipments.isError ? (
          <FormAlert message={t('admin.sales.shipments.loadError')} />
        ) : !shipments.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.sales.shipments.loading')}
          </p>
        ) : shipments.data.items.length === 0 ? (
          <p className="text-ink-2">{t('admin.sales.shipments.empty')}</p>
        ) : (
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.sales.shipments.title')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="font-label py-3 pr-4">
                    {t(`admin.sales.shipments.col.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shipments.data.items.map((shipment) => (
                <tr key={shipment.shipmentId} className="border-b border-rule align-top">
                  <th scope="row" className="py-3 pr-4 font-normal text-ink">
                    <Link href={`/admin/shipments/${encodeURIComponent(shipment.shipmentId)}`}>
                      {shipment.shipmentId}
                    </Link>
                  </th>
                  <td className="py-3 pr-4">{shipment.orderId}</td>
                  <td className="py-3 pr-4">{shipment.warehouseId}</td>
                  <td className="py-3 pr-4">{shipment.itemCount}</td>
                  <td className="py-3 pr-4">
                    {shipment.paymentMethod === 'COD' ? (
                      <StatusBadge tone="warning">COD ({formatVnd(shipment.codAmountToCollect ?? 0)})</StatusBadge>
                    ) : (
                      <span className="text-xs text-ink-2">
                        {shipment.paymentMethod === 'EXCHANGE' ? t('order.exchange.method') : t('admin.sales.shipments.prepaid')}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge tone={SHIPMENT_STATUS_TONES[shipment.status]}>
                      {t(`admin.sales.shipmentStatus.${shipment.status}`)}
                    </StatusBadge>
                  </td>
                  <td className="py-3">{dateTime(shipment.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {shipments.data && <Pager page={page} pageCount={shipments.data.pageCount} onPageChange={setPage} />}
    </div>
  )
}
