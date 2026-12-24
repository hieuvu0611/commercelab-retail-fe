'use client'

import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState, type FormEvent } from 'react'
import {
  AUDIT_READER_ROLES,
  AUDIT_SOURCES,
  fetchAuditPage,
  type AuditFilters,
} from '@/audit/audit-api'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'

const DEFAULT_SOURCE = 'IAM'
const FILTER_NAMES = ['source', 'actorId', 'event', 'from', 'to'] as const
const OUTCOME_KEYS: Partial<Record<string, MessageKey>> = {
  SUCCESS: 'audit.outcome.SUCCESS',
  FAILURE: 'audit.outcome.FAILURE',
  BLOCKED: 'audit.outcome.BLOCKED',
  REJECTED: 'audit.outcome.REJECTED',
  PENDING: 'audit.outcome.PENDING',
}
const OUTCOME_TONES: Partial<Record<string, StatusTone>> = {
  SUCCESS: 'success',
  FAILURE: 'danger',
  BLOCKED: 'danger',
  REJECTED: 'danger',
  PENDING: 'warning',
}
const SOURCE_KEYS: Record<(typeof AUDIT_SOURCES)[number]['value'], MessageKey> = {
  IAM: 'admin.auditLog.sourceAccounts',
  APPROVAL: 'admin.auditLog.sourceApprovals',
  RETURNS: 'admin.auditLog.sourceReturns',
  CASES: 'admin.auditLog.sourceCases',
}
const HEADINGS: MessageKey[] = [
  'admin.auditLog.time',
  'admin.auditLog.event',
  'admin.auditLog.who',
  'admin.auditLog.target',
  'admin.auditLog.outcome',
  'admin.auditLog.reason',
]
const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
}

function readFilters(params: URLSearchParams): AuditFilters {
  return {
    source: params.get('source') ?? DEFAULT_SOURCE,
    actorId: params.get('actorId') ?? '',
    event: params.get('event') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  }
}

function toQueryString(filters: AuditFilters, page: number): string {
  const params = new URLSearchParams()
  for (const name of FILTER_NAMES) {
    const value = filters[name].trim()
    if (value && !(name === 'source' && value === DEFAULT_SOURCE)) params.set(name, value)
  }
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `?${query}` : ''
}

function FilterForm({
  initial,
  onApply,
  onReset,
}: {
  initial: AuditFilters
  onApply: (filters: AuditFilters) => void
  onReset: () => void
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState(initial)
  const field = (name: keyof AuditFilters) => ({
    value: draft[name],
    onChange: (event: { target: { value: string } }) =>
      setDraft((current) => ({ ...current, [name]: event.target.value })),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    onApply(draft)
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="audit-source" className="font-label text-sm text-ink">
          {t('admin.auditLog.source')}
        </label>
        <select
          id="audit-source"
          className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-base text-ink"
          {...field('source')}
        >
          {AUDIT_SOURCES.map((source) => (
            <option key={source.value} value={source.value}>
              {t(SOURCE_KEYS[source.value])}
            </option>
          ))}
        </select>
      </div>
      <div className="w-44">
        <TextField label={t('admin.auditLog.actorId')} {...field('actorId')} />
      </div>
      <div className="w-44">
        <TextField label={t('admin.auditLog.event')} {...field('event')} />
      </div>
      <div className="w-40">
        <TextField label={t('admin.auditLog.from')} type="date" {...field('from')} />
      </div>
      <div className="w-40">
        <TextField label={t('admin.auditLog.to')} type="date" {...field('to')} />
      </div>
      <button type="submit" className="btn btn-primary">
        {t('admin.auditLog.apply')}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onReset}>
        {t('admin.auditLog.reset')}
      </button>
    </form>
  )
}

export function AuditLogAdmin() {
  const { t } = useI18n()
  return (
    <div>
      <PageHeader title={t('admin.auditLog.title')} intro={t('admin.auditLog.intro')} />
      <StaffOnly role={AUDIT_READER_ROLES} what={t('admin.auditLog.what')}>
        <Suspense>
          <AuditLogList />
        </Suspense>
      </StaffOnly>
    </div>
  )
}

function AuditLogList() {
  const { t, locale } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const filters = readFilters(new URLSearchParams(searchParams.toString()))
  const page = Math.max(1, Math.trunc(Number(searchParams.get('page'))) || 1)

  const entries = useQuery({
    queryKey: ['audit-log', filters, page],
    queryFn: () => fetchAuditPage(filters, page),
    retry: false,
    staleTime: 0,
  })

  const show = (next: AuditFilters, nextPage: number) =>
    router.push(`${pathname}${toQueryString(next, nextPage)}`)

  return (
    <div className="mt-6">
      <FilterForm
        key={searchParams.toString()}
        initial={filters}
        onApply={(next) => show(next, 1)}
        onReset={() => router.push(pathname)}
      />

      <div className="relative mt-8 overflow-x-auto">
        {entries.isError ? (
          <div className="flex flex-col items-start gap-3">
            <FormAlert
              message={t(
                entries.error instanceof ApiError && entries.error.status === 403
                  ? 'admin.auditLog.forbidden'
                  : 'admin.auditLog.loadFailed'
              )}
            />
            <button type="button" className="btn btn-secondary" onClick={() => entries.refetch()}>
              {t('admin.auditLog.retry')}
            </button>
          </div>
        ) : !entries.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.auditLog.loading')}
          </p>
        ) : entries.data.items.length === 0 ? (
          <p role="status" className="text-ink-2">
            {t('admin.auditLog.empty')}
          </p>
        ) : (
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.auditLog.caption')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {HEADINGS.map((heading) => (
                  <th key={heading} scope="col" className="font-label py-3 pr-4">
                    {t(heading)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.data.items.map((entry) => {
                const outcomeKey = OUTCOME_KEYS[entry.outcome]
                return (
                  <tr key={entry.id} className="border-b border-rule align-top">
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {new Date(entry.at).toLocaleString(
                        locale === 'vi' ? 'vi-VN' : 'en-US',
                        DATE_FORMAT
                      )}
                    </td>
                    <td className="py-3 pr-4">{entry.event}</td>
                    <td className="py-3 pr-4">{entry.actorUserId}</td>
                    <td className="py-3 pr-4">{entry.targetId}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={OUTCOME_TONES[entry.outcome]}>
                        {outcomeKey ? t(outcomeKey) : entry.outcome}
                      </StatusBadge>
                    </td>
                    <td className="py-3 pr-4">{entry.reason}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {entries.data && (entries.data.pageCount > 1 || page > 1) && (
        <nav aria-label={t('admin.pager.label')} className="mt-4 flex items-center gap-4 text-sm">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page <= 1}
            onClick={() => show(filters, page - 1)}
          >
            {t('admin.pager.previous')}
          </button>
          <span>
            {t('admin.pager.position', { page, pageCount: entries.data.pageCount })}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= entries.data.pageCount}
            onClick={() => show(filters, page + 1)}
          >
            {t('admin.pager.next')}
          </button>
        </nav>
      )}
    </div>
  )
}
