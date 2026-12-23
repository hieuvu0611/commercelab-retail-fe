import type { LiveIncident, LiveSnapshot } from '@/reliability/reliability-api'

export type OverallState = 'HEALTHY' | 'DEGRADED' | 'DOWN' | 'UNKNOWN'

export const DASH = '—'

export function overallState({ services, dependencies, incidents }: LiveSnapshot): OverallState {
  const targets = [...services, ...dependencies]
  if (targets.some((target) => target.status === 'DOWN')) return 'DOWN'
  if (incidents.some((incident) => incident.resolvedAt === null)) return 'DEGRADED'
  if (services.length === 0 || targets.some((target) => target.status === 'UNKNOWN'))
    return 'UNKNOWN'
  return 'HEALTHY'
}

export function formatMetric(value: number | null): string {
  return value === null ? DASH : String(Math.round(value * 100) / 100)
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

export function sortIncidents(incidents: LiveIncident[]): LiveIncident[] {
  return [
    ...incidents.filter((incident) => incident.resolvedAt === null),
    ...incidents.filter((incident) => incident.resolvedAt !== null),
  ]
}

export function trendPath(values: (number | null)[], width: number, height: number): string {
  const max = Math.max(0, ...values.map((value) => value ?? 0))
  const step = values.length > 1 ? width / (values.length - 1) : 0
  const round = (value: number) => Math.round(value * 100) / 100
  const point = (value: number, index: number) =>
    `${round(index * step)} ${round(height - (max === 0 ? 0 : (value / max) * height))}`
  return values
    .map((value, index) => {
      if (value === null) return ''
      if (index > 0 && values[index - 1] !== null) return `L${point(value, index)}`
      const isIsolated = (values[index + 1] ?? null) === null
      return `M${point(value, index)}${isIsolated ? ' h0' : ''}`
    })
    .filter(Boolean)
    .join(' ')
}
