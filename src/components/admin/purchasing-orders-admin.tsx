'use client'

import { holdsAny, PROCUREMENT_ROLES } from '@/configs/admin-access'
import { PURCHASE_CREATOR_ROLES } from '@/configs/admin-actions'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { WAREHOUSES } from '@/configs/roles'
import { listPurchaseOrders, PURCHASE_ORDERS_KEY } from '@/procurement/procurement-api'
import type { POStatus, PurchaseOrder } from '@/types/procurement'
import { useI18n, type MessageKey } from '@/i18n'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'

const STATUS_LABELS: Record<POStatus, { labelKey: MessageKey; tone: StatusTone }> = {
  DRAFT: { labelKey: 'admin.po.status.DRAFT', tone: 'neutral' },
  PENDING_APPROVAL: { labelKey: 'admin.po.status.PENDING_APPROVAL', tone: 'warning' },
  APPROVED: { labelKey: 'admin.po.status.APPROVED', tone: 'success' },
  REJECTED: { labelKey: 'admin.po.status.REJECTED', tone: 'danger' },
  ORDERED: { labelKey: 'admin.po.status.ORDERED', tone: 'neutral' },
  PARTIALLY_RECEIVED: { labelKey: 'admin.po.status.PARTIALLY_RECEIVED', tone: 'warning' },
  COMPLETED: { labelKey: 'admin.po.status.COMPLETED', tone: 'success' },
  CANCELLED: { labelKey: 'admin.po.status.CANCELLED', tone: 'neutral' },
}

export function PurchasingOrdersAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={PROCUREMENT_ROLES} what={t('admin.po.what')}>
      <PurchasingOrdersList />
    </StaffOnly>
  )
}

function PurchasingOrdersList() {
  const { data: session } = useSession()
  const canWrite = holdsAny(session?.user?.roles ?? [], PURCHASE_CREATOR_ROLES)
  const { t } = useI18n()
  const [warehouseId, setWarehouseId] = useState<string>('')
  const [status, setStatus] = useState<string>('')

  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: [...PURCHASE_ORDERS_KEY, { warehouseId, status }],
    queryFn: () => listPurchaseOrders({ warehouseId: warehouseId || undefined, status: status || undefined }),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.po.title')}
        intro={t('admin.po.intro')}
        actions={
          <>
            <Link href="/admin/purchasing/replenishment" className="btn btn-secondary">
              {t('admin.repl.link')}
            </Link>
            <Link href="/admin/purchasing/suppliers" className="btn btn-secondary">
              {t('admin.po.suppliers')}
            </Link>
            {canWrite && (
              <Link href="/admin/purchasing/orders/new" className="btn btn-primary">
                {t('admin.po.create')}
              </Link>
            )}
          </>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-card bg-paper-2 p-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-warehouse" className="font-label text-sm text-ink">
            {t('admin.inv.warehouse')}
          </label>
          <select
            id="filter-warehouse"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
          >
            <option value="">{t('admin.po.allWarehouses')}</option>
            {WAREHOUSES.map((wh) => (
              <option key={wh} value={wh}>
                {wh}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-status" className="font-label text-sm text-ink">
            {t('admin.inv.status')}
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">{t('admin.po.allStatuses')}</option>
            {Object.keys(STATUS_LABELS).map((st) => (
              <option key={st} value={st}>
                {t(STATUS_LABELS[st as POStatus].labelKey)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="p-8 text-center text-sm text-muted">{t('admin.po.loading')}</div>
      ) : error ? (
        <div className="p-8 text-center text-sm text-error">{t('admin.po.loadFailed')}</div>
      ) : orders.length === 0 ? (
        <div className="rounded-card border border-dashed border-rule-2 p-12 text-center text-sm text-muted">
          {t('admin.po.empty')}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-rule bg-paper">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
              <tr>
                <th className="px-4 py-3">{t('admin.po.number')}</th>
                <th className="px-4 py-3">{t('admin.po.supplier')}</th>
                <th className="px-4 py-3">{t('admin.inv.warehouse')}</th>
                <th className="px-4 py-3">{t('admin.po.totalAmount')}</th>
                <th className="px-4 py-3">{t('admin.inv.status')}</th>
                <th className="px-4 py-3">{t('admin.po.createdByColumn')}</th>
                <th className="px-4 py-3 text-right">{t('admin.inv.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {orders.map((po: PurchaseOrder) => {
                const badge = STATUS_LABELS[po.status]
                return (
                  <tr key={po.poId} className="hover:bg-paper-2 transition-colors">
                    <td className="px-4 py-3 font-medium text-ink">
                      <Link href={`/admin/purchasing/orders/${po.poId}`} className="text-accent hover:underline">
                        {po.poId}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink">{po.supplierName || po.supplierId}</td>
                    <td className="px-4 py-3 text-ink-2">{po.warehouseId}</td>
                    <td className="px-4 py-3 font-medium text-ink">{formatVnd(po.totalAmountVnd)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={badge?.tone}>{badge ? t(badge.labelKey) : po.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-ink-2">{po.createdBy}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/purchasing/orders/${po.poId}`}
                        className="btn-row"
                      >
                        {t('admin.po.viewDetails')}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
