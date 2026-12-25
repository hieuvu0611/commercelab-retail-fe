'use client'

import { ANALYTICS_ROLES, holdsAny } from '@/configs/admin-access'
import { ANALYTICS_SYNC_ROLES } from '@/configs/admin-actions'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import {
  OLAP_ANALYTICS_KEY,
  fetchOlapAnalytics,
  syncOlapAnalytics,
} from '@/metrics/analytics-api'
import { useI18n } from '@/i18n'
import { PageHeader } from './page-header'
import { isMessageKey } from './sales-display'
import { StaffOnly } from './staff-only'
import { apiErrorMessage } from '@/services/api/error-message'

export function AnalyticsDashboard() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t('admin.olap.title')} intro={t('admin.olap.intro')} />
      <StaffOnly role={[...ANALYTICS_ROLES]} what={t('admin.olap.what')}>
        <OlapView />
      </StaffOnly>
    </>
  )
}

function OlapView() {
  const { t, locale } = useI18n()
  const count = (value: number) => value.toLocaleString(locale)
  const statusLabel = (status: string) => {
    const key = `admin.sales.orderStatus.${status}`
    return isMessageKey(key) ? t(key) : status
  }
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const canSync = holdsAny(session?.user?.roles ?? [], ANALYTICS_SYNC_ROLES)
  const [period, setPeriod] = useState('30D')
  const [syncing, setSyncing] = useState(false)
  const [syncNote, setSyncNote] = useState<string>()
  const [syncErr, setSyncErr] = useState<string>()

  const olap = useQuery({
    queryKey: [...OLAP_ANALYTICS_KEY, period],
    queryFn: () => fetchOlapAnalytics(period),
    retry: false,
  })

  async function runSync() {
    setSyncing(true)
    setSyncNote(undefined)
    setSyncErr(undefined)
    try {
      const res = await syncOlapAnalytics()
      setSyncNote(
        t('admin.olap.synced', {
          orders: count(res.ordersSynced),
          shipments: count(res.shipmentsSynced),
          rows: count(res.inventoryRowsSynced),
        })
      )
      await queryClient.invalidateQueries({ queryKey: OLAP_ANALYTICS_KEY })
    } catch (err) {
      setSyncErr(apiErrorMessage(err, t, 'admin.olap.syncFailed'))
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label htmlFor="olap-period" className="font-label text-sm text-ink">
            {t('admin.olap.window')}
          </label>
          <select
            id="olap-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-control h-11 border border-rule-2 bg-paper px-3 text-sm"
          >
            <option value="7D">{t('admin.olap.last7')}</option>
            <option value="30D">{t('admin.olap.last30')}</option>
            <option value="90D">{t('admin.olap.last90')}</option>
          </select>
        </div>
        {canSync && (
          <button type="button" disabled={syncing} onClick={() => void runSync()} className="btn btn-primary">
            {t(syncing ? 'admin.olap.syncing' : 'admin.olap.sync')}
          </button>
        )}
      </div>

      {syncNote && (
        <p role="status" className="border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink">
          {syncNote}
        </p>
      )}
      {syncErr && <FormAlert message={syncErr} />}

      {olap.isError ? (
        <FormAlert message={t('admin.olap.loadFailed')} />
      ) : !olap.data ? (
        <p role="status" className="text-ink-2">
          {t('admin.olap.loading')}
        </p>
      ) : (
        <>
          <aside
            role="note"
            className="border-l-4 border-warning bg-paper-2 px-4 py-3 text-sm text-ink"
          >
            <p className="font-label">
              {olap.data.metadata.source} ({olap.data.metadata.database}) ·{' '}
              {olap.data.metadata.lagSeconds !== null
                ? t('admin.olap.lag', {
                    seconds: count(olap.data.metadata.lagSeconds),
                    time: new Date(olap.data.metadata.lastSyncedAt!).toLocaleTimeString(
                      locale === 'en' ? 'en-GB' : 'vi-VN'
                    ),
                  })
                : t('admin.olap.notSynced')}
            </p>
            <p className="mt-1 text-xs text-ink-2">{olap.data.metadata.policyNotice}</p>
          </aside>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label={t('admin.olap.totalOrders')} value={count(olap.data.kpis.totalOrders)} />
            <KpiCard label={t('admin.olap.gmv')} value={formatVnd(olap.data.kpis.grossGmvVnd)} />
            <KpiCard label={t('admin.olap.discount')} value={formatVnd(olap.data.kpis.totalDiscountVnd)} />
            <KpiCard label={t('admin.olap.aov')} value={formatVnd(olap.data.kpis.avgOrderValueVnd)} />
            <KpiCard
              label={t('admin.olap.prepaidCod')}
              value={`${count(olap.data.kpis.prepaidOrders)} / ${count(olap.data.kpis.codOrders)}`}
            />
            <KpiCard label={t('admin.olap.deliveredOrders')} value={count(olap.data.kpis.deliveredOrders)} />
            <KpiCard label={t('admin.olap.openCases')} value={count(olap.data.kpis.openExceptionCases)} />
            <KpiCard label={t('admin.olap.rma')} value={count(olap.data.kpis.totalRmaRequests)} />
          </section>

          <section>
            <h2 className="font-label text-lg text-ink">{t('admin.olap.warehouseTitle')}</h2>
            {olap.data.byWarehouse.length === 0 ? (
              <p className="mt-2 text-sm text-ink-2">{t('admin.olap.noWarehouse')}</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-rule-2 text-ink">
                      <th scope="col" className="font-label py-2 pr-4">{t('admin.olap.warehouse')}</th>
                      <th scope="col" className="font-label py-2 pr-4">{t('admin.olap.shipments')}</th>
                      <th scope="col" className="font-label py-2 pr-4">{t('admin.olap.delivered')}</th>
                      <th scope="col" className="font-label py-2 pr-4">{t('admin.olap.codAssigned')}</th>
                      <th scope="col" className="font-label py-2 pr-4">{t('admin.olap.available')}</th>
                      <th scope="col" className="font-label py-2">{t('admin.olap.reserved')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {olap.data.byWarehouse.map((wh) => (
                      <tr key={wh.warehouseId} className="border-b border-rule">
                        <td className="py-2 pr-4 font-label text-ink">{wh.warehouseId}</td>
                        <td className="py-2 pr-4 tabular-nums">{count(wh.shipments)}</td>
                        <td className="py-2 pr-4 tabular-nums">{count(wh.delivered)}</td>
                        <td className="py-2 pr-4 tabular-nums">{formatVnd(wh.codToCollectVnd)}</td>
                        <td className="py-2 pr-4 tabular-nums">{count(wh.availableUnits)}</td>
                        <td className="py-2 tabular-nums">{count(wh.reservedUnits)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2 className="font-label text-lg text-ink">{t('admin.olap.statusTitle')}</h2>
            <div className="mt-2 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {olap.data.byStatus.map((row) => (
                <div key={row.status} className="rounded border border-rule bg-paper-2 p-3 text-sm">
                  <p className="font-label text-ink">{statusLabel(row.status)}</p>
                  <p className="mt-1 text-xs text-ink-2">
                    {t('admin.olap.statusDetail', { orders: count(row.orders), gmv: formatVnd(row.gmvVnd) })}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-rule bg-paper-2 p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-medium tabular-nums text-ink">{value}</p>
    </div>
  )
}
