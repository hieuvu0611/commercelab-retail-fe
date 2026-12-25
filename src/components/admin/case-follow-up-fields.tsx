'use client'

import type { CaseFollowUp } from '@/cases/types'
import { useI18n } from '@/i18n'
import type { MessageKey } from '@/i18n/dictionaries/en'

const FIELD_KEYS = {
  unknowns: 'admin.sales.cases.unknowns',
  closureConditions: 'admin.sales.cases.closureConditions',
  nextAction: 'admin.sales.cases.nextAction',
  nextActionDueAt: 'admin.sales.cases.nextActionDueAt',
} as const satisfies Record<keyof CaseFollowUp, MessageKey>

export function filledFollowUp(draft: CaseFollowUp): CaseFollowUp {
  const entries = Object.entries(draft)
    .map(([key, value]) => [key, value.trim()])
    .filter(([, value]) => value)
    .map(([key, value]) => [key, key === 'nextActionDueAt' ? new Date(value).toISOString() : value])
  return Object.fromEntries(entries)
}

interface CaseFollowUpFieldsProps {
  fields: readonly (keyof CaseFollowUp)[]
  draft: CaseFollowUp
  onChange: (draft: CaseFollowUp) => void
}

export function CaseFollowUpFields({ fields, draft, onChange }: CaseFollowUpFieldsProps) {
  const { t } = useI18n()
  return fields.map((field) => (
    <label key={field} className="flex min-w-[14rem] flex-1 flex-col gap-1 text-xs font-semibold text-ink-2">
      {t(FIELD_KEYS[field])}
      <input
        type={field === 'nextActionDueAt' ? 'datetime-local' : 'text'}
        value={draft[field] ?? ''}
        onChange={(event) => onChange({ ...draft, [field]: event.target.value })}
        className="rounded-control border border-rule bg-paper-2 p-2 text-sm font-normal text-ink"
      />
    </label>
  ))
}
