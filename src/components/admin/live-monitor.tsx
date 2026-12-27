'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { affectedTargets } from '@/reliability/live-evaluation'
import { getLive, liveKey, type LiveSnapshot } from '@/reliability/reliability-api'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { overallState, type OverallState } from './live-monitor-format'
import { LiveGlossary } from './live-monitor-glossary'
import { LiveIncidents } from './live-monitor-incidents'
import { StaleNotice } from './live-monitor-stale'
import { LiveDependencies, LiveServices } from './live-monitor-targets'
import { LiveTrend } from './live-monitor-trend'

const LIVE_POLL_MS = 2000
const DETAILS_ID = 'live-measurements'

const OVERALL_CLASSES: Record<OverallState, string> = {
  HEALTHY: 'bg-success-soft',
  DEGRADED: 'bg-warning-soft',
  DOWN: 'bg-error-soft',
  UNKNOWN: 'bg-paper-3',
}

function LiveSummary({ snapshot, isStale }: { snapshot: LiveSnapshot; isStale: boolean }) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const state = overallState(snapshot)
  const names = affectedTargets(snapshot).map(text.partName).join(', ')
  return (
    <div role="status" className="min-w-0">
      <p className="text-sm text-ink-2">
        {t(isStale ? 'reliability.live.lastKnown' : 'reliability.live.overall')}
      </p>
      <p className="text-lg font-bold text-ink">{t(`reliability.live.overall.${state}`)}</p>
      <p className="text-ink-2">{t(`reliability.live.summary.${state}`, { names })}</p>
    </div>
  )
}

function LiveDetails({ snapshot }: { snapshot: LiveSnapshot }) {
  return (
    <div id={DETAILS_ID} className="flex flex-col gap-8 pt-4">
      <LiveServices services={snapshot.services} limits={snapshot.limits} />
      <LiveTrend
        series={snapshot.series}
        limits={snapshot.limits}
        intervalSeconds={snapshot.intervalSeconds}
      />
      <LiveDependencies dependencies={snapshot.dependencies} />
      <LiveIncidents incidents={snapshot.incidents} now={snapshot.generatedAt} />
      <LiveGlossary limits={snapshot.limits} />
    </div>
  )
}

export function LiveMonitor() {
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(false)
  const live = useQuery({
    queryKey: liveKey,
    queryFn: getLive,
    refetchInterval: LIVE_POLL_MS,
    retry: false,
    networkMode: 'always',
  })

  if (!live.data)
    return live.isFetched ? (
      <FormAlert message={t('reliability.live.loadError')} />
    ) : (
      <p role="status" className="text-ink-2">
        {t('reliability.live.loading')}
      </p>
    )

  return (
    <section aria-label={t('reliability.live.title')} className="flex flex-col gap-4">
      {live.isError && (
        <StaleNotice message="reliability.live.stale" updatedAt={live.dataUpdatedAt} />
      )}
      <div
        className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-card p-4 ${OVERALL_CLASSES[overallState(live.data)]}`}
      >
        <LiveSummary snapshot={live.data} isStale={live.isError} />
        <button
          type="button"
          className="btn btn-secondary bg-paper"
          aria-expanded={isOpen}
          aria-controls={DETAILS_ID}
          onClick={() => setIsOpen((open) => !open)}
        >
          {t(isOpen ? 'reliability.live.hide' : 'reliability.live.show')}
        </button>
      </div>
      {isOpen && <LiveDetails snapshot={live.data} />}
    </section>
  )
}
