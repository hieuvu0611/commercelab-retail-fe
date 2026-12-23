'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { formatVnd } from '@/catalog/money'
import type {
  DiscrepancyCauseCategory,
  ProposeResolutionRequest,
  ReconciliationCase,
} from '@/types/finance'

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

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

const CAUSES: { value: DiscrepancyCauseCategory; label: string }[] = [
  { value: 'FEE_ADJUSTMENT', label: 'FEE_ADJUSTMENT (Gateway Fee Surcharge)' },
  { value: 'BANK_CHARGE', label: 'BANK_CHARGE (Intermediary Bank Fee)' },
  { value: 'GATEWAY_DISPUTE', label: 'GATEWAY_DISPUTE (Chargeback / Hold)' },
  { value: 'OTHER', label: 'OTHER' },
]

const ACCOUNTS = [
  { value: '6410', label: '6410 - Payment Gateway Processing Fees' },
  { value: '6420', label: '6420 - Carrier COD Processing Fees' },
  { value: '1110', label: '1110 - Cash in Bank' },
]

const FIELD_CLASS =
  'mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-ink'
const SECONDARY_BUTTON =
  'rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-paper-2 disabled:opacity-50'
const PRIMARY_BUTTON =
  'rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50'

export function FinanceCaseDialog({
  discrepancyCase,
  isPending,
  onAction,
  onClose,
}: FinanceCaseDialogProps) {
  const titleId = useId()
  const panelRef = useDialogFocus(onClose)
  const isReview = discrepancyCase.status === 'PENDING_APPROVAL'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-paper p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="font-heading text-lg font-semibold text-ink">
              {isReview ? 'Review proposed resolution' : 'Investigate discrepancy'}
            </h2>
            <p className="break-all text-xs text-ink-2">
              Case {discrepancyCase.caseId} · Order {discrepancyCase.orderId}
            </p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="text-ink-2 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <dl className="mt-4 space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
          <Row label="Kind">{discrepancyCase.kind}</Row>
          <Row label="Expected">{formatVnd(discrepancyCase.expectedPayoutVnd)}</Row>
          <Row label="Actual">{formatVnd(discrepancyCase.actualPayoutVnd)}</Row>
          <Row label="Difference">{formatVnd(discrepancyCase.discrepancyVnd)}</Row>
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
      </div>
    </div>
  )
}

function useDialogFocus(onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const focusable = () => [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    focusable()[0]?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus()
    }
  }, [])

  return panelRef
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
          Last proposal rejected: {discrepancyCase.rejectionNotes}
        </p>
      )}

      <div>
        <label htmlFor={`${id}-cause`} className="block text-xs font-medium text-ink-2">
          Root Cause Category
        </label>
        <select
          id={`${id}-cause`}
          value={causeCategory}
          onChange={(event) => setCauseCategory(event.target.value as DiscrepancyCauseCategory | '')}
          className={FIELD_CLASS}
        >
          <option value="">Select a cause</option>
          {CAUSES.map((cause) => (
            <option key={cause.value} value={cause.value}>
              {cause.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${id}-account`} className="block text-xs font-medium text-ink-2">
          Compensating Account
        </label>
        <select
          id={`${id}-account`}
          value={account}
          onChange={(event) => setAccount(event.target.value)}
          className={`${FIELD_CLASS} font-mono`}
        >
          {ACCOUNTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${id}-notes`} className="block text-xs font-medium text-ink-2">
          Resolution Notes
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
          Evidence Reference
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
            Write off
          </label>
          <p className="text-xs text-ink-2">
            A later statement that contains this record closes the case by itself. Write it off only if the
            money will not arrive.
          </p>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className={SECONDARY_BUTTON}>
          Cancel
        </button>
        <button type="submit" disabled={isPending || !isComplete} className={PRIMARY_BUTTON}>
          {isPending ? 'Submitting...' : 'Submit for approval'}
        </button>
      </div>
    </form>
  )
}

function ReviewForm({ discrepancyCase, isPending, onAction }: FinanceCaseDialogProps) {
  const id = useId()
  const [notes, setNotes] = useState('')

  return (
    <div className="mt-4 space-y-4">
      <dl className="space-y-1 text-xs">
        <Row label="Proposed by">{discrepancyCase.proposedBy}</Row>
        <Row label="Root cause">{discrepancyCase.causeCategory}</Row>
        <Row label="Compensating account">{discrepancyCase.compensatingAccount}</Row>
        <Row label="Resolution notes">{discrepancyCase.resolutionNotes}</Row>
        <Row label="Evidence reference">{discrepancyCase.evidenceReference}</Row>
        <Row label="Write off">{discrepancyCase.writeOff ? 'Yes' : 'No'}</Row>
      </dl>

      <div>
        <label htmlFor={`${id}-rejection`} className="block text-xs font-medium text-ink-2">
          Rejection notes (required to reject)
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
          className={SECONDARY_BUTTON}
        >
          Reject
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onAction({ type: 'approve' })}
          className={PRIMARY_BUTTON}
        >
          Approve
        </button>
      </div>
    </div>
  )
}
