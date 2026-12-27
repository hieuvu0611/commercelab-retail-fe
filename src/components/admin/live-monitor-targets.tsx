'use client'

import { useI18n, type MessageKey } from '@/i18n'
import {
  concludeService,
  isOverLimit,
  JUDGED_METRICS,
  type JudgedMetric,
} from '@/reliability/live-evaluation'
import type {
  LiveDependency,
  LiveLimits,
  LiveService,
  LiveStatus,
} from '@/reliability/reliability-api'
import type { Unit } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { Chip, type Tone } from './reliability-chip'
import { STACKED_TABLE } from './reliability-table'

export const METRIC_HEADS: Record<JudgedMetric, { label: MessageKey; unit: Unit }> = {
  errorRatePct: { label: 'reliability.live.short.errorRate', unit: 'percent' },
  p95Ms: { label: 'reliability.live.short.p95', unit: 'ms' },
  outboxOldestSeconds: { label: 'reliability.live.short.outboxOldest', unit: 's' },
}
const UNLIMITED_METRICS = [
  { metric: 'outboxPending', label: 'reliability.live.short.outboxPending' },
  { metric: 'rps', label: 'reliability.live.rps' },
] as const
const STATUS_TONES: Record<LiveStatus, Tone> = { UP: 'good', DOWN: 'bad', UNKNOWN: 'idle' }
const CONCLUSION_CLASSES = {
  ok: 'text-success',
  over: 'text-error',
  down: 'text-error',
  unknown: 'text-muted',
  quiet: 'text-muted',
}

function Conclusion({ service, limits }: { service: LiveService; limits: LiveLimits }) {
  const { t } = useI18n()
  const conclusion = concludeService(service, limits)
  const names =
    conclusion.kind === 'over'
      ? conclusion.metrics.map((metric) => t(METRIC_HEADS[metric].label)).join(', ')
      : ''
  return (
    <span className={CONCLUSION_CLASSES[conclusion.kind]}>
      {t(`reliability.live.conclusion.${conclusion.kind}`, { names })}
    </span>
  )
}

function ServiceRow({ service, limits }: { service: LiveService; limits: LiveLimits }) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const maximum = (metric: JudgedMetric) =>
    t('reliability.live.max', { amount: text.amount(limits[metric], METRIC_HEADS[metric].unit) })
  return (
    <tr className={STACKED_TABLE.row}>
      <th scope="row" className={STACKED_TABLE.rowHead}>
        {text.partName(service.id)}
        <span className="block text-sm font-normal text-muted">{text.partRole(service.id)}</span>
      </th>
      <td data-label={t('reliability.live.conclusion')} className={STACKED_TABLE.cell}>
        <Conclusion service={service} limits={limits} />
      </td>
      {JUDGED_METRICS.map((metric) => {
        const value = service[metric]
        const isOver = isOverLimit(service, metric, limits)
        return (
          <td
            key={metric}
            data-label={`${t(METRIC_HEADS[metric].label)}, ${maximum(metric)}`}
            className={STACKED_TABLE.cell}
          >
            <span className={isOver ? 'font-bold text-error' : ''}>
              {value === null
                ? t('reliability.live.noValue')
                : text.amount(value, METRIC_HEADS[metric].unit)}
              {isOver && <span className="sr-only">, {t('reliability.live.overLimit')}</span>}
            </span>
          </td>
        )
      })}
      {UNLIMITED_METRICS.map(({ metric, label }) => {
        const value = service[metric]
        return (
          <td key={metric} data-label={t(label)} className={STACKED_TABLE.cell}>
            <span>{value === null ? t('reliability.live.noValue') : text.number(value)}</span>
          </td>
        )
      })}
    </tr>
  )
}

export function LiveServices({
  services,
  limits,
}: {
  services: LiveService[]
  limits: LiveLimits
}) {
  const { t } = useI18n()
  const text = useReliabilityText()
  return (
    <div className="@container">
      <table className={STACKED_TABLE.table}>
        <caption className="sr-only">{t('reliability.live.services')}</caption>
        <thead className={STACKED_TABLE.head}>
          <tr>
            <th scope="col" className={STACKED_TABLE.headCell}>
              {t('reliability.live.service')}
            </th>
            <th scope="col" className={`${STACKED_TABLE.headCell} @2xl:w-[24%]`}>
              {t('reliability.live.conclusion')}
            </th>
            {JUDGED_METRICS.map((metric) => (
              <th key={metric} scope="col" className={STACKED_TABLE.headCell}>
                {t(METRIC_HEADS[metric].label)}
                <span className="block font-normal">
                  {t('reliability.live.max', {
                    amount: text.amount(limits[metric], METRIC_HEADS[metric].unit),
                  })}
                </span>
              </th>
            ))}
            {UNLIMITED_METRICS.map(({ metric, label }) => (
              <th key={metric} scope="col" className={STACKED_TABLE.headCell}>
                {t(label)}
                <span className="block font-normal">{t('reliability.live.noLimit')}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={STACKED_TABLE.body}>
          {services.map((service) => (
            <ServiceRow key={service.id} service={service} limits={limits} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function LiveDependencies({ dependencies }: { dependencies: LiveDependency[] }) {
  const { t } = useI18n()
  const text = useReliabilityText()
  return (
    <div>
      <h3 className="text-lg">{t('reliability.live.dependencies')}</h3>
      <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-x-8">
        {dependencies.map((dependency) => (
          <li
            key={dependency.id}
            aria-label={text.partName(dependency.id)}
            className="flex items-center justify-between gap-3 border-b border-rule py-3"
          >
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{text.partName(dependency.id)}</span>
              <span className="block text-sm text-muted">{text.partRole(dependency.id)}</span>
            </span>
            <Chip tone={STATUS_TONES[dependency.status]}>
              {t(`reliability.live.status.${dependency.status}`)}
            </Chip>
          </li>
        ))}
      </ul>
    </div>
  )
}
