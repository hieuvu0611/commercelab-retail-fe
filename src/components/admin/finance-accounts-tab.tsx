'use client'

import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { LedgerAccount } from '@/types/finance'
import { FinanceTable, type FinanceColumn } from './finance-table'
import { StatusBadge } from './status-badge'

const COLUMNS: FinanceColumn[] = [
  { label: 'admin.fin.col.code' },
  { label: 'admin.fin.col.accountName' },
  { label: 'admin.fin.col.category' },
  { label: 'admin.fin.col.balance', alignRight: true },
]

export function FinanceAccountsTab({ accounts, isLoading }: { accounts: LedgerAccount[]; isLoading: boolean }) {
  const { t } = useI18n()

  return (
    <FinanceTable columns={COLUMNS} status={isLoading ? t('admin.fin.accounts.loading') : undefined}>
      {accounts.map((acc) => (
        <tr key={acc.accountCode}>
          <td className="px-3 py-3 font-mono font-bold text-ink">{acc.accountCode}</td>
          <td className="px-3 py-3 font-medium text-ink">{acc.accountName}</td>
          <td className="px-3 py-3">
            <StatusBadge>{t(`admin.fin.accountType.${acc.accountType}`)}</StatusBadge>
          </td>
          <td className="px-3 py-3 text-right font-mono font-semibold text-ink">{formatVnd(acc.balanceVnd)}</td>
        </tr>
      ))}
    </FinanceTable>
  )
}
