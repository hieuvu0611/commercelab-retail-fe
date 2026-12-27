'use client'

import { useI18n } from '@/i18n'
import { compareToLimit, type Criterion } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { Chip } from './reliability-chip'
import { STACKED_TABLE } from './reliability-table'

function LimitMeter({ criterion }: { criterion: Criterion }) {
  const text = useReliabilityText()
  const comparison = criterion.measured
    ? compareToLimit(criterion.expected, criterion.measured.actual)
    : null
  if (!comparison) return null
  const percent = (share: number) => `${share * 100}%`
  return (
    <>
      <span aria-hidden className="relative my-2 block h-2 max-w-56 rounded bg-paper-3">
        <span
          className={`block h-full rounded ${criterion.measured?.passed ? 'bg-success' : 'bg-error'}`}
          style={{ width: percent(comparison.fill) }}
        />
        <span
          className="absolute -inset-y-1 w-0.5 bg-ink"
          style={{ left: percent(comparison.mark) }}
        />
      </span>
      <span className="block text-sm text-muted">{text.comparison(comparison)}</span>
    </>
  )
}

function CriterionRow({ criterion }: { criterion: Criterion }) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const { name, expected, measured } = criterion
  return (
    <tr className={STACKED_TABLE.row}>
      <th scope="row" className={`${STACKED_TABLE.rowHead} @2xl:w-[38%]`}>
        {text.checkText(name, 'label')}
        <p className="mt-1 text-sm font-normal text-muted">{text.checkText(name, 'meaning')}</p>
        {measured?.passed === false && (
          <p className="mt-1 text-sm font-normal text-error">{text.checkText(name, 'fail')}</p>
        )}
      </th>
      <td data-label={t('reliability.expected')} className={STACKED_TABLE.cell}>
        <span>{text.requirement(name, expected)}</span>
      </td>
      <td data-label={t('reliability.actual')} className={STACKED_TABLE.cell}>
        <span className="min-w-0">
          <span className="break-words font-semibold text-ink">
            {measured ? text.measurement(measured.actual) : t('reliability.noMeasurement')}
          </span>
          <LimitMeter criterion={criterion} />
        </span>
      </td>
      <td data-label={t('reliability.outcome')} className={STACKED_TABLE.cell}>
        <span>
          {measured ? (
            <Chip tone={measured.passed ? 'good' : 'bad'}>
              {t(measured.passed ? 'reliability.status.PASSED' : 'reliability.status.FAILED')}
            </Chip>
          ) : (
            <Chip tone="idle">{t('reliability.checkMissing')}</Chip>
          )}
        </span>
      </td>
    </tr>
  )
}

export function ScenarioCriteria({ criteria }: { criteria: Criterion[] }) {
  const { t } = useI18n()
  if (criteria.length === 0)
    return (
      <p className="rounded-control bg-paper-2 px-4 py-3 text-ink">{t('reliability.noCriteria')}</p>
    )
  return (
    <div className="@container">
      <table className={STACKED_TABLE.table}>
        <caption className="sr-only">{t('reliability.checks')}</caption>
        <thead className={STACKED_TABLE.head}>
          <tr>
            {(['check', 'expected', 'actual', 'outcome'] as const).map((column) => (
              <th key={column} scope="col" className={STACKED_TABLE.headCell}>
                {t(`reliability.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={STACKED_TABLE.body}>
          {criteria.map((criterion) => (
            <CriterionRow key={criterion.name} criterion={criterion} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
