'use client'

import { useI18n } from '@/i18n'
import type { LiveIncident } from '@/reliability/reliability-api'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { formatDuration, sortIncidents } from './live-monitor-format'
import { Chip } from './reliability-chip'

function IncidentRow({ incident, now }: { incident: LiveIncident; now: string }) {
  const { t, locale } = useI18n()
  const text = useReliabilityText()
  const isOpen = incident.resolvedAt === null
  const duration = Date.parse(incident.resolvedAt ?? now) - Date.parse(incident.startedAt)
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-rule py-3">
      <span className="min-w-0">
        <span className="block break-words font-semibold text-ink">
          {text.partName(incident.target)}: {t(`reliability.live.kind.${incident.kind}`)}
        </span>
        <span className="block text-sm text-muted">
          {t('reliability.live.since', {
            time: new Date(incident.startedAt).toLocaleTimeString(locale),
            duration: formatDuration(duration),
          })}
        </span>
      </span>
      <Chip tone={isOpen ? 'bad' : 'good'}>
        {t(isOpen ? 'reliability.live.open' : 'reliability.live.resolved')}
      </Chip>
    </li>
  )
}

export function LiveIncidents({ incidents, now }: { incidents: LiveIncident[]; now: string }) {
  const { t } = useI18n()
  return (
    <div>
      <h3 id="live-incidents" className="text-lg">
        {t('reliability.live.incidents')}
      </h3>
      {incidents.length === 0 ? (
        <p className="mt-2 text-muted">{t('reliability.live.noIncidents')}</p>
      ) : (
        <ul aria-labelledby="live-incidents" tabIndex={0} className="mt-2 max-h-80 overflow-y-auto">
          {sortIncidents(incidents).map((incident) => (
            <IncidentRow key={incident.id} incident={incident} now={now} />
          ))}
        </ul>
      )}
    </div>
  )
}
