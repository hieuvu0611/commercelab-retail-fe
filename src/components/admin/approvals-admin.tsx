'use client'

import { APPROVAL_ROLES, holdsAny, RETURN_STAFF_ROLES } from '@/configs/admin-access'
import { canDecideApproval } from '@/configs/admin-actions'
import { ORDER_VIEW_ROLES } from '@/orders/staff-roles'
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
import { PageHeader } from './page-header'
import { useDateTime } from './sales-display'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'
import { apiErrorMessage } from '@/services/api/error-message'

const REQUEST_TYPE_KEYS: Partial<Record<string, MessageKey>> = {
  RETURN_REFUND: 'approvals.type.RETURN_REFUND',
  EXCEPTION_REFUND: 'approvals.type.EXCEPTION_REFUND',
  REFUND: 'approvals.type.REFUND',
  STOCK_ADJUSTMENT: 'approvals.type.STOCK_ADJUSTMENT',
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

const STATUS_TONES: Record<ApprovalRecord['status'], StatusTone> = {
  PENDING: 'warning',
  APPROVED: 'success',
  EXECUTED: 'success',
  REJECTED: 'neutral',
}

function referenceHref(approval: ApprovalRecord, roles: readonly string[]): string | undefined {
  if (approval.requestType === 'RETURN_REFUND') {
    return holdsAny(roles, RETURN_STAFF_ROLES)
      ? `/admin/returns/${encodeURIComponent(approval.referenceId || approval.rmaId)}`
      : undefined
  }
  if (approval.orderId && holdsAny(roles, ORDER_VIEW_ROLES)) {
    return `/admin/orders/${encodeURIComponent(approval.orderId)}`
  }
  return undefined
}

export function ApprovalsAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={APPROVAL_ROLES} what={t('admin.sales.approvals.what')}>
      <ApprovalsAdminView />
    </StaffOnly>
  )
}

function ApprovalsAdminView() {
  const { t } = useI18n()
  const dateTime = useDateTime()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const currentUserId = session?.user?.id ?? ''
  const roles = session?.user?.roles ?? []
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
      const message = apiErrorMessage(err, t, 'approvals.failedUnknown')
      setFeedback(t('approvals.failed', { message }))
    },
  })

  const payMutation = useMutation({
    mutationFn: (refundId: string) => payExceptionalRefund(refundId),
    onSuccess: () => setFeedback(t('approvals.paid')),
    onError: (err: Error) => setFeedback(apiErrorMessage(err, t, 'approvals.failedUnknown')),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: STAFF_APPROVALS_KEY }),
  })

  return (
    <div className="space-y-6">
      <PageHeader title={t('approvals.title')} intro={t('approvals.intro')} />

      {feedback && (
        <div
          role="status"
          className="rounded-card border border-rule bg-paper-2 p-4 text-sm font-medium text-ink flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="btn-row"
          >
            {t('approvals.close')}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-rule">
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
            apiErrorMessage(error, t, 'approvals.loadError')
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
            const href = referenceHref(app, roles)
            return (
              <div
                key={app.id}
                className="rounded-card border border-rule bg-paper p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink">{app.id}</span>
                    <StatusBadge tone={STATUS_TONES[app.status]}>{t(STATUS_KEYS[app.status])}</StatusBadge>
                    <StatusBadge>{typeKey ? t(typeKey) : app.requestType}</StatusBadge>
                  </div>

                  <span className="text-xs text-muted">
                    {t('approvals.createdAt', { time: dateTime(app.createdAt) })}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-paper-2 p-3 rounded-control">
                  <div>
                    <span className="text-xs text-ink-2 block">{t('approvals.reference')}</span>
                    {href ? (
                      <Link href={href} className="font-mono font-medium text-ink underline">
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
                    className="flex items-center gap-2 rounded-control border border-warning bg-warning-soft p-3 text-xs text-warning"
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
                      className="btn btn-primary"
                    >
                      {t('approvals.pay')}
                    </button>
                  </div>
                )}

                {/* Actions */}
                {app.status === 'PENDING' && canDecideApproval(roles, app) && (
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-rule">
                    <button
                      type="button"
                      disabled={isSelfProposed}
                      onClick={() => {
                        setSelectedApproval(app)
                        setDecisionAction('REJECT')
                      }}
                      className="btn btn-secondary"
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
                      className="btn btn-primary"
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
                  decisionAction === 'APPROVE' ? 'btn-primary' : 'border-error bg-error text-paper'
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
