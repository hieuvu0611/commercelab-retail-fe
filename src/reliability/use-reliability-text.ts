import { useMemo } from 'react'
import { en, useI18n, type MessageKey } from '@/i18n'
import { parseLimit, parseMeasure, type Comparison, type Unit } from './run-evaluation'

type CheckField = 'label' | 'meaning' | 'fail'

const PHRASES: Record<string, MessageKey> = {
  never: 'reliability.never',
  'same process': 'reliability.actual.sameProcess',
  restarted: 'reliability.actual.newProcess',
  'still the old process': 'reliability.actual.oldProcess',
  'not observed': 'reliability.actual.notObserved',
  'exit 0': 'reliability.actual.exitOk',
  failed: 'reliability.actual.failed',
  'not drained': 'reliability.actual.notDrained',
  identical: 'reliability.actual.identical',
}
const DRAINED = /^drained in (\d+(?:\.\d+)?) s$/
const OF_TOTAL = /^(\d+) of (\d+)$/
const ROWS = /^(\d+) rows$/
const SINGLE_AMOUNT = /^\[(\d+)\]$/
const TEXT_LIST = /^\['.+'\]$/

const REPLICA_SUFFIX = ' replica'

const hasMessage = (key: string): key is MessageKey => key in en

export function useReliabilityText() {
  const { t, locale } = useI18n()

  return useMemo(() => {
    const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
    const number = (value: number) => formatter.format(value)
    const amount = (value: number, unit: Unit) =>
      t(`reliability.unit.${unit}`, { value: number(value) })
    const lookup = (key: string, fallback: string) => (hasMessage(key) ? t(key) : fallback)

    const partName = (id: string): string =>
      id.endsWith(REPLICA_SUFFIX)
        ? t('reliability.live.oneInstance', { name: partName(id.slice(0, -REPLICA_SUFFIX.length)) })
        : lookup(`reliability.part.${id}.name`, id)

    const requirement = (name: string, expected: string) => {
      const limit = parseLimit(expected)
      if (limit)
        return t(`reliability.limit.${limit.kind}`, { amount: amount(limit.value, limit.unit) })
      return lookup(`reliability.check.${name}.need`, expected)
    }

    const measurement = (actual: string) => {
      if (actual in PHRASES) return t(PHRASES[actual])
      const measure = parseMeasure(actual)
      if (measure) return amount(measure.value, measure.unit)
      const drained = DRAINED.exec(actual)
      if (drained) return t('reliability.actual.drained', { value: number(Number(drained[1])) })
      const ofTotal = OF_TOTAL.exec(actual)
      if (ofTotal) return t('reliability.actual.ofTotal', { value: ofTotal[1], total: ofTotal[2] })
      const rows = ROWS.exec(actual)
      if (rows) return t('reliability.unit.rows', { value: number(Number(rows[1])) })
      const single = SINGLE_AMOUNT.exec(actual)
      if (single) return number(Number(single[1]))
      return TEXT_LIST.test(actual) ? actual.slice(2, -2).split("', '").join(', ') : actual
    }

    return {
      number,
      amount,
      requirement,
      measurement,
      checkText: (name: string, field: CheckField) =>
        lookup(`reliability.check.${name}.${field}`, field === 'label' ? name : ''),
      comparison: ({ kind, value }: Comparison) =>
        t(`reliability.compare.${kind}`, { value: number(value) }),
      metricLabel: (name: string) => lookup(`reliability.metric.${name}`, name),
      metricValue: (name: string, value: number) =>
        value < 0 && name.endsWith('Seconds') ? t('reliability.never') : number(value),
      partName,
      partRole: (id: string) => lookup(`reliability.part.${id}.does`, ''),
      scenarioText: (id: string, field: 'name' | 'description' | 'why' | 'impact') =>
        lookup(`reliability.scenario.${id}.${field}`, field === 'name' ? id : ''),
      scenarioSteps: (id: string) =>
        [1, 2, 3]
          .map((step) => `reliability.scenario.${id}.step${step}`)
          .filter(hasMessage)
          .map((key) => t(key)),
    }
  }, [t, locale])
}
