'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FormAlert } from '@/components/auth/form-alert'
import { CASES_KEY, createExceptionCase } from '@/cases/cases-api'
import { CASE_CATEGORIES, type CaseCategory, type CaseFollowUp } from '@/cases/types'
import { apiErrorMessage } from '@/services/api/error-message'
import { useI18n } from '@/i18n'
import { CaseFollowUpFields, filledFollowUp } from './case-follow-up-fields'

const CONTROL = 'rounded-control border border-rule bg-paper-2 p-2 text-sm font-normal text-ink'
const LABEL = 'flex flex-col gap-1 text-xs font-semibold text-ink-2'

interface CaseOpenDialogProps {
  onClose: () => void
  onOpened: (caseId: string) => void
}

export function CaseOpenDialog({ onClose, onOpened }: CaseOpenDialogProps) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [category, setCategory] = useState<CaseCategory>(CASE_CATEGORIES[0])
  const [referenceId, setReferenceId] = useState('')
  const [summary, setSummary] = useState('')
  const [followUp, setFollowUp] = useState<CaseFollowUp>({})
  const create = useMutation({
    mutationFn: () =>
      createExceptionCase({
        category,
        referenceId: referenceId.trim(),
        summary: summary.trim(),
        ...filledFollowUp(followUp),
      }),
    onSuccess: (opened) => {
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
      onOpened(opened.caseId)
    },
  })

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-case-title"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <form
        className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-card border border-rule bg-paper p-6 shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault()
          create.mutate()
        }}
      >
        <h3 id="open-case-title" className="text-lg font-bold text-ink">
          {t('admin.sales.cases.openTitle')}
        </h3>
        <label className={LABEL}>
          {t('admin.sales.cases.category')}
          <select
            autoFocus
            value={category}
            onChange={(event) => setCategory(event.target.value as CaseCategory)}
            className={CONTROL}
          >
            {CASE_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {t(`admin.sales.caseCategory.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL}>
          {t('admin.sales.cases.reference')}
          <input
            required
            maxLength={64}
            value={referenceId}
            onChange={(event) => setReferenceId(event.target.value)}
            className={CONTROL}
          />
        </label>
        <label className={LABEL}>
          {t('admin.sales.cases.summary')}
          <textarea
            required
            rows={3}
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            className={CONTROL}
          />
        </label>
        <CaseFollowUpFields
          fields={['unknowns', 'closureConditions', 'nextAction', 'nextActionDueAt']}
          draft={followUp}
          onChange={setFollowUp}
        />
        <p className="text-xs text-muted">{t('admin.sales.cases.closureDefault')}</p>
        {create.isError && <FormAlert message={apiErrorMessage(create.error, t, 'apiError.UNKNOWN_ERROR')} />}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary text-sm px-4">
            {t('cases.dialog.cancel')}
          </button>
          <button
            type="submit"
            disabled={create.isPending || !referenceId.trim() || !summary.trim() || !followUp.unknowns?.trim()}
            className="btn btn-primary text-sm px-4"
          >
            {t(create.isPending ? 'cases.dialog.saving' : 'admin.sales.cases.openConfirm')}
          </button>
        </div>
      </form>
    </div>
  )
}
