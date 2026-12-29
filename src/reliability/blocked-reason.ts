import type { ReliabilityScenario, RunnerState } from './reliability-api'
import { isActive } from './run-evaluation'

export type BlockedReason =
  | 'checking'
  | 'unreachable'
  | 'disabled'
  | 'offline'
  | 'kubernetes'
  | 'unsupported'
  | 'running'
  | 'busy'

export function capabilityReason(
  scenario: ReliabilityScenario,
  runner: RunnerState
): 'kubernetes' | 'unsupported' | null {
  if (runner.capabilities.includes(scenario.id)) return null
  return scenario.requiresKubernetes ? 'kubernetes' : 'unsupported'
}

export function blockedReason(
  scenario: ReliabilityScenario,
  runner: RunnerState | undefined,
  isBusy: boolean,
  isUnreachable = false
): BlockedReason | null {
  if (!runner) return isUnreachable ? 'unreachable' : 'checking'
  if (!runner.enabled) return 'disabled'
  if (!runner.online) return 'offline'
  const missing = capabilityReason(scenario, runner)
  if (missing) return missing
  if (isActive(scenario)) return 'running'
  return isBusy ? 'busy' : null
}
