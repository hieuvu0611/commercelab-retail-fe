import { backofficeApi } from '@/services/api/clients'

export type RunStatus = 'QUEUED' | 'RUNNING' | 'PASSED' | 'FAILED' | 'ERROR'
export type ScenarioCategory =
  | 'LOAD'
  | 'CONSISTENCY'
  | 'RESOURCE'
  | 'DEPLOYMENT'
  | 'RESILIENCE'
  | 'DATA'
  | 'SECURITY'

export interface RunCheck {
  name: string
  expected: string
  actual: string
  passed: boolean
}

export interface ReliabilityRun {
  runId: string
  status: RunStatus
  progress: number
  target: string
  commitSha?: string
  note?: string
  metrics?: Record<string, number>
  checks?: RunCheck[]
  startedAt: string
}

export interface ScenarioCheck {
  name: string
  expected: string
}

export interface ReliabilityScenario {
  id: string
  category: ScenarioCategory
  critical: boolean
  requiresKubernetes?: boolean
  checks: ScenarioCheck[]
  runs: ReliabilityRun[]
}

export const reliabilityKey = ['reliability'] as const

export async function getReliability(): Promise<ReliabilityScenario[]> {
  const { data } = await backofficeApi.get<ReliabilityScenario[]>('/backoffice/reliability', {
    skipUnauthorizedHandler: true,
  })
  return data
}

export interface RunnerState {
  enabled: boolean
  online: boolean
  capabilities: string[]
}

export const runnerKey = ['reliability', 'runner'] as const

export async function getRunner(): Promise<RunnerState> {
  const { data } = await backofficeApi.get<RunnerState>('/backoffice/reliability/runner', {
    skipUnauthorizedHandler: true,
  })
  return data
}

export async function startRun(scenarioId: string): Promise<void> {
  await backofficeApi.post('/backoffice/reliability/runs', { scenarioId })
}

export type LiveStatus = 'UP' | 'DOWN' | 'UNKNOWN'
export type IncidentKind = 'DOWN' | 'RESTART' | 'ERRORS' | 'SLOW' | 'BACKLOG'

export interface LiveTraffic {
  rps: number | null
  errorRatePct: number | null
  p95Ms: number | null
}

export interface LiveDependency {
  id: string
  status: LiveStatus
  since: string
}

export interface LiveService extends LiveDependency, LiveTraffic {
  windowRequests: number | null
  outboxPending: number | null
  outboxOldestSeconds: number | null
}

export interface LiveIncident {
  id: string
  kind: IncidentKind
  target: string
  startedAt: string
  resolvedAt: string | null
}

export interface LiveLimits {
  errorRatePct: number
  p95Ms: number
  outboxOldestSeconds: number
  minRequests: number
  windowSeconds: number
}

export interface LiveSnapshot {
  generatedAt: string
  intervalSeconds: number
  limits: LiveLimits
  services: LiveService[]
  dependencies: LiveDependency[]
  series: (LiveTraffic & { at: string })[]
  incidents: LiveIncident[]
}

export const liveKey = ['reliability-live'] as const
const LIVE_TIMEOUT_MS = 4000

export async function getLive(): Promise<LiveSnapshot> {
  const { data } = await backofficeApi.get<LiveSnapshot>('/backoffice/reliability/live', {
    skipUnauthorizedHandler: true,
    timeout: LIVE_TIMEOUT_MS,
  })
  return data
}
