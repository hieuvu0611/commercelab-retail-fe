import { backofficeApi } from '@/services/api/clients'

export type RunStatus = 'QUEUED' | 'RUNNING' | 'PASSED' | 'FAILED' | 'ERROR'
export type ScenarioCategory = 'LOAD' | 'CONSISTENCY' | 'DEPLOYMENT' | 'RESILIENCE'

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

export interface ReliabilityScenario {
  id: string
  category: ScenarioCategory
  critical: boolean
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
