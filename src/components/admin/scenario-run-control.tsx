'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { useI18n } from '@/i18n'
import type { BlockedReason } from '@/reliability/blocked-reason'
import type { ReliabilityScenario, RunParameters } from '@/reliability/reliability-api'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { ScenarioRunConfig } from './scenario-run-config'

interface RunControlProps {
  scenario: ReliabilityScenario
  blocked: BlockedReason | null
  onOpen: (scenarioId: string) => void
  onRun: (scenarioId: string, params: RunParameters) => void
  titleRef: RefObject<HTMLHeadingElement | null>
}

export function RunControl({ scenario, blocked, onOpen, onRun, titleRef }: RunControlProps) {
  const { t } = useI18n()
  const name = useReliabilityText().scenarioText(scenario.id, 'name')
  const [isConfiguring, setIsConfiguring] = useState(false)
  const hasJustStarted = useRef(false)

  useEffect(() => {
    if (!hasJustStarted.current || blocked === null) return
    hasJustStarted.current = false
    titleRef.current?.focus({ preventScroll: true })
  }, [blocked, titleRef])

  const open = () => {
    onOpen(scenario.id)
    setIsConfiguring(true)
  }
  const start = (params: RunParameters) => {
    hasJustStarted.current = true
    setIsConfiguring(false)
    onRun(scenario.id, params)
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        className="btn btn-primary"
        disabled={blocked !== null}
        aria-describedby={blocked ? 'run-blocked' : undefined}
        onClick={open}
      >
        {t('reliability.run')}
        <span className="sr-only"> {name}</span>
      </button>
      {blocked && (
        <div id="run-blocked" className="text-sm">
          <p className="font-semibold text-ink">{t(`reliability.blocked.${blocked}`)}</p>
          <p className="break-words text-muted">{t(`reliability.blockedHelp.${blocked}`)}</p>
        </div>
      )}
      {isConfiguring && (
        <ScenarioRunConfig
          scenario={scenario}
          blocked={blocked}
          onStart={start}
          onClose={() => setIsConfiguring(false)}
        />
      )}
    </div>
  )
}
