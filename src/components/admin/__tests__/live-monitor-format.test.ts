import type { LiveSnapshot } from '@/reliability/reliability-api'
import {
  formatDuration,
  formatMetric,
  overallState,
  sortIncidents,
  trendPath,
} from '../live-monitor-format'

const since = '2026-12-23T10:00:00Z'
const service = (status: 'UP' | 'DOWN' | 'UNKNOWN') => ({
  id: status,
  status,
  since,
  rps: null,
  errorRatePct: null,
  p95Ms: null,
  outboxPending: null,
  outboxOldestSeconds: null,
})
const snapshot = (patch: Partial<LiveSnapshot>): LiveSnapshot => ({
  generatedAt: since,
  intervalSeconds: 2,
  services: [service('UP')],
  dependencies: [],
  series: [],
  incidents: [],
  ...patch,
})
const incident = (id: string, resolvedAt: string | null) => ({
  id,
  kind: 'DOWN' as const,
  target: 'redis',
  startedAt: since,
  resolvedAt,
})

it('ranks down over degraded over unknown over healthy', () => {
  const open = [incident('1', null)]
  const down = [{ id: 'redis', status: 'DOWN' as const, since }]

  expect(overallState(snapshot({ dependencies: down, incidents: open }))).toBe('DOWN')
  expect(overallState(snapshot({ services: [service('UNKNOWN')], incidents: open }))).toBe(
    'DEGRADED'
  )
  expect(overallState(snapshot({ services: [service('UP'), service('UNKNOWN')] }))).toBe('UNKNOWN')
  expect(overallState(snapshot({ services: [] }))).toBe('UNKNOWN')
  expect(overallState(snapshot({ incidents: [incident('1', since)] }))).toBe('HEALTHY')
})

it('shows a dash for null and keeps a real zero', () => {
  expect(formatMetric(null)).toBe('—')
  expect(formatMetric(0)).toBe('0')
  expect(formatMetric(1.234)).toBe('1.23')
})

it('formats durations and never goes negative', () => {
  expect(formatDuration(-5000)).toBe('0s')
  expect(formatDuration(65_000)).toBe('1m 5s')
  expect(formatDuration(3_660_000)).toBe('1h 1m')
})

it('puts open incidents first without reordering the groups or mutating', () => {
  const input = [incident('a', since), incident('b', null), incident('c', since)]

  expect(sortIncidents(input).map((item) => item.id)).toEqual(['b', 'a', 'c'])
  expect(input.map((item) => item.id)).toEqual(['a', 'b', 'c'])
})

it('breaks the trend line at missing points', () => {
  expect(trendPath([0, 10, null, 5], 100, 40)).toBe('M0 40 L33.33 0 M100 20 h0')
  expect(trendPath([0, 0], 100, 40)).toBe('M0 40 L100 40')
  expect(trendPath([], 100, 40)).toBe('')
})
