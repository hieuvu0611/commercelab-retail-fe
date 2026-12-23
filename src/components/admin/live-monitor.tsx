'use client'

import { useQuery } from '@tanstack/react-query'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import { getLive, liveKey, type LiveSnapshot } from '@/reliability/reliability-api'
import { overallState, type OverallState } from './live-monitor-format'
import { LiveIncidents } from './live-monitor-incidents'
import { StaleNotice } from './live-monitor-stale'
import { LiveDependencies, LiveServices } from './live-monitor-targets'
import { LiveTrend } from './live-monitor-trend'

const LIVE_POLL_MS = 2000

const OVERALL_STYLES: Record<OverallState, { symbol: string; classes: string }> = {
  HEALTHY: { symbol: '●', classes: 'border-success text-success' },
  DEGRADED: { symbol: '▲', classes: 'border-amber-800 text-amber-800' },
  DOWN: { symbol: '✗', classes: 'border-error text-error' },
  UNKNOWN: { symbol: '?', classes: 'border-rule-2 text-muted' },
}

function OverallBadge({ snapshot, isStale }: { snapshot: LiveSnapshot; isStale: boolean }) {
  const { t } = useI18n()
  const state = overallState(snapshot)
  const style = OVERALL_STYLES[state]
  return (
    <p role="status" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">
        {t(isStale ? 'reliability.live.lastKnown' : 'reliability.live.overall')}
      </span>
      <span className={`font-label rounded border-2 px-3 py-1 ${style.classes}`}>
        <span aria-hidden="true">{style.symbol} </span>
        <span>{t(`reliability.live.overall.${state}` as MessageKey)}</span>
      </span>
    </p>
  )
}

function LiveContent() {
  const { t } = useI18n()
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
    <>
      {live.isError && (
        <StaleNotice message="reliability.live.stale" updatedAt={live.dataUpdatedAt} />
      )}
      <OverallBadge snapshot={live.data} isStale={live.isError} />
      <LiveServices services={live.data.services} />
      <LiveDependencies dependencies={live.data.dependencies} />
      <LiveTrend series={live.data.series} />
      <LiveIncidents incidents={live.data.incidents} now={live.data.generatedAt} />
    </>
  )
}

export function LiveMonitor() {
  const { t } = useI18n()
  return (
    <section aria-labelledby="live-monitor" className="mt-6 flex flex-col gap-5">
      <h2 id="live-monitor" className="text-xl">
        {t('reliability.live.title')}
      </h2>
      <LiveContent />
    </section>
  )
}
