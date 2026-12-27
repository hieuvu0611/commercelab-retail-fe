import type { ReliabilityRun, ReliabilityScenario } from '../reliability-api'
import {
  compareToLimit,
  criteriaOf,
  defaultScenario,
  parseLimit,
  verdictOf,
} from '../run-evaluation'

const check = (name: string, passed = true) => ({
  name,
  expected: '<= 60 s',
  actual: '1 s',
  passed,
})
const run = (patch: Partial<ReliabilityRun> = {}): ReliabilityRun => ({
  runId: 'r1',
  status: 'PASSED',
  progress: 100,
  target: 'http://lab',
  startedAt: '2026-12-23T10:00:00Z',
  checks: [check('recovers')],
  ...patch,
})
const scenario = (patch: Partial<ReliabilityScenario> = {}): ReliabilityScenario => ({
  id: 'database-outage',
  category: 'RESILIENCE',
  critical: true,
  checks: [{ name: 'recovers', expected: '<= 60 s' }],
  runs: [run()],
  ...patch,
})

it.each([
  ['<= 1.0%', { kind: 'max', value: 1, unit: 'percent' }],
  ['<= 500 ms', { kind: 'max', value: 500, unit: 'ms' }],
  ['>= 10 rps', { kind: 'min', value: 10, unit: 'rps' }],
  ['0 failed', null],
])('reads the limit %s', (expected, limit) => {
  expect(parseLimit(expected)).toEqual(limit)
})

it.each([
  ['<= 500 ms', '0 ms', 'zero', 0],
  ['<= 500 ms', '16.1 ms', 'within', 3.22],
  ['<= 500 ms', '500 ms', 'within', 100],
  ['<= 500 ms', '749 ms', 'over', 49.8],
  ['<= 500 ms', '9700 ms', 'times', 19.4],
  ['>= 10 rps', '40 rps', 'minTimes', 4],
  ['>= 10 rps', '5 rps', 'below', 50],
])('compares %s with %s as %s', (expected, actual, kind, value) => {
  const comparison = compareToLimit(expected, actual)

  expect(comparison?.kind).toBe(kind)
  expect(comparison?.value).toBeCloseTo(value)
  expect(comparison?.fill).toBeLessThanOrEqual(1)
  expect(comparison?.mark).toBeLessThanOrEqual(1)
})

it('does not compare a run that never recovered', () => {
  expect(compareToLimit('<= 60 s', 'never')).toBeNull()
})

it('marks a pass as partial when a current criterion was not measured', () => {
  const checks = [
    { name: 'recovers', expected: '<= 60 s' },
    { name: 'healthyAfterwards', expected: '0 failed' },
  ]

  expect(verdictOf(scenario())).toBe('PASSED')
  expect(verdictOf(scenario({ checks }))).toBe('PARTIAL')
  expect(criteriaOf(scenario({ checks }))[1].measured).toBeNull()
})

it('separates tests that were not run from tests that are not written', () => {
  expect(verdictOf(scenario({ runs: [] }))).toBe('NOT_RUN')
  expect(verdictOf(scenario({ runs: [], checks: [] }))).toBe('UNWRITTEN')
})

it('keeps measurements the current criteria no longer list', () => {
  const criteria = criteriaOf(scenario({ runs: [run({ checks: [check('retired')] })] }))

  expect(criteria.map(({ name }) => name)).toEqual(['recovers', 'retired'])
})

it('opens the first failing test, or the first test when none fail', () => {
  const passing = scenario()
  const failing = scenario({ id: 'spike', runs: [run({ status: 'FAILED' })] })

  expect(defaultScenario([passing, failing])).toBe(failing)
  expect(defaultScenario([passing])).toBe(passing)
  expect(defaultScenario([])).toBeUndefined()
})
