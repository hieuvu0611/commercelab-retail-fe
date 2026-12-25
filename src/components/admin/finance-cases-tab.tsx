'use client'

import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { ReconciliationCase } from '@/types/finance'
import { CASE_STATUS_TONES, useCauseLabel } from './finance-display'
import { FinanceTable, type FinanceColumn } from './finance-table'
import { StatusBadge } from './status-badge'

const CASE_FILTERS = ['ALL', 'OPEN', 'PENDING_APPROVAL', 'RESOLVED'] as const

const COLUMNS: FinanceColumn[] = [
  { label: 'admin.fin.col.caseId' },
  { label: 'admin.fin.col.kind' },
  { label: 'admin.fin.col.orderId' },
  { label: 'admin.fin.col.transactionRef' },
  { label: 'admin.fin.col.expected', alignRight: true },
  { label: 'admin.fin.col.actual', alignRight: true },
  { label: 'admin.fin.col.difference', alignRight: true },
  { label: 'admin.fin.col.status' },
  { label: 'admin.fin.col.owner' },
  { label: 'admin.fin.col.rootCause' },
  { label: 'admin.fin.col.action', alignRight: true },
]

interface FinanceCasesTabProps {
  cases: ReconciliationCase[]
  isLoading: boolean
  filter: string
  onFilterChange: (filter: string) => void
  onResolve: (discrepancyCase: ReconciliationCase) => void
}

export function FinanceCasesTab({ cases, isLoading, filter, onFilterChange, onResolve }: FinanceCasesTabProps) {
  const { t, locale } = useI18n()
  const causeLabel = useCauseLabel()
  const status = isLoading
    ? t('admin.fin.cases.loading')
    : cases.length === 0
      ? t('admin.fin.cases.empty')
      : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {CASE_FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => onFilterChange(value)}
              className={`rounded-control min-h-9 px-3 text-sm font-medium ${
                filter === value ? 'bg-accent text-accent-ink' : 'bg-paper-2 text-ink-2 hover:bg-paper-3 hover:text-ink'
              }`}
            >
              {value === 'ALL' ? t('admin.fin.filter.ALL') : t(`admin.fin.caseStatus.${value}`)}
            </button>
          ))}
        </div>

        <span className="text-xs text-ink-2">
          {t(cases.length === 1 ? 'admin.fin.cases.showingOne' : 'admin.fin.cases.showingMany', {
            count: cases.length.toLocaleString(locale),
          })}
        </span>
      </div>

      <FinanceTable columns={COLUMNS} status={status}>
        {cases.map((c) => (
          <tr key={c.caseId} className="align-top">
            <td className="px-3 py-3 font-mono text-xs font-medium text-ink">{c.caseId}</td>
            <td className="px-3 py-3 text-xs font-medium text-ink">{t(`admin.fin.kind.${c.kind}`)}</td>
            <td className="px-3 py-3 font-medium text-ink">{c.orderId}</td>
            <td className="px-3 py-3 font-mono text-xs text-ink-2">{c.transactionRef || '—'}</td>
            <td className="px-3 py-3 text-right tabular-nums text-ink">{formatVnd(c.expectedPayoutVnd)}</td>
            <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">{formatVnd(c.actualPayoutVnd)}</td>
            <td className="px-3 py-3 text-right font-semibold tabular-nums text-warning">
              {formatVnd(c.discrepancyVnd)}
            </td>
            <td className="px-3 py-3">
              <StatusBadge tone={CASE_STATUS_TONES[c.status]}>{t(`admin.fin.caseStatus.${c.status}`)}</StatusBadge>
            </td>
            <td className="px-3 py-3 text-xs text-ink-2">
              <span className="font-medium text-ink">{c.assignedTo || '—'}</span>
              {c.actionDueAt && <p className="mt-0.5">{new Date(c.actionDueAt).toLocaleString(locale)}</p>}
            </td>
            <td className="px-3 py-3 text-xs text-ink-2">
              <span className="font-medium text-ink">{c.causeCategory && causeLabel(c.causeCategory)}</span>
              {c.resolutionNotes && (
                <p className="mt-0.5 max-w-[200px] truncate" title={c.resolutionNotes}>
                  {c.resolutionNotes}
                </p>
              )}
            </td>
            <td className="px-3 py-3 text-right">
              {c.status === 'OPEN' || c.status === 'PENDING_APPROVAL' ? (
                <button type="button" onClick={() => onResolve(c)} className="btn-row">
                  {t(c.status === 'OPEN' ? 'admin.fin.cases.resolve' : 'admin.fin.cases.review')}
                </button>
              ) : (
                <span className="text-xs text-muted">—</span>
              )}
            </td>
          </tr>
        ))}
      </FinanceTable>
    </div>
  )
}
