'use client'

import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { SettlementBatch, SettlementLine } from '@/types/finance'
import { MATCH_STATUS_TONES } from './finance-display'
import { FinanceModal } from './finance-modal'
import { FinanceTable, type FinanceColumn } from './finance-table'
import { StatusBadge } from './status-badge'

const COLUMNS: FinanceColumn[] = [
  { label: 'admin.fin.col.lineNumber' },
  { label: 'admin.fin.col.orderId' },
  { label: 'admin.fin.col.txRef' },
  { label: 'admin.fin.col.lineGross', alignRight: true },
  { label: 'admin.fin.col.fee', alignRight: true },
  { label: 'admin.fin.col.lineNet', alignRight: true },
  { label: 'admin.fin.col.matchStatus' },
]

interface FinanceLinesDialogProps {
  batch: SettlementBatch
  lines: SettlementLine[]
  isLoading: boolean
  onClose: () => void
}

export function FinanceLinesDialog({ batch, lines, isLoading, onClose }: FinanceLinesDialogProps) {
  const { t, locale } = useI18n()
  const status = isLoading
    ? t('admin.fin.lines.loading')
    : lines.length === 0
      ? t('admin.fin.lines.empty')
      : undefined

  return (
    <FinanceModal
      title={t('admin.fin.lines.title', { batchId: batch.batchId })}
      subtitle={t('admin.fin.lines.subtitle', { filename: batch.filename, count: lines.length.toLocaleString(locale) })}
      className="max-w-4xl"
      onClose={onClose}
    >
      <div className="mt-4">
        <FinanceTable columns={COLUMNS} status={status}>
          {lines.map((line) => (
            <tr key={line.lineNumber} className="text-xs">
              <td className="px-3 py-2 font-mono">{line.lineNumber}</td>
              <td className="px-3 py-2 font-medium">{line.orderId}</td>
              <td className="px-3 py-2 font-mono text-ink-2">{line.transactionRef}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatVnd(line.grossAmountVnd)}</td>
              <td className="px-3 py-2 text-right tabular-nums text-ink-2">{formatVnd(line.feeAmountVnd)}</td>
              <td className="px-3 py-2 text-right font-medium tabular-nums">{formatVnd(line.netAmountVnd)}</td>
              <td className="px-3 py-2">
                <StatusBadge tone={MATCH_STATUS_TONES[line.matchStatus]}>
                  {t(`admin.fin.matchStatus.${line.matchStatus}`)}
                </StatusBadge>
              </td>
            </tr>
          ))}
        </FinanceTable>
      </div>
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={onClose} className="btn btn-secondary">
          {t('admin.fin.close')}
        </button>
      </div>
    </FinanceModal>
  )
}
