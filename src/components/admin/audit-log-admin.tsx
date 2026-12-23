'use client'

import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { AUDIT_SOURCES, fetchAuditPage, type AuditFilters } from '@/audit/audit-api'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n } from '@/i18n/context'
import type { MessageKey } from '@/i18n/dictionaries/en'
import { ApiError } from '@/services/api/api-error'
import { formatDateTime } from '@/utils/format'

const DEFAULT_SOURCE = 'IAM'
const FILTER_NAMES = ['source', 'actorId', 'event', 'from', 'to'] as const
const OUTCOME_KEYS: Partial<Record<string, MessageKey>> = {
  SUCCESS: 'audit.outcome.SUCCESS',
  FAILURE: 'audit.outcome.FAILURE',
  BLOCKED: 'audit.outcome.BLOCKED',
  REJECTED: 'audit.outcome.REJECTED',
  PENDING: 'audit.outcome.PENDING',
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
    <form onSubmit={submit} className="flex flex-wrap items-end gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="audit-source" className="font-label text-sm text-ink">
          Source
        </label>
        <select
          id="audit-source"
          className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-base text-ink"
          {...field('source')}
        >
          {AUDIT_SOURCES.map((source) => (
            <option key={source.value} value={source.value}>
              {source.label}
            </option>
          ))}
        </select>
      </div>
      <TextField label="Person ID" {...field('actorId')} />
      <TextField label="Event" {...field('event')} />
      <TextField label="From" type="date" {...field('from')} />
      <TextField label="To" type="date" {...field('to')} />
      <button type="submit" className="btn btn-primary">
        Apply
      </button>
      <button type="button" className="btn btn-secondary" onClick={onReset}>
        Reset
      </button>
    </form>
  )
}

export function AuditLogAdmin() {
  const { t } = useI18n()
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
              message={
                entries.error instanceof ApiError && entries.error.status === 403
                  ? 'You do not have permission to see the audit log.'
                  : 'We could not load the audit log.'
              }
            />
            <button type="button" className="btn btn-secondary" onClick={() => entries.refetch()}>
              Retry
            </button>
          </div>
        ) : !entries.data ? (
          <p role="status" className="text-ink-2">
            Loading audit entries…
          </p>
        ) : entries.data.items.length === 0 ? (
          <p role="status" className="text-ink-2">
            No audit entries
          </p>
        ) : (
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <caption className="sr-only">Audit entries, newest first</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {['Time', 'Event', 'Who', 'Target', 'Outcome', 'Reason'].map((heading) => (
                  <th key={heading} scope="col" className="font-label py-3 pr-4">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.data.items.map((entry) => {
                const outcomeKey = OUTCOME_KEYS[entry.outcome]
                return (
                  <tr key={entry.id} className="border-b border-rule align-top">
                    <td className="py-3 pr-4 whitespace-nowrap">{formatDateTime(entry.at)}</td>
                    <td className="py-3 pr-4">{entry.event}</td>
                    <td className="py-3 pr-4">{entry.actorUserId}</td>
                    <td className="py-3 pr-4">{entry.targetId}</td>
                    <td className="py-3 pr-4">{outcomeKey ? t(outcomeKey) : entry.outcome}</td>
                    <td className="py-3 pr-4">{entry.reason}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {entries.data && (entries.data.pageCount > 1 || page > 1) && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-4 text-sm">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page <= 1}
            onClick={() => show(filters, page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {entries.data.pageCount}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= entries.data.pageCount}
            onClick={() => show(filters, page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  )
}
