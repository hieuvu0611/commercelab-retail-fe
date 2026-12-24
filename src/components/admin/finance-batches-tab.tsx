'use client'

import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { SettlementBatch } from '@/types/finance'
import { BATCH_STATUS_TONES } from './finance-display'
import { FinanceTable, type FinanceColumn } from './finance-table'
import { Pager } from './pager'
import { useDateTime } from './sales-display'
import { StatusBadge } from './status-badge'

const COLUMNS: FinanceColumn[] = [
  { label: 'admin.fin.col.batchId' },
  { label: 'admin.fin.col.filename' },
  { label: 'admin.fin.col.rows', alignRight: true },
  { label: 'admin.fin.col.gross', alignRight: true },
  { label: 'admin.fin.col.net', alignRight: true },
  { label: 'admin.fin.col.status' },
  { label: 'admin.fin.col.importedAt' },
  { label: 'admin.fin.col.actions', alignRight: true },
]

interface FinanceBatchesTabProps {
  batches: SettlementBatch[]
  isLoading: boolean
  isMatching: boolean
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  onShowLines: (batch: SettlementBatch) => void
  onMatch: (batchId: string) => void
}

export function FinanceBatchesTab({
  batches,
  isLoading,
  isMatching,
  page,
  pageCount,
  onPageChange,
  onShowLines,
  onMatch,
}: FinanceBatchesTabProps) {
  const { t, locale } = useI18n()
  const formatDateTime = useDateTime()
  const status = isLoading
    ? t('admin.fin.batches.loading')
    : batches.length === 0
      ? t('admin.fin.batches.empty')
      : undefined

  return (
    <div className="space-y-4">
      <FinanceTable columns={COLUMNS} status={status}>
        {batches.map((b) => (
          <tr key={b.batchId} className="align-top">
            <td className="px-3 py-3 font-mono text-xs font-medium text-ink">{b.batchId}</td>
            <td className="px-3 py-3 text-xs text-ink">{b.filename}</td>
            <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">
              {b.totalRows.toLocaleString(locale)}
            </td>
            <td className="px-3 py-3 text-right tabular-nums text-ink">{formatVnd(b.totalGrossVnd)}</td>
            <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">{formatVnd(b.totalNetVnd)}</td>
            <td className="px-3 py-3">
              <StatusBadge tone={BATCH_STATUS_TONES[b.status]}>{t(`admin.fin.batchStatus.${b.status}`)}</StatusBadge>
            </td>
            <td className="px-3 py-3 text-xs text-ink-2">{formatDateTime(b.importedAt)}</td>
            <td className="px-3 py-3 text-right">
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => onShowLines(b)} className="btn-row">
                  {t('admin.fin.batches.lines')}
                </button>
                {b.status === 'IMPORTED' && (
                  <button type="button" disabled={isMatching} onClick={() => onMatch(b.batchId)} className="btn-row">
                    {t(isMatching ? 'admin.fin.batches.matching' : 'admin.fin.batches.match')}
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </FinanceTable>
      <Pager page={page} pageCount={pageCount} onPageChange={onPageChange} />
    </div>
  )
}
