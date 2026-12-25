'use client'

import { useSession } from 'next-auth/react'
import { useId, useState, type ReactNode } from 'react'
import { formatVnd } from '@/catalog/money'
import { holdsAny } from '@/configs/admin-access'
import { RECONCILIATION_APPROVER_ROLES } from '@/configs/admin-actions'
import { useI18n } from '@/i18n'
import type {
  DiscrepancyCauseCategory,
  ProposeResolutionRequest,
  ReconciliationCase,
} from '@/types/finance'
import { useCauseLabel } from './finance-display'
import { FinanceModal } from './finance-modal'

export type CaseAction =
  | { type: 'propose'; payload: ProposeResolutionRequest }
  | { type: 'approve' }
  | { type: 'reject'; notes: string }

interface FinanceCaseDialogProps {
  discrepancyCase: ReconciliationCase
  isPending: boolean
  onAction: (action: CaseAction) => void
  onClose: () => void
}

const CAUSES = ['FEE_ADJUSTMENT', 'BANK_CHARGE', 'GATEWAY_DISPUTE', 'OTHER'] as const
const ACCOUNTS = ['6410', '6420', '1110'] as const

const FIELD_CLASS = 'rounded-control mt-1 w-full border border-rule-2 bg-paper px-3 py-2 text-sm text-ink'

export function FinanceCaseDialog({
  discrepancyCase,
  isPending,
  onAction,
  onClose,
}: FinanceCaseDialogProps) {
  const { t } = useI18n()
  const isReview = discrepancyCase.status === 'PENDING_APPROVAL'

  return (
    <FinanceModal
      title={t(isReview ? 'admin.fin.case.reviewTitle' : 'admin.fin.case.investigateTitle')}
      subtitle={t('admin.fin.case.subtitle', { caseId: discrepancyCase.caseId, orderId: discrepancyCase.orderId })}
      onClose={onClose}
    >
      <dl className="rounded-card mt-4 space-y-1 border border-warning bg-warning-soft p-3 text-xs">
        <Row label={t('admin.fin.case.kind')}>{t(`admin.fin.kind.${discrepancyCase.kind}`)}</Row>
        <Row label={t('admin.fin.case.expected')}>{formatVnd(discrepancyCase.expectedPayoutVnd)}</Row>
        <Row label={t('admin.fin.case.actual')}>{formatVnd(discrepancyCase.actualPayoutVnd)}</Row>
        <Row label={t('admin.fin.case.difference')}>{formatVnd(discrepancyCase.discrepancyVnd)}</Row>
      </dl>

      {isReview ? (
        <ReviewForm
          discrepancyCase={discrepancyCase}
          isPending={isPending}
          onAction={onAction}
          onClose={onClose}
        />
      ) : (
        <ProposalForm
          discrepancyCase={discrepancyCase}
          isPending={isPending}
          onAction={onAction}
          onClose={onClose}
        />
      )}
    </FinanceModal>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-2">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-ink">{children}</dd>
    </div>
  )
}

function ProposalForm({ discrepancyCase, isPending, onAction, onClose }: FinanceCaseDialogProps) {
  const { t } = useI18n()
  const id = useId()
  const [causeCategory, setCauseCategory] = useState<DiscrepancyCauseCategory | ''>('')
  const [account, setAccount] = useState('6410')
  const [notes, setNotes] = useState('')
  const [evidence, setEvidence] = useState('')
  const [writeOff, setWriteOff] = useState(false)
  const isMissing = discrepancyCase.kind === 'MISSING'
  const isComplete =
    causeCategory !== '' && notes.trim() !== '' && evidence.trim() !== '' && (!isMissing || writeOff)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (causeCategory === '' || !isComplete) return
        onAction({
          type: 'propose',
          payload: {
            causeCategory,
            resolutionNotes: notes.trim(),
            evidenceReference: evidence.trim(),
            compensatingAccountCode: account,
            writeOff: isMissing,
          },
        })
      }}
      className="mt-4 space-y-4"
    >
      {discrepancyCase.rejectionNotes && (
        <p className="rounded-lg bg-paper-2 p-3 text-xs text-ink">
          {t('admin.fin.case.lastRejected', { notes: discrepancyCase.rejectionNotes })}
        </p>
      )}

      <div>
        <label htmlFor={`${id}-cause`} className="block text-xs font-medium text-ink-2">
          {t('admin.fin.case.causeCategory')}
        </label>
        <select
          id={`${id}-cause`}
          value={causeCategory}
          onChange={(event) => setCauseCategory(event.target.value as DiscrepancyCauseCategory | '')}
          className={FIELD_CLASS}
        >
          <option value="">{t('admin.fin.case.selectCause')}</option>
          {CAUSES.map((cause) => (
            <option key={cause} value={cause}>
              {t(`admin.fin.causeOption.${cause}`)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${id}-account`} className="block text-xs font-medium text-ink-2">
          {t('admin.fin.case.account')}
        </label>
        <select
          id={`${id}-account`}
          value={account}
          onChange={(event) => setAccount(event.target.value)}
          className={`${FIELD_CLASS} font-mono`}
        >
          {ACCOUNTS.map((code) => (
            <option key={code} value={code}>
              {t(`admin.fin.account.${code}`)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${id}-notes`} className="block text-xs font-medium text-ink-2">
          {t('admin.fin.case.notes')}
        </label>
        <textarea
          id={`${id}-notes`}
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label htmlFor={`${id}-evidence`} className="block text-xs font-medium text-ink-2">
          {t('admin.fin.case.evidence')}
        </label>
        <input
          id={`${id}-evidence`}
          type="text"
          value={evidence}
          onChange={(event) => setEvidence(event.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      {isMissing && (
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input type="checkbox" checked={writeOff} onChange={(event) => setWriteOff(event.target.checked)} />
            {t('admin.fin.case.writeOff')}
          </label>
          <p className="text-xs text-ink-2">
            {t('admin.fin.case.writeOffHint')}
          </p>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className="btn btn-secondary">
          {t('admin.fin.cancel')}
        </button>
        <button type="submit" disabled={isPending || !isComplete} className="btn btn-primary">
          {t(isPending ? 'admin.fin.case.submitting' : 'admin.fin.case.submit')}
        </button>
      </div>
    </form>
  )
}

function ReviewForm({ discrepancyCase, isPending, onAction }: FinanceCaseDialogProps) {
  const { t } = useI18n()
  const causeLabel = useCauseLabel()
  const id = useId()
  const [notes, setNotes] = useState('')
  const { data: session } = useSession()
  const canDecide =
    holdsAny(session?.user?.roles ?? [], RECONCILIATION_APPROVER_ROLES) &&
    session?.user?.id !== discrepancyCase.proposedBy

  return (
    <div className="mt-4 space-y-4">
      <dl className="space-y-1 text-xs">
        <Row label={t('admin.fin.case.proposedBy')}>{discrepancyCase.proposedBy}</Row>
        <Row label={t('admin.fin.case.rootCause')}>
          {discrepancyCase.causeCategory && causeLabel(discrepancyCase.causeCategory)}
        </Row>
        <Row label={t('admin.fin.case.compensatingAccount')}>{discrepancyCase.compensatingAccount}</Row>
        <Row label={t('admin.fin.case.resolutionNotes')}>{discrepancyCase.resolutionNotes}</Row>
        <Row label={t('admin.fin.case.evidenceReference')}>{discrepancyCase.evidenceReference}</Row>
        <Row label={t('admin.fin.case.writeOff')}>
          {t(discrepancyCase.writeOff ? 'admin.fin.case.yes' : 'admin.fin.case.no')}
        </Row>
      </dl>

      {canDecide && (
        <>
          <div>
            <label htmlFor={`${id}-rejection`} className="block text-xs font-medium text-ink-2">
              {t('admin.fin.case.rejectionNotes')}
            </label>
            <textarea
              id={`${id}-rejection`}
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={isPending || !notes.trim()}
              onClick={() => onAction({ type: 'reject', notes: notes.trim() })}
              className="btn btn-secondary"
            >
              {t('admin.fin.case.reject')}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => onAction({ type: 'approve' })}
              className="btn btn-primary"
            >
              {t('admin.fin.case.approve')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
