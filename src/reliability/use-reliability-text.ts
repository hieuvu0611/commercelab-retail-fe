import { useMemo } from 'react'
import { en, useI18n, type MessageKey } from '@/i18n'
import type { NumberParameterName, RunParameters } from './reliability-api'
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
const INSTANCE_METRIC = /^(.+)@(.+)\.(cpuCores|memoryPct)$/
const PEAK_FACTORS: Record<string, number> = { 'step-load': 4, spike: 10, breakpoint: 32 }
const PHASES = 3
const SECONDS_PER_MINUTE = 60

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

    const metricLabel = (name: string) => {
      const instance = INSTANCE_METRIC.exec(name)
      if (!instance) return lookup(`reliability.metric.${name}`, name)
      const [, service, address, metric] = instance
      return t(`reliability.metric.instance.${metric as 'cpuCores' | 'memoryPct'}`, {
        name: partName(service),
        instance: address,
      })
    }

    const serviceNames = (services: string[]) =>
      new Intl.ListFormat(locale).format(services.map(partName))

    const paramValue = (name: NumberParameterName, value: number) =>
      t(`reliability.param.${name}.value`, { value: number(value) })

    const runSettings = ({ services, ...numbers }: RunParameters): [string, string][] => [
      ...(services
        ? [[t('reliability.param.services'), serviceNames(services)] satisfies [string, string]]
        : []),
      ...(Object.entries(numbers) as [NumberParameterName, number][]).map(
        ([name, value]): [string, string] => [
          t(`reliability.param.${name}.label`),
          paramValue(name, value),
        ]
      ),
    ]

    const runSummary = (id: string, { services = [], ...numbers }: RunParameters) => {
      const key = `reliability.config.summary.${id}`
      if (!hasMessage(key)) return null
      const { rps = 0, durationSeconds = 0 } = numbers
      return t(key, {
        ...numbers,
        services: serviceNames(services),
        peak: rps * (PEAK_FACTORS[id] ?? 1),
        phase: number(durationSeconds / PHASES),
        minutes: Math.floor(durationSeconds / SECONDS_PER_MINUTE),
      })
    }

    return {
      number,
      paramValue,
      runSettings,
      runSummary,
      amount,
      requirement,
      measurement,
      checkText: (name: string, field: CheckField) =>
        lookup(`reliability.check.${name}.${field}`, field === 'label' ? name : ''),
      comparison: ({ kind, value }: Comparison) =>
        t(`reliability.compare.${kind}`, { value: number(value) }),
      metricLabel,
      metricValue: (name: string, value: number) => {
        if (value < 0 && name.endsWith('Seconds')) return t('reliability.never')
        return name.endsWith('.cpuCores') ? value.toLocaleString(locale) : number(value)
      },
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
