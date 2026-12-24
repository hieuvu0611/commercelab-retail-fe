'use client'

import { useI18n } from '@/i18n'
import type { SettlementSource } from '@/types/finance'
import { FinanceModal } from './finance-modal'

const SC11_SAMPLE_CSV = `transaction_ref,order_id,type,gross_amount_vnd,fee_amount_vnd,net_amount_vnd,transacted_at
TX-VNPAY-SC11,O-SC11,COLLECTION,660000,6600,650000,2026-11-16T15:30:00+07:00
TX-VNPAY-100K,O-100K,COLLECTION,100000,1000,99000,2026-11-16T16:00:00+07:00`

const FIELD_CLASS = 'rounded-control mt-1 w-full border border-rule-2 bg-paper px-3 py-2 text-sm text-ink'

interface FinanceImportDialogProps {
  source: SettlementSource
  s3Key: string
  content: string
  isPending: boolean
  onSourceChange: (source: SettlementSource) => void
  onS3KeyChange: (s3Key: string) => void
  onContentChange: (content: string) => void
  onConfirm: () => void
  onClose: () => void
}

export function FinanceImportDialog({
  source,
  s3Key,
  content,
  isPending,
  onSourceChange,
  onS3KeyChange,
  onContentChange,
  onConfirm,
  onClose,
}: FinanceImportDialogProps) {
  const { t } = useI18n()

  return (
    <FinanceModal title={t('admin.fin.import.title')} className="max-w-xl" onClose={onClose}>
      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="settlement-source" className="block text-xs font-medium text-ink-2">
            {t('admin.fin.import.source')}
          </label>
          <select
            id="settlement-source"
            value={source}
            onChange={(e) => onSourceChange(e.target.value as SettlementSource)}
            className={FIELD_CLASS}
          >
            <option value="GATEWAY">{t('admin.fin.source.GATEWAY')}</option>
            <option value="CARRIER">{t('admin.fin.source.CARRIER')}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-2">{t('admin.fin.import.key')}</label>
          <input
            type="text"
            value={s3Key}
            onChange={(e) => onS3KeyChange(e.target.value)}
            className={FIELD_CLASS}
            placeholder={t('admin.fin.import.keyPlaceholder')}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-medium text-ink-2">{t('admin.fin.import.content')}</label>
            <button
              type="button"
              onClick={() => onContentChange(SC11_SAMPLE_CSV)}
              className="text-xs font-medium text-accent hover:underline"
            >
              {t('admin.fin.import.sample')}
            </button>
          </div>
          <textarea
            rows={6}
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            placeholder={t('admin.fin.import.placeholder')}
            className={`${FIELD_CLASS} font-mono`}
          />
        </div>

        <p className="rounded-control bg-paper-2 p-3 text-xs text-ink-2">
          <strong>{t('admin.fin.import.ruleTitle')}</strong> {t('admin.fin.import.rule')}
        </p>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} className="btn btn-secondary">
          {t('admin.fin.cancel')}
        </button>
        <button type="button" disabled={isPending || !content.trim()} onClick={onConfirm} className="btn btn-primary">
          {t(isPending ? 'admin.fin.import.pending' : 'admin.fin.import.confirm')}
        </button>
      </div>
    </FinanceModal>
  )
}
