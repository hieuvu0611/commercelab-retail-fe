import type { ReliabilityRun, ReliabilityScenario, RunCheck, RunStatus } from './reliability-api'

export type Verdict = RunStatus | 'PARTIAL' | 'NOT_RUN' | 'UNWRITTEN'

export const VERDICT_ORDER: Verdict[] = [
  'FAILED',
  'ERROR',
  'RUNNING',
  'QUEUED',
  'NOT_RUN',
  'UNWRITTEN',
  'PARTIAL',
  'PASSED',
]

export type Unit = 'percent' | 'ms' | 's' | 'rps'

export interface Limit {
  kind: 'max' | 'min'
  value: number
  unit: Unit
}

export interface Criterion {
  name: string
  expected: string
  measured: RunCheck | null
}

export interface Comparison {
  kind: 'zero' | 'within' | 'over' | 'times' | 'minTimes' | 'below'
  value: number
  fill: number
  mark: number
}

const UNITS: Record<string, Unit> = { '%': 'percent', ms: 'ms', s: 's', rps: 'rps' }
const LIMIT_PATTERN = /^(<=|>=) (\d+(?:\.\d+)?) ?(%|ms|s|rps)$/
const MEASURE_PATTERN = /^(-?\d+(?:\.\d+)?) ?(%|ms|s|rps)$/
const LIMIT_HEADROOM = 1.25
const DOUBLE = 2

export function parseLimit(expected: string): Limit | null {
  const match = LIMIT_PATTERN.exec(expected)
  if (!match) return null
  return {
    kind: match[1] === '<=' ? 'max' : 'min',
    value: Number(match[2]),
    unit: UNITS[match[3]],
  }
}

export function parseMeasure(actual: string): { value: number; unit: Unit } | null {
  const match = MEASURE_PATTERN.exec(actual)
  return match ? { value: Number(match[1]), unit: UNITS[match[2]] } : null
}

function comparisonKind(limit: Limit, ratio: number): Comparison['kind'] {
  if (limit.kind === 'min') return ratio >= 1 ? 'minTimes' : 'below'
  if (ratio === 0) return 'zero'
  if (ratio <= 1) return 'within'
  return ratio < DOUBLE ? 'over' : 'times'
}

export function compareToLimit(expected: string, actual: string): Comparison | null {
  const limit = parseLimit(expected)
  const measure = parseMeasure(actual)
  if (!limit || !measure || limit.value === 0 || measure.value < 0) return null
  const ratio = measure.value / limit.value
  const kind = comparisonKind(limit, ratio)
  const shown = {
    zero: 0,
    within: ratio * 100,
    below: ratio * 100,
    over: (ratio - 1) * 100,
    times: ratio,
    minTimes: ratio,
  }[kind]
  const scale = Math.max(limit.value * LIMIT_HEADROOM, measure.value)
  return { kind, value: shown, fill: measure.value / scale, mark: limit.value / scale }
}

export function criteriaOf(scenario: ReliabilityScenario): Criterion[] {
  const measured = scenario.runs[0]?.checks ?? []
  const current = scenario.checks.map(({ name, expected }) => {
    const found = measured.find((check) => check.name === name) ?? null
    return { name, expected: found?.expected ?? expected, measured: found }
  })
  const retired = measured
    .filter((check) => !scenario.checks.some(({ name }) => name === check.name))
    .map((check) => ({ name: check.name, expected: check.expected, measured: check }))
  return [...current, ...retired]
}

export const missingCount = (criteria: Criterion[]): number =>
  criteria.filter((criterion) => criterion.measured === null).length

export function verdictOf(scenario: ReliabilityScenario): Verdict {
  const latest: ReliabilityRun | undefined = scenario.runs[0]
  if (!latest) return scenario.checks.length === 0 ? 'UNWRITTEN' : 'NOT_RUN'
  if (latest.status === 'PASSED' && missingCount(criteriaOf(scenario)) > 0) return 'PARTIAL'
  return latest.status
}

export const isActive = (scenario: ReliabilityScenario): boolean =>
  ['QUEUED', 'RUNNING'].includes(verdictOf(scenario))

export function defaultScenario(scenarios: ReliabilityScenario[]): ReliabilityScenario | undefined {
  return (
    scenarios.find((scenario) => ['FAILED', 'ERROR'].includes(verdictOf(scenario))) ?? scenarios[0]
  )
}
