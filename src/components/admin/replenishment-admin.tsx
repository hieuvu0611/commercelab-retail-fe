'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { holdsAny, PROCUREMENT_ROLES, WAREHOUSE_ROLES } from '@/configs/admin-access'
import { WAREHOUSES } from '@/configs/roles'
import { useI18n } from '@/i18n'
import { warehousesInScope } from '@/inventory/scope'
import { PageHeader } from './page-header'
import { LowStockTable } from './replenishment-low-stock'
import { ReplenishmentRequests } from './replenishment-requests'
import { StaffOnly } from './staff-only'

export function ReplenishmentAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={PROCUREMENT_ROLES} what={t('admin.repl.what')}>
      <ReplenishmentView />
    </StaffOnly>
  )
}

function ReplenishmentView() {
  const { t } = useI18n()
  const user = useSession().data?.user
  const scopes = user?.warehouseScopes ?? []
  const isWarehouseBound = holdsAny(user?.roles ?? [], WAREHOUSE_ROLES) && !scopes.includes('ALL')
  const warehouses = isWarehouseBound ? warehousesInScope(scopes) : WAREHOUSES
  const [selected, setSelected] = useState('')
  const warehouseId = selected || warehouses[0] || ''

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.repl.title')}
        intro={t('admin.repl.intro')}
        actions={
          <Link href="/admin/purchasing" className="btn btn-secondary">
            {t('admin.po.back')}
          </Link>
        }
      />
      {!warehouseId ? (
        <p className="text-sm text-muted">{t('admin.repl.noWarehouse')}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1.5 rounded-card bg-paper-2 p-4">
            <label htmlFor="repl-warehouse" className="font-label text-sm text-ink">
              {t('admin.inv.warehouse')}
            </label>
            <select id="repl-warehouse" value={warehouseId} onChange={(e) => setSelected(e.target.value)}>
              {warehouses.map((warehouse) => (
                <option key={warehouse} value={warehouse}>
                  {warehouse}
                </option>
              ))}
            </select>
          </div>
          <LowStockTable key={warehouseId} warehouseId={warehouseId} />
          <ReplenishmentRequests warehouseId={warehouseId} />
        </>
      )}
    </div>
  )
}
