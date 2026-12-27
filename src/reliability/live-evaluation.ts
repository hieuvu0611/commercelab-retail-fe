import type { LiveLimits, LiveService, LiveSnapshot } from './reliability-api'

export const JUDGED_METRICS = ['errorRatePct', 'p95Ms', 'outboxOldestSeconds'] as const
export type JudgedMetric = (typeof JUDGED_METRICS)[number]

export type ServiceConclusion =
  | { kind: 'down' | 'unknown' | 'quiet' | 'ok' }
  | { kind: 'over'; metrics: JudgedMetric[] }

export function hasEnoughTraffic(service: LiveService, limits: LiveLimits): boolean {
  return service.windowRequests !== null && service.windowRequests >= limits.minRequests
}

export function isOverLimit(
  service: LiveService,
  metric: JudgedMetric,
  limits: LiveLimits
): boolean {
  const value = service[metric]
  if (value === null || value <= limits[metric]) return false
  return metric === 'outboxOldestSeconds' || hasEnoughTraffic(service, limits)
}

export function concludeService(service: LiveService, limits: LiveLimits): ServiceConclusion {
  if (service.status === 'DOWN') return { kind: 'down' }
  if (service.status === 'UNKNOWN') return { kind: 'unknown' }
  const metrics = JUDGED_METRICS.filter((metric) => isOverLimit(service, metric, limits))
  if (metrics.length > 0) return { kind: 'over', metrics }
  return { kind: hasEnoughTraffic(service, limits) ? 'ok' : 'quiet' }
}

export function affectedTargets({ services, dependencies, incidents }: LiveSnapshot): string[] {
  const down = [...services, ...dependencies].filter((target) => target.status === 'DOWN')
  if (down.length > 0) return down.map((target) => target.id)
  const open = incidents.filter((incident) => incident.resolvedAt === null)
  return [...new Set(open.map((incident) => incident.target))]
}
