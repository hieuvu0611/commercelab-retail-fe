'use client'

import { AlertTriangle, CheckCircle2, FileSpreadsheet, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { ReconciliationOverview } from '@/types/finance'
import { cn } from '@/utils/tw-merge'

interface FinanceOverviewProps {
  overview: ReconciliationOverview | undefined
  batchTotal: number
  entryTotal: number
}

export function FinanceOverview({ overview, batchTotal, entryTotal }: FinanceOverviewProps) {
  const { t, locale } = useI18n()
  const count = (value: number) => value.toLocaleString(locale)
  const openCount = overview?.openDiscrepancies ?? 0
  const hasOpen = openCount > 0

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card label={t('admin.fin.card.batches')} icon={<FileSpreadsheet className="h-4 w-4" />}>
        <span className="text-2xl font-semibold text-ink">{count(overview?.totalBatches ?? batchTotal)}</span>
        <span className="text-xs text-ink-2">
          {t('admin.fin.card.batchesDetail', {
            reconciled: count(overview?.reconciledBatches ?? 0),
            pending: count(overview?.pendingBatches ?? 0),
          })}
        </span>
      </Card>

      <Card label={t('admin.fin.card.lines')} icon={<CheckCircle2 className="h-4 w-4 text-success" />}>
        <span className="text-2xl font-semibold text-ink">{count(overview?.matchedLines ?? 0)}</span>
        <span className="text-xs text-ink-2">
          {t('admin.fin.card.linesDetail', { total: count(overview?.totalLinesProcessed ?? 0) })}
        </span>
      </Card>

      <Card
        label={t('admin.fin.card.open')}
        icon={<AlertTriangle className={cn('h-4 w-4', hasOpen && 'text-warning')} />}
        className={hasOpen ? 'border-warning bg-warning-soft' : undefined}
      >
        <span className={cn('text-2xl font-semibold text-ink', hasOpen && 'text-warning')}>{count(openCount)}</span>
        <span className="text-xs font-medium text-warning">
          {t('admin.fin.card.gap', { amount: formatVnd(overview?.totalDiscrepancyVnd ?? 0) })}
        </span>
      </Card>

      <Card label={t('admin.fin.card.balance')} icon={<Scale className="h-4 w-4 text-success" />}>
        <span className="text-sm font-semibold text-success">{t('admin.fin.card.balanceRule')}</span>
        <span className="text-xs text-ink-2">{t('admin.fin.card.balanceDetail', { count: count(entryTotal) })}</span>
      </Card>
    </div>
  )
}

interface CardProps {
  label: string
  icon: ReactNode
  className?: string
  children: ReactNode
}

function Card({ label, icon, className, children }: CardProps) {
  return (
    <div className={cn('rounded-card border border-rule bg-paper p-4', className)}>
      <div className="flex items-center justify-between text-ink-2">
        <span className="text-xs font-medium">{label}</span>
        {icon}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-2">{children}</div>
    </div>
  )
}
