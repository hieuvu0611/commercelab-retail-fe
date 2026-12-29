import type { NumberParameter, RunParameters, ScenarioParameters } from './reliability-api'

export interface RunDraft {
  services: string[]
  numbers: Record<string, string>
}

export type NumberError = 'whole' | 'range'

const WHOLE_NUMBER = /^\d+$/

export function defaultDraft(parameters: ScenarioParameters | undefined): RunDraft {
  return {
    services: [...(parameters?.services?.defaults ?? [])],
    numbers: Object.fromEntries(
      (parameters?.numbers ?? []).map((number) => [number.name, String(number.default)])
    ),
  }
}

export function numberError({ min, max }: NumberParameter, raw: string): NumberError | null {
  const value = raw.trim()
  if (!WHOLE_NUMBER.test(value)) return 'whole'
  return Number(value) < min || Number(value) > max ? 'range' : null
}

export const lacksServices = (
  parameters: ScenarioParameters | undefined,
  draft: RunDraft
): boolean => Boolean(parameters?.services) && draft.services.length === 0

export function toRunParameters(
  parameters: ScenarioParameters | undefined,
  draft: RunDraft
): RunParameters | null {
  const numbers = parameters?.numbers ?? []
  if (lacksServices(parameters, draft)) return null
  if (numbers.some((number) => numberError(number, draft.numbers[number.name]) !== null))
    return null
  return {
    ...(parameters?.services ? { services: draft.services } : {}),
    ...Object.fromEntries(numbers.map(({ name }) => [name, Number(draft.numbers[name])])),
  }
}
