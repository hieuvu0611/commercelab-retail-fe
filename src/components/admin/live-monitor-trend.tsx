'use client'

import { useI18n, type MessageKey } from '@/i18n'
import type { LiveSnapshot } from '@/reliability/reliability-api'
import { formatMetric, trendPath } from './live-monitor-format'

const WIDTH = 300
const HEIGHT = 60
const PADDING = 3

function Sparkline({ label, values }: { label: MessageKey; values: (number | null)[] }) {
  const { t } = useI18n()
  const measured = values.filter((value) => value !== null)
  const summary = t('reliability.live.trendSummary', {
    latest: formatMetric(values.at(-1) ?? null),
    max: formatMetric(measured.length ? Math.max(...measured) : null),
  })
  if (measured.length === 0) {
    return (
      <figure className="min-w-0 bg-paper-2 px-4 py-3">
        <figcaption className="text-sm text-muted">{t(label)}</figcaption>
        <p className="mt-2 flex h-16 items-center text-sm text-muted">
          {t('reliability.live.noTraffic')}
        </p>
      </figure>
    )
  }
  return (
    <figure className="min-w-0 bg-paper-2 px-4 py-3">
      <figcaption className="text-sm text-muted">
        {t(label)} · <span className="text-ink">{summary}</span>
      </figcaption>
      <svg
        role="img"
        aria-label={`${t(label)}: ${summary}`}
        viewBox={`${-PADDING} ${-PADDING} ${WIDTH + 2 * PADDING} ${HEIGHT + 2 * PADDING}`}
        preserveAspectRatio="none"
        className="mt-2 h-16 w-full text-ink"
      >
        <path
          d={trendPath(values, WIDTH, HEIGHT)}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </figure>
  )
}

export function LiveTrend({ series }: { series: LiveSnapshot['series'] }) {
  const { t } = useI18n()
  return (
    <div>
      <h3 className="font-label text-lg text-ink">{t('reliability.live.gatewayTrend')}</h3>
      <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Sparkline
          label="reliability.live.errorRate"
          values={series.map((point) => point.errorRatePct)}
        />
        <Sparkline label="reliability.live.p95" values={series.map((point) => point.p95Ms)} />
      </div>
    </div>
  )
}
