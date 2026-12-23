'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { CheckCircle2, XCircle, ShieldAlert } from 'lucide-react'
import { FormAlert } from '@/components/auth/form-alert'
import { decideApproval, listApprovals, payExceptionalRefund, STAFF_APPROVALS_KEY } from '@/returns/backoffice-returns-api'
import { formatVnd } from '@/catalog/money'
import { useI18n } from '@/i18n'
import type { MessageKey } from '@/i18n/dictionaries/en'
import { cn } from '@/utils/tw-merge'
import type { ApprovalRecord } from '@/types/returns'
import { REFUND_PAY_ROLES } from './exceptional-refund-panel'
import { StaffOnly } from './staff-only'

export const APPROVAL_ROLES = [
  'CSKH',
  'CSKH_LEAD',
  'SUPPORT_AGENT',
  'SUPPORT_STAFF',
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'FINANCE',
  'FINANCE_MGR',
  'PROCUREMENT',
  'PROCUREMENT_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

const REQUEST_TYPE_KEYS: Partial<Record<string, MessageKey>> = {
  RETURN_REFUND: 'approvals.type.RETURN_REFUND',
  EXCEPTION_REFUND: 'approvals.type.EXCEPTION_REFUND',
}

const TAB_KEYS = {
  PENDING: 'approvals.tab.PENDING',
  APPROVED: 'approvals.tab.APPROVED',
  EXECUTED: 'approvals.tab.EXECUTED',
  REJECTED: 'approvals.tab.REJECTED',
  ALL: 'approvals.tab.ALL',
} as const satisfies Record<string, MessageKey>

const STATUS_KEYS: Record<ApprovalRecord['status'], MessageKey> = {
  PENDING: 'approvals.status.PENDING',
  APPROVED: 'approvals.status.APPROVED',
  EXECUTED: 'approvals.status.EXECUTED',
  REJECTED: 'approvals.status.REJECTED',
}

function referenceHref(approval: ApprovalRecord): string | undefined {
  if (approval.requestType === 'RETURN_REFUND') return `/admin/returns/${encodeURIComponent(approval.referenceId || approval.rmaId)}`
  if (approval.orderId) return `/admin/orders/${encodeURIComponent(approval.orderId)}`
  return undefined
}

export function ApprovalsAdmin() {
  return (
    <StaffOnly role={APPROVAL_ROLES} what="review and manage approval requests">
      <ApprovalsAdminView />
    </StaffOnly>
  )
}

function ApprovalsAdminView() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const currentUserId = session?.user?.id ?? ''
  const canPay = REFUND_PAY_ROLES.some((role) => session?.user?.roles?.includes(role))

  const [tab, setTab] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXECUTED'>('PENDING')
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRecord | null>(null)
  const [decisionAction, setDecisionAction] = useState<'APPROVE' | 'REJECT'>('APPROVE')
  const [decisionNote, setDecisionNote] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)

  const { data: approvals = [], isLoading, isError, error } = useQuery({
    queryKey: [...STAFF_APPROVALS_KEY, tab],
    queryFn: () => listApprovals(tab === 'ALL' ? undefined : { status: tab }),
  })

  const decideMutation = useMutation({
    mutationFn: () => decideApproval(selectedApproval!.id, decisionAction, decisionNote),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_APPROVALS_KEY })
      const key = decisionAction === 'APPROVE' ? 'approvals.approved' : 'approvals.rejected'
      setFeedback(t(key, { id: selectedApproval?.id ?? '' }))
      setSelectedApproval(null)
      setDecisionNote('')
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : t('approvals.failedUnknown')
      setFeedback(t('approvals.failed', { message }))
    },
  })

  const payMutation = useMutation({
    mutationFn: (refundId: string) => payExceptionalRefund(refundId),
    onSuccess: () => setFeedback(t('approvals.paid')),
    onError: (err: Error) => setFeedback(err.message),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: STAFF_APPROVALS_KEY }),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-ink">{t('approvals.title')}</h1>
        <p className="text-sm text-ink-2">
          {t('approvals.intro')}
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-card border border-rule bg-paper-2 p-4 text-sm font-medium text-ink flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-ink-2 hover:text-ink hover:underline"
          >
            {t('approvals.close')}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-rule gap-6">
        {(['PENDING', 'APPROVED', 'EXECUTED', 'REJECTED', 'ALL'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              'pb-3 text-sm font-medium transition-colors border-b-2',
              tab === value
                ? 'border-ink text-ink font-semibold'
                : 'border-transparent text-ink-2 hover:text-ink'
            )}
          >
            {t(TAB_KEYS[value])}
          </button>
        ))}
      </div>

      {isError ? (
        <FormAlert
          message={
            error instanceof Error ? error.message : t('approvals.loadError')
          }
        />
      ) : isLoading ? (
        <div className="py-12 text-center text-sm text-ink-2">{t('approvals.loading')}</div>
      ) : approvals.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-2">{t('approvals.empty')}</div>
      ) : (
        <div className="space-y-4">
          {approvals.map((app) => {
            const isSelfProposed = Boolean(currentUserId) && app.makerUserId === currentUserId
            const typeKey = REQUEST_TYPE_KEYS[app.requestType]
            return (
              <div
                key={app.id}
                className="rounded-card border border-rule bg-paper p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink">{app.id}</span>
                    <span
                      className={cn(
                        'rounded-xs px-2 py-0.5 text-xs font-bold uppercase',
                        app.status === 'PENDING' && 'bg-warn-soft text-warn',
                        (app.status === 'APPROVED' || app.status === 'EXECUTED') && 'bg-ok-soft text-ok',
                        app.status === 'REJECTED' && 'bg-paper-2 text-ink-2'
                      )}
                    >
                      {t(STATUS_KEYS[app.status])}
                    </span>
                    <span className="rounded-xs bg-paper-2 px-2 py-0.5 text-xs font-medium text-ink-2">
                      {typeKey ? t(typeKey) : app.requestType}
                    </span>
                  </div>

                  <span className="text-xs text-muted">
                    {t('approvals.createdAt', { time: new Date(app.createdAt).toLocaleString(locale) })}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-paper-2 p-3 rounded-control">
                  <div>
                    <span className="text-xs text-ink-2 block">{t('approvals.reference')}</span>
                    {referenceHref(app) ? (
                      <Link href={referenceHref(app)!} className="font-mono font-medium text-ink underline">
                        {app.referenceId || app.rmaId}
                      </Link>
                    ) : (
                      <span className="font-mono font-medium text-ink">{app.referenceId || app.rmaId}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-xs text-ink-2 block">{t('approvals.amount')}</span>
                    <span className="font-semibold text-ink">
                      {app.amountVnd > 0 ? formatVnd(app.amountVnd) : t('approvals.units', { count: app.quantityDiff || 0 })}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-ink-2 block">{t('approvals.maker')}</span>
                    <span className="font-medium text-ink">{app.makerUserId}</span>
                  </div>
                </div>

                <div>
                  <span className="text-xs text-ink-2 block">{t('approvals.reason')}</span>
                  <p className="text-sm text-ink mt-0.5">{app.reason}</p>
                </div>

                {/* Policy P10 Notice */}
                {isSelfProposed && app.status === 'PENDING' && (
                  <div
                    data-testid="self-approval-warning"
                    className="flex items-center gap-2 rounded-control border border-warn bg-warn-soft p-3 text-xs text-warn"
                  >
                    <ShieldAlert className="size-4 shrink-0" />
                    <span>
                      <strong>{t('approvals.self.title')}</strong> {t('approvals.self.body')}
                    </span>
                  </div>
                )}

                {canPay && app.requestType === 'EXCEPTION_REFUND' && app.status === 'APPROVED' && (
                  <div className="flex justify-end pt-2 border-t border-rule">
                    <button
                      type="button"
                      disabled={payMutation.isPending}
                      onClick={() => payMutation.mutate(app.referenceId || app.rmaId)}
                      className="btn btn-primary text-xs px-4 py-1.5"
                    >
                      {t('approvals.pay')}
                    </button>
                  </div>
                )}

                {/* Actions */}
                {app.status === 'PENDING' && (
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-rule">
                    <button
                      type="button"
                      disabled={isSelfProposed}
                      onClick={() => {
                        setSelectedApproval(app)
                        setDecisionAction('REJECT')
                      }}
                      className="btn btn-secondary text-xs px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <XCircle className="size-3.5" />
                      <span>{t('approvals.reject')}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSelfProposed}
                      onClick={() => {
                        setSelectedApproval(app)
                        setDecisionAction('APPROVE')
                      }}
                      className="btn btn-primary text-xs px-4 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>{t('approvals.approve')}</span>
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Decision Modal */}
      {selectedApproval && (
        <div
          role="dialog"
          aria-labelledby="decision-dialog-title"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setSelectedApproval(null)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-6 shadow-2xl space-y-4">
            <h3 id="decision-dialog-title" className="text-lg font-bold text-ink">
              {t(decisionAction === 'APPROVE' ? 'approvals.dialog.approveTitle' : 'approvals.dialog.rejectTitle')}
            </h3>
            <p className="text-sm text-ink-2">
              {t(decisionAction === 'APPROVE' ? 'approvals.dialog.approveBody' : 'approvals.dialog.rejectBody', {
                id: selectedApproval.id,
                amount: formatVnd(selectedApproval.amountVnd),
              })}
            </p>

            <div>
              <label htmlFor="decision-note" className="block text-xs font-semibold text-ink-2">
                {t('approvals.dialog.note')}
              </label>
              <textarea
                id="decision-note"
                autoFocus
                rows={3}
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder={t('approvals.dialog.notePlaceholder')}
                className="mt-1 w-full rounded-control border border-rule bg-paper-2 p-2.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ink"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedApproval(null)}
                className="btn btn-secondary text-sm px-4"
              >
                {t('approvals.dialog.cancel')}
              </button>
              <button
                type="button"
                onClick={() => decideMutation.mutate()}
                disabled={decideMutation.isPending}
                className={cn(
                  'btn text-sm px-4',
                  decisionAction === 'APPROVE' ? 'btn-primary' : 'bg-warn text-white hover:bg-warn/90'
                )}
              >
                {t(decideMutation.isPending ? 'approvals.dialog.saving' : 'approvals.dialog.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
