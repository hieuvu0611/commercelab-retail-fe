'use client'

import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { JournalEntry } from '@/types/finance'
import { FinanceTable, type FinanceColumn } from './finance-table'
import { Pager } from './pager'
import { isMessageKey, useDateTime } from './sales-display'
import { StatusBadge } from './status-badge'

const FILTER_ACCOUNTS = ['1310', '1110', '1120', '6420', '5110'] as const

const COLUMNS: FinanceColumn[] = [
  { label: 'admin.fin.col.entryId' },
  { label: 'admin.fin.col.eventType' },
  { label: 'admin.fin.col.reference' },
  { label: 'admin.fin.col.description' },
  { label: 'admin.fin.col.postings' },
  { label: 'admin.fin.col.postedAt' },
]

interface FinanceJournalTabProps {
  entries: JournalEntry[]
  isLoading: boolean
  account: string
  onAccountChange: (account: string) => void
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

export function FinanceJournalTab({
  entries,
  isLoading,
  account,
  onAccountChange,
  page,
  pageCount,
  onPageChange,
}: FinanceJournalTabProps) {
  const { t } = useI18n()
  const formatDateTime = useDateTime()
  const matching = entries.filter((entry) => account === 'ALL' || entry.postings.some((p) => p.accountCode === account))
  const status = isLoading
    ? t('admin.fin.ledger.loading')
    : matching.length === 0
      ? t('admin.fin.ledger.empty', { account: account === 'ALL' ? t('admin.fin.ledger.allAccounts') : account })
      : undefined
  const eventLabel = (eventType: string) => {
    const key = `admin.fin.event.${eventType}`
    return isMessageKey(key) ? t(key) : eventType
  }

  return (
    <div className="space-y-4">
      <p className="max-w-[70ch] text-xs text-ink-2">
        <span className="font-semibold text-ink">{t('admin.fin.ledger.ruleTitle')}</span> {t('admin.fin.ledger.rule')}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="ledger-filter" className="font-label text-sm text-ink">
          {t('admin.fin.ledger.filter')}
        </label>
        <select
          id="ledger-filter"
          value={account}
          onChange={(e) => onAccountChange(e.target.value)}
          className="rounded-control h-11 border border-rule-2 bg-paper px-3 text-sm text-ink"
        >
          <option value="ALL">{t('admin.fin.ledger.allAccounts')}</option>
          {FILTER_ACCOUNTS.map((code) => (
            <option key={code} value={code}>
              {t(`admin.fin.account.${code}`)}
            </option>
          ))}
        </select>
      </div>

      <FinanceTable columns={COLUMNS} status={status}>
        {matching.map((entry) => (
          <tr key={entry.entryId} className="align-top">
            <td className="px-3 py-3 font-mono text-xs font-medium text-ink">{entry.entryId}</td>
            <td className="px-3 py-3">
              <StatusBadge>{eventLabel(entry.eventType)}</StatusBadge>
            </td>
            <td className="px-3 py-3 font-mono text-xs text-ink-2">{entry.referenceId}</td>
            <td className="max-w-[280px] px-3 py-3 text-xs text-ink">{entry.description}</td>
            <td className="px-3 py-3">
              <div className="space-y-1">
                {entry.postings.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 font-mono text-xs">
                    <span className="whitespace-nowrap font-semibold text-ink">
                      {p.accountCode}{' '}
                      <span className={p.direction === 'DEBIT' ? 'text-accent' : 'text-success'}>
                        [{t(`admin.fin.direction.${p.direction}`)}]
                      </span>
                    </span>
                    <span className="font-medium text-ink">{formatVnd(p.amountVnd)}</span>
                  </div>
                ))}
              </div>
            </td>
            <td className="px-3 py-3 text-xs text-ink-2">{formatDateTime(entry.postedAt)}</td>
          </tr>
        ))}
      </FinanceTable>
      <Pager page={page} pageCount={pageCount} onPageChange={onPageChange} />
    </div>
  )
}
