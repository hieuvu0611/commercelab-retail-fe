'use client'

import type { ReactNode } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { FinanceModal } from './finance-modal'

export function ReplenishmentDialog({
  title,
  submitLabel,
  isBusy,
  error,
  onSubmit,
  onClose,
  children,
}: {
  title: string
  submitLabel: string
  isBusy: boolean
  error: Error | null
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useI18n()
  return (
    <FinanceModal title={title} onClose={onClose}>
      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        {children}
        {error && <FormAlert message={error.message} />}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            {t('admin.panel.cancel')}
          </button>
          <button type="submit" disabled={isBusy} className="btn btn-primary">
            {isBusy ? t('admin.repl.saving') : submitLabel}
          </button>
        </div>
      </form>
    </FinanceModal>
  )
}
