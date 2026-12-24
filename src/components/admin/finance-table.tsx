'use client'

import type { ReactNode } from 'react'
import { useI18n, type MessageKey } from '@/i18n'

export interface FinanceColumn {
  label: MessageKey
  alignRight?: boolean
}

interface FinanceTableProps {
  columns: FinanceColumn[]
  status?: string
  children: ReactNode
}

export function FinanceTable({ columns, status, children }: FinanceTableProps) {
  const { t } = useI18n()
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-rule-2 text-ink">
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className={`font-label px-3 py-3 ${column.alignRight ? 'text-right' : ''}`}
              >
                {t(column.label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {status ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-8 text-center text-ink-2">
                {status}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  )
}
