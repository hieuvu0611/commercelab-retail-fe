'use client'

import { useI18n, type MessageKey } from '@/i18n'
import type { LiveSnapshot } from '@/reliability/reliability-api'
import type { Unit } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { trendPath } from './live-monitor-format'

const WIDTH = 600
const HEIGHT = 100
const LIMIT_HEADROOM = 1.2
const SECONDS_PER_MINUTE = 60

interface TrendChartProps {
  label: MessageKey
  unit: Unit
  limit: number
  values: (number | null)[]
  minutes: string
}

function TrendChart({ label, unit, limit, values, minutes }: TrendChartProps) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const measured = values.filter((value) => value !== null)
  if (measured.length === 0) {
    return (
      <figure className="min-w-0">
        <figcaption className="font-semibold text-ink">{t(label)}</figcaption>
        <p className="mt-2 flex h-28 items-center text-muted">{t('reliability.live.noTraffic')}</p>
      </figure>
    )
  }
  const latest = values.at(-1) ?? null
  const peak = Math.max(...measured)
  const top = Math.max(limit * LIMIT_HEADROOM, peak)
  const limitY = HEIGHT - (limit / top) * HEIGHT
  const shown = (value: number | null) =>
    value === null ? t('reliability.live.noValue') : text.amount(value, unit)
  const summary = `${t('reliability.live.trendSummary', { latest: shown(latest), max: shown(peak) })}, ${t('reliability.live.limit', { amount: text.amount(limit, unit) })}`
  const isOver = latest !== null && latest > limit
  return (
    <figure className="min-w-0">
      <figcaption>
        <span className="block font-semibold text-ink">{t(label)}</span>
        <span className="text-sm">{summary}</span>
      </figcaption>
      <svg
        role="img"
        aria-label={`${t(label)}: ${summary}`}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="mt-2 h-28 w-full border-b border-rule-2"
      >
        <path
          d={`M0 ${limitY}H${WIDTH}`}
          className="stroke-ink-2"
          strokeDasharray="5 4"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={trendPath(values, WIDTH, HEIGHT, top)}
          fill="none"
          className={isOver ? 'stroke-error' : 'stroke-accent'}
          strokeWidth={2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <p className="mt-1 flex flex-wrap justify-between gap-x-3 text-sm text-muted">
        <span>{t('reliability.live.trendRange', { minutes })}</span>
        <span>{t('reliability.live.trendLimit')}</span>
        <span>{t('reliability.live.now')}</span>
      </p>
    </figure>
  )
}

export function LiveTrend({
  series,
  limits,
  intervalSeconds,
}: Pick<LiveSnapshot, 'series' | 'limits' | 'intervalSeconds'>) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const minutes = text.number((series.length * intervalSeconds) / SECONDS_PER_MINUTE)
  return (
    <div>
      <h3 className="text-lg">{t('reliability.live.gatewayTrend')}</h3>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-8">
        <TrendChart
          label="reliability.live.errorRate"
          unit="percent"
          limit={limits.errorRatePct}
          values={series.map((point) => point.errorRatePct)}
          minutes={minutes}
        />
        <TrendChart
          label="reliability.live.p95"
          unit="ms"
          limit={limits.p95Ms}
          values={series.map((point) => point.p95Ms)}
          minutes={minutes}
        />
      </div>
    </div>
  )
}
