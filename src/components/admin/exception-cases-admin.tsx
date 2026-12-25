'use client'

import { EXCEPTION_CASE_ROLES, FINANCE_ROLES, holdsAny } from '@/configs/admin-access'
import { CASE_OPENING_ROLES, CASE_OWNERSHIP_ROLES } from '@/configs/admin-actions'
import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { AlertTriangle, CheckCircle, Clock, UserCheck, ShieldCheck } from 'lucide-react'
import { FormAlert } from '@/components/auth/form-alert'
import {
  addCaseNote,
  assignExceptionCase,
  CASES_KEY,
  listExceptionCases,
  resolveExceptionCase,
} from '@/cases/cases-api'
import { isHttpUrl } from '@/cases/evidence'
import { useI18n } from '@/i18n'
import { apiErrorMessage } from '@/services/api/error-message'
import type { MessageKey } from '@/i18n/dictionaries/en'
import { cn } from '@/utils/tw-merge'
import { LEDGER_CASE_PREFIX, type CaseFollowUp, type CaseStatus, type ExceptionCase } from '@/cases/types'
import { CaseFollowUpFields, filledFollowUp } from './case-follow-up-fields'
import { CaseOpenDialog } from './case-open-dialog'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'

const TAB_KEYS = {
  ALL: 'cases.tab.ALL',
  OPEN_UNASSIGNED: 'cases.tab.OPEN_UNASSIGNED',
  ASSIGNED_IN_PROGRESS: 'cases.tab.ASSIGNED_IN_PROGRESS',
  RESOLVED_WITH_EVIDENCE: 'cases.tab.RESOLVED_WITH_EVIDENCE',
} as const satisfies Record<string, MessageKey>

const STATUS_KEYS: Record<CaseStatus, MessageKey> = {
  OPEN_UNASSIGNED: 'cases.status.OPEN_UNASSIGNED',
  ASSIGNED_IN_PROGRESS: 'cases.status.ASSIGNED_IN_PROGRESS',
  RESOLVED_WITH_EVIDENCE: 'cases.status.RESOLVED_WITH_EVIDENCE',
}

const STATUS_TONES: Record<CaseStatus, StatusTone> = {
  OPEN_UNASSIGNED: 'warning',
  ASSIGNED_IN_PROGRESS: 'neutral',
  RESOLVED_WITH_EVIDENCE: 'success',
}

export function ExceptionCasesAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={EXCEPTION_CASE_ROLES} what={t('admin.sales.cases.what')}>
      <ExceptionCasesAdminView />
    </StaffOnly>
  )
}

function ExceptionCasesAdminView() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const sessionUserId = session?.user?.id ?? ''
  const canOwnCases = holdsAny(session?.user?.roles ?? [], CASE_OWNERSHIP_ROLES)
  const canOpenCases = holdsAny(session?.user?.roles ?? [], CASE_OPENING_ROLES)
  const canOpenLedger = holdsAny(session?.user?.roles ?? [], FINANCE_ROLES)
  const [isOpening, setIsOpening] = useState(false)
  const [assignFollowUp, setAssignFollowUp] = useState<CaseFollowUp>({})
  const [tab, setTab] = useState<'ALL' | 'OPEN_UNASSIGNED' | 'ASSIGNED_IN_PROGRESS' | 'RESOLVED_WITH_EVIDENCE'>('ALL')
  const [selectedCase, setSelectedCase] = useState<ExceptionCase | null>(null)
  const [modalMode, setModalMode] = useState<'ASSIGN' | 'RESOLVE' | null>(null)
  const [assignOwnerId, setAssignOwnerId] = useState('')
  const [resolutionEvidence, setResolutionEvidence] = useState('')
  const [resolutionNote, setResolutionNote] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data: cases = [], isLoading, isError, error } = useQuery({
    queryKey: [...CASES_KEY, tab],
    queryFn: () => listExceptionCases(tab === 'ALL' ? undefined : { status: tab }),
  })

  const assignMutation = useMutation({
    mutationFn: () =>
      assignExceptionCase(selectedCase!.caseId, assignOwnerId.trim(), filledFollowUp(assignFollowUp)),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
      setActionError(null)
      setFeedback(t('cases.assigned', { id: updated.caseId, owner: assignOwnerId.trim() }))
      setModalMode(null)
      setSelectedCase(null)
    },
    onError: (err: unknown) => {
      setActionError(apiErrorMessage(err, t, 'cases.assignFailed'))
    },
  })

  const resolveMutation = useMutation({
    mutationFn: () =>
      resolveExceptionCase(selectedCase!.caseId, resolutionEvidence, resolutionNote),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
      setActionError(null)
      setFeedback(t('cases.resolved', { id: updated.caseId }))
      setModalMode(null)
      setSelectedCase(null)
      setResolutionEvidence('')
      setResolutionNote('')
    },
    onError: (err: unknown) => {
      setActionError(apiErrorMessage(err, t, 'cases.resolveFailed'))
    },
  })

  const now = new Date().getTime()
  const currentOwnerId = selectedCase?.ownerId ?? ''
  const isSameOwner = assignOwnerId.trim() === currentOwnerId
  const closureText = (item: ExceptionCase) =>
    item.closureConditionsCode ? t(`admin.sales.caseClosure.${item.closureConditionsCode}`) : item.closureConditions

  const openAssignDialog = (item: ExceptionCase) => {
    setActionError(null)
    setAssignOwnerId(item.ownerId ? '' : sessionUserId)
    setAssignFollowUp({})
    setSelectedCase(item)
    setModalMode('ASSIGN')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('cases.title')}
        actions={
          canOpenCases && (
            <button type="button" onClick={() => setIsOpening(true)} className="btn btn-primary">
              {t('admin.sales.cases.open')}
            </button>
          )
        }
        intro={
          <>
            {t('cases.intro')} <strong>{t('cases.noTimeoutClose')}</strong>
          </>
        }
      />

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
            {t('cases.close')}
          </button>
        </div>
      )}

      {actionError && <FormAlert message={actionError} />}

      {isOpening && (
        <CaseOpenDialog
          onClose={() => setIsOpening(false)}
          onOpened={(id) => {
            setIsOpening(false)
            setFeedback(t('admin.sales.cases.opened', { id }))
          }}
        />
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-rule">
        {(['ALL', 'OPEN_UNASSIGNED', 'ASSIGNED_IN_PROGRESS', 'RESOLVED_WITH_EVIDENCE'] as const).map((value) => (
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
          message={apiErrorMessage(error, t, 'cases.loadError')}
        />
      ) : isLoading ? (
        <div className="py-12 text-center text-sm text-ink-2">{t('cases.loading')}</div>
      ) : cases.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-2">{t('cases.empty')}</div>
      ) : (
        <div className="space-y-4">
          {cases.map((c) => {
            const isOverdue =
              c.status === 'OPEN_UNASSIGNED' && now > new Date(c.slaFirstAssignDueAt).getTime()

            return (
              <div
                key={c.caseId}
                className="rounded-card border border-rule bg-paper p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink">{c.caseId}</span>
                    <StatusBadge tone={STATUS_TONES[c.status]}>{t(STATUS_KEYS[c.status])}</StatusBadge>
                    <StatusBadge>{t(`admin.sales.caseCategory.${c.category}`)}</StatusBadge>
                    {c.isActionOverdue && (
                      <StatusBadge tone="warning">
                        <AlertTriangle className="mr-1 inline size-3.5" />
                        <span>{t('cases.actionOverdue')}</span>
                      </StatusBadge>
                    )}
                  </div>

                  {/* SLA Badge */}
                  {c.status === 'OPEN_UNASSIGNED' ? (
                    isOverdue ? (
                      <StatusBadge tone="danger">
                        <AlertTriangle className="mr-1 inline size-3.5" />
                        <span>{t('cases.sla.missed')}</span>
                      </StatusBadge>
                    ) : (
                      <span className="flex items-center gap-1 rounded-xs bg-paper-2 px-2 py-1 text-xs font-medium text-ink-2">
                        <Clock className="size-3.5" />
                        <span>{t('cases.sla.onTime')}</span>
                      </span>
                    )
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-success">
                      <ShieldCheck className="size-3.5" />
                      <span>{t('cases.owner', { owner: c.ownerId ?? '' })}</span>
                    </span>
                  )}
                </div>

                <div className="bg-paper-2 p-3 rounded-control text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-ink-2">{t('cases.reference')} <strong className="font-mono text-ink">{c.referenceId}</strong></span>
                    <span className="text-xs text-muted">{t('cases.openedAt', { time: new Date(c.createdAt).toLocaleString(locale) })}</span>
                  </div>
                  <p className="font-medium text-ink">{c.summary}</p>
                  {c.status !== 'RESOLVED_WITH_EVIDENCE' && (
                    <p className="text-xs text-ink-2">{t('cases.nextActionDue', { time: new Date(c.nextActionDeadline).toLocaleString(locale) })}</p>
                  )}
                  <dl className="space-y-0.5 text-xs text-ink-2">
                    {c.status !== 'RESOLVED_WITH_EVIDENCE' && (
                      <CaseFact label={t('admin.sales.cases.nextAction')} value={c.nextAction} />
                    )}
                    <CaseFact
                      label={t('admin.sales.cases.unknowns')}
                      value={c.unknownsCode ? t(`admin.sales.caseUnknowns.${c.unknownsCode}`) : c.unknowns}
                    />
                    <CaseFact label={t('admin.sales.cases.closureConditions')} value={closureText(c)} />
                  </dl>
                </div>

                {/* Timeline */}
                <div className="border-t border-rule pt-3 space-y-2">
                  <h4 className="text-xs font-bold text-ink-2">{t('cases.history')}</h4>
                  <ul className="space-y-1.5 text-xs">
                    {c.timeline.map((entry, idx) => (
                      <li key={idx} className="flex flex-wrap items-baseline gap-2 text-ink-2">
                        <span className="font-mono text-muted">{new Date(entry.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</span>
                        <strong className="text-ink">{entry.actor}:</strong>
                        <span>{entry.action}</span>
                        {entry.evidenceUrl && !isHttpUrl(entry.evidenceUrl) && (
                          <span className="font-mono text-[11px]">{entry.evidenceUrl}</span>
                        )}
                        {entry.evidenceUrl && isHttpUrl(entry.evidenceUrl) && (
                          <a
                            href={entry.evidenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent underline font-mono text-[11px]"
                          >
                            {t('cases.viewEvidence')}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                {c.status !== 'RESOLVED_WITH_EVIDENCE' && <CaseNoteForm caseId={c.caseId} />}

                {/* Action buttons */}
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-rule pt-2">
                  {canOwnCases && c.status === 'OPEN_UNASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => openAssignDialog(c)}
                      className="btn btn-primary"
                    >
                      <UserCheck className="size-3.5" />
                      <span>{t('cases.assignOwner')}</span>
                    </button>
                  )}

                  {canOwnCases && c.status === 'ASSIGNED_IN_PROGRESS' && (
                    <button type="button" onClick={() => openAssignDialog(c)} className="btn btn-secondary">
                      <UserCheck className="size-3.5" />
                      <span>{t('admin.sales.cases.reassign')}</span>
                    </button>
                  )}

                  {c.caseId.startsWith(LEDGER_CASE_PREFIX) &&
                    c.status !== 'RESOLVED_WITH_EVIDENCE' &&
                    (canOpenLedger ? (
                      <Link href="/admin/ledger" className="text-xs text-accent underline">
                        {t('admin.sales.cases.resolveInLedger')}
                      </Link>
                    ) : (
                      <span className="text-xs text-ink-2">{t('admin.sales.cases.resolvedByFinance')}</span>
                    ))}

                  {canOwnCases && c.status === 'ASSIGNED_IN_PROGRESS' && !c.caseId.startsWith(LEDGER_CASE_PREFIX) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null)
                        setSelectedCase(c)
                        setModalMode('RESOLVE')
                      }}
                      className="btn btn-primary"
                    >
                      <CheckCircle className="size-3.5" />
                      <span>{t('cases.resolve')}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Assign Modal */}
      {modalMode === 'ASSIGN' && selectedCase && (
        <div
          role="dialog"
          aria-labelledby="assign-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-6 shadow-2xl space-y-4">
            <h3 id="assign-dialog-title" className="text-lg font-bold text-ink">
              {t('cases.assign.title')}
            </h3>
            <p className="text-sm text-ink-2">
              {t('cases.assign.body', { id: selectedCase.caseId })}
            </p>

            <div>
              <label htmlFor="owner-select" className="block text-xs font-semibold text-ink-2">
                {t('cases.assign.ownerLabel')}
              </label>
              <input
                id="owner-select"
                type="text"
                value={assignOwnerId}
                onChange={(e) => setAssignOwnerId(e.target.value)}
                placeholder={t('cases.assign.ownerPlaceholder')}
                className="mt-1 w-full rounded-control border border-rule bg-paper-2 p-2.5 text-sm text-ink"
              />
            </div>

            <CaseFollowUpFields
              fields={['nextAction', 'nextActionDueAt']}
              draft={assignFollowUp}
              onChange={setAssignFollowUp}
            />

            {actionError && <FormAlert message={actionError} />}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="btn btn-secondary text-sm px-4"
              >
                {t('cases.dialog.cancel')}
              </button>
              <button
                type="button"
                onClick={() => assignMutation.mutate()}
                disabled={assignMutation.isPending || !assignOwnerId.trim() || isSameOwner}
                className="btn btn-primary text-sm px-4"
              >
                {t(assignMutation.isPending ? 'cases.dialog.saving' : 'cases.assign.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {modalMode === 'RESOLVE' && selectedCase && (
        <div
          role="dialog"
          aria-labelledby="resolve-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-6 shadow-2xl space-y-4">
            <h3 id="resolve-dialog-title" className="text-lg font-bold text-ink">
              {t('cases.resolveDialog.title')}
            </h3>
            <p className="text-sm text-ink-2">
              {t('cases.resolveDialog.body', { id: selectedCase.caseId })}
            </p>
            {selectedCase.closureConditions && (
              <dl className="text-xs text-ink-2">
                <CaseFact label={t('admin.sales.cases.closureConditions')} value={closureText(selectedCase)} />
              </dl>
            )}

            <div>
              <label htmlFor="evidence-url" className="block text-xs font-semibold text-ink-2">
                {t('cases.resolveDialog.urlLabel')}
              </label>
              <input
                id="evidence-url"
                type="url"
                value={resolutionEvidence}
                onChange={(e) => setResolutionEvidence(e.target.value)}
                placeholder={t('cases.resolveDialog.urlPlaceholder')}
                className="mt-1 w-full rounded-control border border-rule bg-paper-2 p-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="resolution-note" className="block text-xs font-semibold text-ink-2">
                {t('cases.resolveDialog.noteLabel')}
              </label>
              <textarea
                id="resolution-note"
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder={t('cases.resolveDialog.notePlaceholder')}
                className="mt-1 w-full rounded-control border border-rule bg-paper-2 p-2.5 text-sm text-ink"
              />
            </div>

            {actionError && <FormAlert message={actionError} />}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="btn btn-secondary text-sm px-4"
              >
                {t('cases.dialog.cancel')}
              </button>
              <button
                type="button"
                onClick={() => resolveMutation.mutate()}
                disabled={resolveMutation.isPending || (!resolutionEvidence && !resolutionNote)}
                className="btn btn-primary text-sm px-4 disabled:opacity-40"
              >
                {t(resolveMutation.isPending ? 'cases.dialog.saving' : 'cases.resolveDialog.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CaseFact({ label, value }: { label: string; value: string }) {
  const { t } = useI18n()
  return (
    <div className="flex gap-1">
      <dt className="font-semibold">{label}:</dt>
      <dd>{value || t('admin.sales.cases.notRecorded')}</dd>
    </div>
  )
}

function CaseNoteForm({ caseId }: { caseId: string }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [followUp, setFollowUp] = useState<CaseFollowUp>({})
  const addNote = useMutation({
    mutationFn: () =>
      addCaseNote(caseId, note.trim(), evidenceUrl.trim() || undefined, filledFollowUp(followUp)),
    onSuccess: () => {
      setFollowUp({})
      setNote('')
      setEvidenceUrl('')
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
  })

  return (
    <form
      className="flex flex-wrap items-end gap-3 border-t border-rule pt-3 text-xs"
      onSubmit={(event) => {
        event.preventDefault()
        addNote.mutate()
      }}
    >
      <label className="flex min-w-[14rem] flex-1 flex-col gap-1 font-semibold text-ink-2">
        {t('cases.note.label')}
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="rounded-control border border-rule bg-paper-2 p-2 text-sm font-normal text-ink"
        />
      </label>
      <label className="flex min-w-[14rem] flex-1 flex-col gap-1 font-semibold text-ink-2">
        {t('cases.note.evidenceLink')}
        <input
          value={evidenceUrl}
          onChange={(event) => setEvidenceUrl(event.target.value)}
          className="rounded-control border border-rule bg-paper-2 p-2 text-sm font-normal text-ink"
        />
      </label>
      <CaseFollowUpFields
        fields={['nextAction', 'nextActionDueAt', 'unknowns', 'closureConditions']}
        draft={followUp}
        onChange={setFollowUp}
      />
      <button type="submit" disabled={addNote.isPending || !note.trim()} className="btn btn-secondary text-xs">
        {t('cases.note.save')}
      </button>
      {addNote.isError && (
        <div className="w-full">
          <FormAlert message={apiErrorMessage(addNote.error, t, 'apiError.UNKNOWN_ERROR')} />
        </div>
      )}
    </form>
  )
}
