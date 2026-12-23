'use client'

import { useI18n, type MessageKey } from '@/i18n'
import type { LiveDependency, LiveService, LiveStatus } from '@/reliability/reliability-api'
import { formatMetric } from './live-monitor-format'

const STATUS_STYLES: Record<LiveStatus, { symbol: string; classes: string }> = {
  UP: { symbol: '●', classes: 'border-success text-success' },
  DOWN: { symbol: '✗', classes: 'border-error text-error' },
  UNKNOWN: { symbol: '?', classes: 'border-rule-2 text-muted' },
}

function StatusBadge({ status }: { status: LiveStatus }) {
  const { t } = useI18n()
  return (
    <span
      className={`font-label inline-flex gap-1 rounded border px-2 py-0.5 text-xs ${STATUS_STYLES[status].classes}`}
    >
      <span aria-hidden="true">{STATUS_STYLES[status].symbol}</span>
      <span>{t(`reliability.live.status.${status}` as MessageKey)}</span>
    </span>
  )
}

function ServiceCard({ service }: { service: LiveService }) {
  const { t } = useI18n()
  const metrics: [MessageKey, number | null][] = [
    ['reliability.live.rps', service.rps],
    ['reliability.live.errorRate', service.errorRatePct],
    ['reliability.live.p95', service.p95Ms],
    ['reliability.live.outboxPending', service.outboxPending],
    ['reliability.live.outboxOldest', service.outboxOldestSeconds],
  ]
  return (
    <li aria-label={service.id} className="min-w-0 border-t-4 border-rule-2 bg-paper-2 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-label min-w-0 break-words text-ink">{service.id}</h4>
        <StatusBadge status={service.status} />
      </div>
      <dl className="mt-2 text-sm">
        {metrics.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-muted">{t(label)}</dt>
            <dd className="text-ink">{formatMetric(value)}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}

export function LiveServices({ services }: { services: LiveService[] }) {
  const { t } = useI18n()
  return (
    <div>
      <h3 className="font-label text-lg text-ink">{t('reliability.live.services')}</h3>
      <ul className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </ul>
    </div>
  )
}

export function LiveDependencies({ dependencies }: { dependencies: LiveDependency[] }) {
  const { t } = useI18n()
  return (
    <div>
      <h3 className="font-label text-lg text-ink">{t('reliability.live.dependencies')}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {dependencies.map((dependency) => (
          <li
            key={dependency.id}
            aria-label={dependency.id}
            className="flex items-center gap-2 bg-paper-2 px-3 py-2 text-sm text-ink"
          >
            {dependency.id}
            <StatusBadge status={dependency.status} />
          </li>
        ))}
      </ul>
    </div>
  )
}
