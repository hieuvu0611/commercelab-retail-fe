'use client'

import { useI18n, type MessageKey } from '@/i18n'
import type { LiveIncident } from '@/reliability/reliability-api'
import { formatDuration, sortIncidents } from './live-monitor-format'

function IncidentRow({ incident, now }: { incident: LiveIncident; now: string }) {
  const { t, locale } = useI18n()
  const isOpen = incident.resolvedAt === null
  const duration = Date.parse(incident.resolvedAt ?? now) - Date.parse(incident.startedAt)
  return (
    <li
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-l-4 bg-paper-2 px-3 py-2 text-sm ${isOpen ? 'border-error' : 'border-rule-2'}`}
    >
      <span className={`font-label ${isOpen ? 'text-error' : 'text-muted'}`}>
        <span aria-hidden="true">{isOpen ? '✗ ' : '✓ '}</span>
        {t(isOpen ? 'reliability.live.open' : 'reliability.live.resolved')}
      </span>
      <span className="text-ink">{t(`reliability.live.kind.${incident.kind}` as MessageKey)}</span>
      <span className="min-w-0 break-words text-ink">{incident.target}</span>
      <span className="text-muted">
        {new Date(incident.startedAt).toLocaleTimeString(locale)} · {formatDuration(duration)}
      </span>
    </li>
  )
}

export function LiveIncidents({ incidents, now }: { incidents: LiveIncident[]; now: string }) {
  const { t } = useI18n()
  return (
    <div>
      <h3 id="live-incidents" className="font-label text-lg text-ink">
        {t('reliability.live.incidents')}
      </h3>
      {incidents.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{t('reliability.live.noIncidents')}</p>
      ) : (
        <ul
          aria-labelledby="live-incidents"
          tabIndex={0}
          className="mt-2 flex max-h-80 flex-col gap-2 overflow-y-auto"
        >
          {sortIncidents(incidents).map((incident) => (
            <IncidentRow key={incident.id} incident={incident} now={now} />
          ))}
        </ul>
      )}
    </div>
  )
}
