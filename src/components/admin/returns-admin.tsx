'use client'

import { useSession } from 'next-auth/react'
import { holdsAny, RETURN_STAFF_ROLES } from '@/configs/admin-access'
import { ORDER_VIEW_ROLES } from '@/orders/staff-roles'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { WAREHOUSES } from '@/configs/roles'
import { listBackofficeReturns, STAFF_RETURNS_KEY } from '@/returns/backoffice-returns-api'
import { useI18n } from '@/i18n'
import { RETURN_STATUSES, type ReturnStatus } from '@/types/returns'
import { PageHeader } from './page-header'
import { RETURN_STATUS_TONES, isMessageKey, useDateTime } from './sales-display'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'

const COLUMNS = ['rma', 'order', 'warehouse', 'reason', 'items', 'status', 'refund', 'requested'] as const

export function ReturnsAdmin() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t('admin.sales.returns.title')} intro={t('admin.sales.returns.intro')} />
      <StaffOnly role={RETURN_STAFF_ROLES} what={t('admin.sales.returns.what')}>
        <ReturnsList />
      </StaffOnly>
    </>
  )
}

function ReturnsList() {
  const { t } = useI18n()
  const { data: session } = useSession()
  const canReadOrders = holdsAny(session?.user?.roles ?? [], ORDER_VIEW_ROLES)
  const dateTime = useDateTime()
  const reasonText = (reason: string) => {
    const key = `admin.sales.returnReason.${reason}`
    return isMessageKey(key) ? t(key) : reason
  }
  const [status, setStatus] = useState<ReturnStatus | ''>('')
  const [warehouseId, setWarehouseId] = useState<string>('')
  const [orderId, setOrderId] = useState<string>('')

  const returns = useQuery({
    queryKey: [...STAFF_RETURNS_KEY, { status, warehouseId, orderId }],
    queryFn: () => listBackofficeReturns({ status, warehouseId, orderId }),
  })

  return (
    <div className="mt-6">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-card bg-paper-2 p-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-status" className="font-label text-sm text-ink">
            {t('admin.sales.returns.status')}
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ReturnStatus | '')}
            className="h-10 rounded-control border border-rule-2 bg-paper px-3 text-sm text-ink"
          >
            <option value="">{t('admin.sales.returns.allStatuses')}</option>
            {RETURN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`admin.sales.returnStatus.${s}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-warehouse" className="font-label text-sm text-ink">
            {t('admin.sales.returns.warehouse')}
          </label>
          <select
            id="filter-warehouse"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            className="h-10 rounded-control border border-rule-2 bg-paper px-3 text-sm text-ink"
          >
            <option value="">{t('admin.sales.returns.allWarehouses')}</option>
            {WAREHOUSES.map((wh) => (
              <option key={wh} value={wh}>
                {wh}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-order" className="font-label text-sm text-ink">
            {t('admin.sales.returns.orderId')}
          </label>
          <input
            type="text"
            id="filter-order"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder={t('admin.sales.returns.orderPlaceholder')}
            className="h-10 rounded-control border border-rule-2 bg-paper px-3 text-sm text-ink"
          />
        </div>
      </div>

      {/* Returns Table */}
      <div className="relative mt-6 overflow-x-auto">
        {returns.isError ? (
          <FormAlert message={t('admin.sales.returns.loadError')} />
        ) : returns.isLoading || !returns.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.sales.returns.loading')}
          </p>
        ) : returns.data.items.length === 0 ? (
          <p className="mt-4 text-ink-2">{t('admin.sales.returns.empty')}</p>
        ) : (
          <table className="w-full min-w-[50rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {COLUMNS.map((column) => (
                  <th key={column} className="py-3 pr-4 font-label">
                    {t(`admin.sales.returns.col.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {returns.data.items.map((rma) => {
                const totalQty = rma.lines.reduce((s, l) => s + l.quantity, 0)
                return (
                  <tr key={rma.returnId} className="hover:bg-paper-2">
                    <td className="py-3 pr-4">
                      <Link
                        href={`/admin/returns/${encodeURIComponent(rma.returnId)}`}
                        className="font-label text-accent underline"
                      >
                        {rma.returnId}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      {canReadOrders ? (
                        <Link
                          href={`/admin/orders/${encodeURIComponent(rma.orderId)}`}
                          className="text-ink hover:underline"
                        >
                          {rma.orderId}
                        </Link>
                      ) : (
                        <span className="text-ink">{rma.orderId}</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-muted">{rma.warehouseId}</td>
                    <td className="py-3 pr-4">
                      <span className="font-label text-ink">{reasonText(rma.reason)}</span>
                    </td>
                    <td className="py-3 pr-4 tabular-nums">
                      {t(totalQty > 1 ? 'admin.sales.returns.itemCountMany' : 'admin.sales.returns.itemCountOne', {
                        count: totalQty,
                      })}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={RETURN_STATUS_TONES[rma.status]}>
                        {t(`admin.sales.returnStatus.${rma.status}`)}
                      </StatusBadge>
                    </td>
                    <td className="py-3 pr-4 tabular-nums">
                      {rma.refund ? formatVnd(rma.refund.amountVnd) : '—'}
                    </td>
                    <td className="py-3 text-muted">
                      {dateTime(rma.createdAt)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
