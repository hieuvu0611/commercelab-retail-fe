'use client'

import { useI18n } from '@/i18n'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { Chip, type Tone } from './reliability-chip'

type ImpactLevel = 'none' | 'slows' | 'breaks'

const HARMLESS = new Set(['forged-tokens', 'oversized-body'])
const INTERRUPTING = new Set([
  'memory-exhaustion',
  'cpu-saturation',
  'redeploy-under-pressure',
  'graceful-shutdown',
  'cold-start',
  'service-kill',
  'process-crash-loop',
  'database-outage',
  'redis-outage',
  'broker-outage',
  'mongo-outage',
  'search-outage',
  'payment-outage',
  'inventory-outage',
  'error-burst',
])
const TONES: Record<ImpactLevel, Tone> = { none: 'good', slows: 'idle', breaks: 'warn' }

function impactLevel(scenarioId: string): ImpactLevel {
  if (INTERRUPTING.has(scenarioId)) return 'breaks'
  return HARMLESS.has(scenarioId) ? 'none' : 'slows'
}

export function ScenarioImpact({ scenarioId }: { scenarioId: string }) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const level = impactLevel(scenarioId)
  return (
    <p>
      <Chip tone={TONES[level]}>{t(`reliability.impact.${level}`)}</Chip>{' '}
      {text.scenarioText(scenarioId, 'impact')}
    </p>
  )
}
