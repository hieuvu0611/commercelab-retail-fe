'use client'

import { useState } from 'react'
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
import type { MessageKey } from '@/i18n/dictionaries/en'
import { cn } from '@/utils/tw-merge'
import type { CaseStatus, ExceptionCase } from '@/cases/types'
import { StaffOnly } from './staff-only'

export const EXCEPTION_CASE_ROLES = [
  'CSKH',
  'CSKH_LEAD',
  'SUPPORT_AGENT',
  'SUPPORT_STAFF',
  'SUPPORT_LEAD',
  'WAREHOUSE_STAFF',
  'WAREHOUSE_MGR',
  'DELIVERY_COORD',
  'FINANCE',
  'FINANCE_STAFF',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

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

export function ExceptionCasesAdmin() {
  return (
    <StaffOnly role={EXCEPTION_CASE_ROLES} what="manage exception cases">
      <ExceptionCasesAdminView />
    </StaffOnly>
  )
}

function ExceptionCasesAdminView() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const sessionUserId = session?.user?.id ?? ''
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
    mutationFn: () => assignExceptionCase(selectedCase!.caseId, assignOwnerId.trim()),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
      setActionError(null)
      setFeedback(t('cases.assigned', { id: updated.caseId, owner: assignOwnerId.trim() }))
      setModalMode(null)
      setSelectedCase(null)
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : t('cases.assignFailed'))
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
      setActionError(err instanceof Error ? err.message : t('cases.resolveFailed'))
    },
  })

  const now = new Date().getTime()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-ink">{t('cases.title')}</h1>
        <p className="text-sm text-ink-2">
          {t('cases.intro')} <strong>{t('cases.noTimeoutClose')}</strong>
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
            {t('cases.close')}
          </button>
        </div>
      )}

      {actionError && <FormAlert message={actionError} />}

      {/* Tabs */}
      <div className="flex border-b border-rule gap-6">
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
          message={
            error instanceof Error ? error.message : t('cases.loadError')
          }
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
                    <span
                      className={cn(
                        'rounded-xs px-2 py-0.5 text-xs font-bold uppercase',
                        c.status === 'OPEN_UNASSIGNED' && 'bg-warn-soft text-warn',
                        c.status === 'ASSIGNED_IN_PROGRESS' && 'bg-accent/10 text-accent',
                        c.status === 'RESOLVED_WITH_EVIDENCE' && 'bg-ok-soft text-ok'
                      )}
                    >
                      {t(STATUS_KEYS[c.status])}
                    </span>
                    <span className="rounded-xs bg-paper-2 px-2 py-0.5 text-xs font-medium text-ink-2">
                      {c.category}
                    </span>
                    {c.isActionOverdue && (
                      <span className="flex items-center gap-1 rounded-xs bg-warn-soft px-2 py-0.5 text-xs font-bold text-warn">
                        <AlertTriangle className="size-3.5" />
                        <span>{t('cases.actionOverdue')}</span>
                      </span>
                    )}
                  </div>

                  {/* SLA Badge */}
                  {c.status === 'OPEN_UNASSIGNED' ? (
                    isOverdue ? (
                      <span className="flex items-center gap-1 rounded-xs bg-warn-soft px-2 py-1 text-xs font-bold text-warn animate-pulse">
                        <AlertTriangle className="size-3.5" />
                        <span>{t('cases.sla.missed')}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-xs bg-paper-2 px-2 py-1 text-xs font-medium text-ink-2">
                        <Clock className="size-3.5" />
                        <span>{t('cases.sla.onTime')}</span>
                      </span>
                    )
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-ok font-medium">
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
                </div>

                {/* Timeline */}
                <div className="border-t border-rule pt-3 space-y-2">
                  <h4 className="text-xs font-bold text-ink-2 uppercase tracking-wider">{t('cases.history')}</h4>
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
                <div className="flex items-center justify-end gap-3 pt-2 border-t border-rule">
                  {c.status === 'OPEN_UNASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null)
                        setAssignOwnerId((prev) => prev || sessionUserId)
                        setSelectedCase(c)
                        setModalMode('ASSIGN')
                      }}
                      className="btn btn-primary text-xs px-3 py-1.5"
                    >
                      <UserCheck className="size-3.5" />
                      <span>{t('cases.assignOwner')}</span>
                    </button>
                  )}

                  {c.status === 'ASSIGNED_IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null)
                        setSelectedCase(c)
                        setModalMode('RESOLVE')
                      }}
                      className="btn btn-primary text-xs px-4 py-1.5"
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
                disabled={assignMutation.isPending || !assignOwnerId.trim()}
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

function CaseNoteForm({ caseId }: { caseId: string }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const addNote = useMutation({
    mutationFn: () => addCaseNote(caseId, note.trim(), evidenceUrl.trim() || undefined),
    onSuccess: () => {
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
      <button type="submit" disabled={addNote.isPending || !note.trim()} className="btn btn-secondary text-xs">
        {t('cases.note.save')}
      </button>
      {addNote.isError && (
        <div className="w-full">
          <FormAlert message={addNote.error.message} />
        </div>
      )}
    </form>
  )
}
