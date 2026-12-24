'use client'

import { WAREHOUSE_ROLES } from '@/configs/admin-access'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { listInventory } from '@/inventory/admin-inventory-api'
import { warehousesInScope } from '@/inventory/scope'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import type { InventoryRow } from '@/types/inventory'
import { InventoryNav } from './inventory-nav'
import { MovementsPanel, OpeningStockPanel } from './inventory-panels'
import { PageHeader } from './page-header'
import { Pager } from './pager'
import { StaffOnly } from './staff-only'

const PAGE_SIZE = 15
const QUERY_KEY = ['admin-inventory']
const MANAGER_ROLE = 'WAREHOUSE_MGR'

type Panel = { kind: 'opening' } | { kind: 'history'; row: InventoryRow }

export function InventoryAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={WAREHOUSE_ROLES} what={t('admin.inv.what')}>
      <InventoryList />
    </StaffOnly>
  )
}

const HEADINGS: MessageKey[] = [
  'admin.inv.sku',
  'admin.inv.warehouse',
  'admin.inv.onHand',
  'admin.inv.unsellable',
  'admin.inv.reserved',
  'admin.inv.committed',
  'admin.inv.available',
]
const NUMBER_FIELDS = ['onHand', 'unsellable', 'reserved', 'committed', 'available'] as const

function InventoryList() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const warehouses = warehousesInScope(session?.user?.warehouseScopes ?? [])
  const isManager = session?.user?.roles.includes(MANAGER_ROLE) ?? false
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [warehouse, setWarehouse] = useState<string>()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [notice, setNotice] = useState<string>()
  const inventory = useQuery({
    queryKey: [...QUERY_KEY, { warehouse, warehouses, q, page }],
    queryFn: () => listInventory({ warehouse, warehouses, q, page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })

  return (
    <div>
      <div className="mb-4">
        <PageHeader
          title={t('admin.inv.title')}
          intro={t('admin.inv.intro')}
          actions={
            isManager && (
              <button
                type="button"
                onClick={() => {
                  setNotice(undefined)
                  setPanel({ kind: 'opening' })
                }}
                className="btn btn-primary"
              >
                {t('admin.inv.addOpening')}
              </button>
            )
          }
        />
      </div>
      <InventoryNav />
      <div className="flex flex-wrap items-end gap-3">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            setQ(search.trim())
            setPage(1)
          }}
          className="flex items-end gap-2"
        >
          <div className="w-52 sm:w-64">
            <TextField
              label={t('admin.inv.searchLabel')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            {t('admin.inv.search')}
          </button>
        </form>
        {warehouses.length > 1 ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="inventory-warehouse" className="font-label text-sm text-ink">
              {t('admin.inv.warehouse')}
            </label>
            <select
              id="inventory-warehouse"
              value={warehouse ?? ''}
              onChange={(event) => {
                setWarehouse(event.target.value || undefined)
                setPage(1)
              }}
              className="h-11"
            >
              <option value="">{t('admin.inv.allWarehouses')}</option>
              {warehouses.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>
        ) : (
          warehouses.length === 1 && (
            <p className="pb-3 text-sm text-ink-2">
              {t('admin.inv.showingWarehouse', { warehouse: warehouses[0] })}
            </p>
          )
        )}
      </div>
      {!isManager && (
        <p className="mt-3 text-sm text-muted">{t('admin.inv.managersOnly')}</p>
      )}

      {notice && (
        <p
          role="status"
          className="mt-4 max-w-[40rem] border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {notice}
        </p>
      )}

      {panel?.kind === 'opening' && (
        <OpeningStockPanel
          warehouses={warehouses}
          onCancel={() => setPanel(null)}
          onDone={(message) => {
            setNotice(message)
            setPanel(null)
            void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
            void queryClient.invalidateQueries({ queryKey: ['admin-inventory-movements'] })
          }}
        />
      )}
      {panel?.kind === 'history' && (
        <MovementsPanel
          key={`${panel.row.skuId}|${panel.row.warehouseId}`}
          skuId={panel.row.skuId}
          warehouseId={panel.row.warehouseId}
          onCancel={() => setPanel(null)}
        />
      )}

      <div className="relative mt-8 overflow-x-auto">
        {inventory.isError ? (
          <FormAlert message={t('admin.inv.loadFailed')} />
        ) : !inventory.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.inv.loading')}
          </p>
        ) : inventory.data.items.length === 0 ? (
          <p className="text-ink-2">{t('admin.inv.noMatch')}</p>
        ) : (
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.inv.caption')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {HEADINGS.map((heading) => (
                  <th key={heading} scope="col" className="font-label py-3 pr-4">
                    {t(heading)}
                  </th>
                ))}
                <th scope="col" className="py-3">
                  <span className="sr-only">{t('admin.inv.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {inventory.data.items.map((row) => (
                <tr
                  key={`${row.warehouseId}|${row.skuId}`}
                  className="border-b border-rule align-top"
                >
                  <th scope="row" className="py-3 pr-4 font-normal text-ink">
                    {row.skuId}
                  </th>
                  <td className="py-3 pr-4">{row.warehouseId}</td>
                  {NUMBER_FIELDS.map((field) => (
                    <td
                      key={field}
                      className={`py-3 pr-4 tabular-nums ${field === 'available' ? 'font-label text-ink' : ''}`}
                    >
                      {row[field].toLocaleString(locale)}
                    </td>
                  ))}
                  <td className="py-3">
                    <button
                      type="button"
                      aria-label={t('admin.inv.historyLabel', {
                        sku: row.skuId,
                        warehouse: row.warehouseId,
                      })}
                      onClick={() => {
                        setNotice(undefined)
                        setPanel({ kind: 'history', row })
                      }}
                      className="btn-row"
                    >
                      {t('admin.inv.history')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pager page={page} pageCount={inventory.data?.pageCount ?? 1} onPageChange={setPage} />
    </div>
  )
}
