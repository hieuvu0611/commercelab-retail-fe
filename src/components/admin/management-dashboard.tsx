'use client'

import { METRICS_ROLES } from '@/configs/admin-access'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import {
  TrendingUp,
  DollarSign,
  Package,
  Truck,
  AlertTriangle,
  Clock,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { FormAlert } from '@/components/auth/form-alert'
import { useSession } from 'next-auth/react'
import { reachableHref } from '@/configs/admin-access'
import { useI18n } from '@/i18n'
import { fetchManagementMetrics, METRICS_KEY } from '@/metrics/metrics-api'
import { formatVnd } from '@/catalog/money'
import { cn } from '@/utils/tw-merge'
import { StaffOnly } from './staff-only'
import { apiErrorMessage } from '@/services/api/error-message'

export function ManagementDashboard() {
  const { t } = useI18n()
  return (
    <StaffOnly role={METRICS_ROLES} what={t('admin.metrics.what')}>
      <ManagementDashboardView />
    </StaffOnly>
  )
}

function ManagementDashboardView() {
  const roles = useSession().data?.user?.roles ?? []
  const [period, setPeriod] = useState<'TODAY' | '7D' | '30D'>('TODAY')
  const { t } = useI18n()

  const { data: metrics, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: METRICS_KEY(period),
    queryFn: () => fetchManagementMetrics(period),
  })

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            {t('admin.dashboard.title')}
          </h1>
          <p className="text-sm text-ink-2 mt-1">{t('admin.dashboard.subtitle')}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex rounded-control border border-rule bg-paper p-1 text-xs font-semibold">
            {(['TODAY', '7D', '30D'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={cn(
                  'rounded-xs px-3 py-1 transition-colors',
                  period === p ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'
                )}
              >
                {p === 'TODAY' && t('admin.dashboard.period.today')}
                {p === '7D' && t('admin.dashboard.period.7d')}
                {p === '30D' && t('admin.dashboard.period.30d')}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label={t('admin.dashboard.refreshMetrics')}
            className="btn btn-secondary size-9 p-0 inline-flex items-center justify-center"
          >
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
          </button>
        </div>
      </div>

      {metrics?.metadata && (
        <div
          data-testid="sc12-policy-banner"
          className="rounded-card border border-rule bg-paper-2 p-4 text-xs text-ink-2 space-y-1 shadow-xs"
        >
          <div className="flex items-center gap-2 text-ink font-semibold">
            <ShieldAlert className="size-4 text-warn shrink-0" />
            <span>{t('admin.dashboard.sc12Title')}</span>
          </div>
          <p className="leading-relaxed">
            <strong>{t('admin.dashboard.sourceLabel')}</strong> {metrics.metadata.source} ·{' '}
            <strong>{t('admin.dashboard.updatedAtLabel')}</strong>{' '}
            {new Date(metrics.metadata.asOf).toLocaleTimeString()} · {t('admin.dashboard.policyNotice')}
          </p>
        </div>
      )}

      {isError ? (
        <FormAlert
          message={apiErrorMessage(error, t, 'admin.dashboard.loadError')}
        />
      ) : isLoading || !metrics ? (
        <div className="py-12 text-center text-sm text-ink-2">{t('admin.dashboard.loading')}</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-card border border-rule bg-paper p-5 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-2">
                  {t('admin.dashboard.kpi.netCollection')}
                </span>
                <span className="rounded-full bg-ok-soft p-1.5 text-ok">
                  <DollarSign className="size-4" />
                </span>
              </div>
              <div className="text-xl font-bold tracking-tight break-words text-ink">
                {formatVnd(metrics.overview.netCollectionVnd)}
              </div>
              <p className="text-[11px] text-muted">
                {t('admin.dashboard.kpi.collected')}:{' '}
                {formatVnd(metrics.overview.grossCollectedVnd)} ·{' '}
                {t('admin.dashboard.kpi.refunded')}:{' '}
                {formatVnd(metrics.overview.totalRefundedVnd)}
              </p>
              <p className="text-[11px] text-muted">
                {t('admin.figures.pendingRefunds', {
                  amount: formatVnd(metrics.overview.pendingRefundsVnd),
                  count: metrics.overview.pendingRefundOrderCount,
                })}
              </p>
            </div>

            <div className="rounded-card border border-rule bg-paper p-5 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-2">
                  {t('admin.dashboard.kpi.confirmationRate')}
                </span>
                <span className="rounded-full bg-accent/10 p-1.5 text-accent">
                  <TrendingUp className="size-4" />
                </span>
              </div>
              <div className="text-xl font-bold tracking-tight break-words text-ink">
                {metrics.overview.confirmationRate === null
                  ? t('admin.figures.noOrders')
                  : `${metrics.overview.confirmationRate}%`}
              </div>
              <p className="text-[11px] text-muted">
                {t('admin.dashboard.kpi.confirmedRatio', {
                  confirmed: metrics.overview.confirmedOrders,
                  total: metrics.overview.totalOrders,
                })}
              </p>
            </div>

            <div className="rounded-card border border-rule bg-paper p-5 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-2">
                  {t('admin.dashboard.kpi.availableInventory')}
                </span>
                <span className="rounded-full bg-paper-2 p-1.5 text-ink-2">
                  <Package className="size-4" />
                </span>
              </div>
              <div className="text-xl font-bold tracking-tight break-words text-ink">
                {metrics.overview.availableInventoryUnits.toLocaleString()}{' '}
                {t('admin.dashboard.kpi.unitsSuffix')}
              </div>
              <p className="text-[11px] text-muted">
                {t('admin.dashboard.kpi.reservedInventory', {
                  count: metrics.overview.reservedInventoryUnits,
                })}
              </p>
            </div>

            <div className="rounded-card border border-rule bg-paper p-5 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-2">
                  {t('admin.dashboard.kpi.onTimeDelivery')}
                </span>
                <span className="rounded-full bg-ok-soft p-1.5 text-ok">
                  <Truck className="size-4" />
                </span>
              </div>
              <div className="text-xl font-bold tracking-tight break-words text-ink">
                {metrics.overview.onTimeDeliveryRate === null
                  ? t('admin.dashboard.kpi.noParcelsDue')
                  : `${metrics.overview.onTimeDeliveryRate}%`}
              </div>
              <p className="text-[11px] text-muted">
                {t('admin.dashboard.kpi.warehouseDeliveryNote')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-card border border-rule bg-paper p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-rule pb-3">
                <h3 className="font-label text-base font-bold text-ink">
                  {t('admin.dashboard.caseAging.title')}
                </h3>
                <span className="rounded-xs bg-paper-2 px-2 py-0.5 text-xs font-bold text-ink">
                  {t('admin.dashboard.caseAging.openCount', {
                    count: metrics.caseAging.totalOpenCases,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-control bg-paper-2 p-3">
                  <span className="text-xs text-ink-2 block">
                    {t('admin.dashboard.caseAging.under2h')}
                  </span>
                  <span className="text-xl font-bold text-ink">{metrics.caseAging.openUnder2h}</span>
                </div>
                <div className="rounded-control bg-paper-2 p-3">
                  <span className="text-xs text-ink-2 block">
                    {t('admin.dashboard.caseAging.between2And24h')}
                  </span>
                  <span className="text-xl font-bold text-ink">{metrics.caseAging.open2to24h}</span>
                </div>
                <div className="rounded-control bg-paper-2 p-3">
                  <span className="text-xs text-ink-2 block">
                    {t('admin.dashboard.caseAging.over24h')}
                  </span>
                  <span className="text-xl font-bold text-warn">{metrics.caseAging.openOver24h}</span>
                </div>
              </div>

              {metrics.caseAging.overdueSlaCount > 0 && (
                <div className="flex items-center gap-2 rounded-control border border-warn bg-warn-soft p-3 text-xs text-warn">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    {t('admin.dashboard.caseAging.overdueSlaPrefix')}{' '}
                    <strong>
                      {t('admin.dashboard.caseAging.overdueSlaCount', {
                        count: metrics.caseAging.overdueSlaCount,
                      })}
                    </strong>{' '}
                    {t('admin.dashboard.caseAging.overdueSlaSuffix')}
                  </span>
                </div>
              )}

              {metrics.caseAging.assignedOverdueCount > 0 && (
                <p className="text-xs text-warn">
                  {t('admin.figures.assignedOverdue', { count: metrics.caseAging.assignedOverdueCount })}
                </p>
              )}

              {metrics.caseAging.byOwner.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-ink-2">{t('admin.figures.byOwner')}</h4>
                  <ul className="divide-y divide-rule text-xs">
                    {metrics.caseAging.byOwner.map((owner) => (
                      <li key={owner.ownerId ?? 'unassigned'} className="flex justify-between gap-3 py-1.5">
                        <span className="min-w-0 break-words text-ink">
                          {owner.ownerId ?? t('admin.figures.unassigned')}
                        </span>
                        <span className="shrink-0 text-ink-2">
                          {t('admin.figures.ownerCounts', { open: owner.openCount, overdue: owner.overdueCount })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2">
                <Link
                  href="/admin/cases"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                >
                  <span>{t('admin.dashboard.caseAging.openBoard')}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            <div className="rounded-card border border-rule bg-paper p-6 space-y-4 shadow-xs">
              <h3 className="font-label text-base font-bold text-ink border-b border-rule pb-3">
                {t('admin.dashboard.quickActions.title')}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {reachableHref('/admin/approvals', roles) && (
                <Link
                  href="/admin/approvals"
                  className="rounded-control border border-rule p-3.5 hover:bg-paper-2 transition-colors space-y-1 block"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-ink">
                      {t('admin.dashboard.quickActions.approvalsTitle')}
                    </span>
                    <Clock className="size-4 text-ink-2" />
                  </div>
                  <p className="text-xs text-ink-2">
                    {t('admin.dashboard.quickActions.approvalsDesc')}
                  </p>
                </Link>
                )}

                {reachableHref('/admin/cases', roles) && (
                <Link
                  href="/admin/cases"
                  className="rounded-control border border-rule p-3.5 hover:bg-paper-2 transition-colors space-y-1 block"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-ink">
                      {t('admin.dashboard.quickActions.casesTitle')}
                    </span>
                    <AlertTriangle className="size-4 text-warn" />
                  </div>
                  <p className="text-xs text-ink-2">
                    {t('admin.dashboard.quickActions.casesDesc')}
                  </p>
                </Link>
                )}

                {reachableHref('/admin/ledger', roles) && (
                <Link
                  href="/admin/ledger"
                  className="rounded-control border border-rule p-3.5 hover:bg-paper-2 transition-colors space-y-1 block"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-ink">
                      {t('admin.dashboard.quickActions.ledgerTitle')}
                    </span>
                    <DollarSign className="size-4 text-ink-2" />
                  </div>
                  <p className="text-xs text-ink-2">
                    {t('admin.dashboard.quickActions.ledgerDesc')}
                  </p>
                </Link>
                )}

                {reachableHref('/admin/orders', roles) && (
                <Link
                  href="/admin/orders"
                  className="rounded-control border border-rule p-3.5 hover:bg-paper-2 transition-colors space-y-1 block"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-ink">
                      {t('admin.dashboard.quickActions.ordersTitle')}
                    </span>
                    <Package className="size-4 text-ink-2" />
                  </div>
                  <p className="text-xs text-ink-2">
                    {t('admin.dashboard.quickActions.ordersDesc')}
                  </p>
                </Link>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
