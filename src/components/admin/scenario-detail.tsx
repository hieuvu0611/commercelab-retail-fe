'use client'

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useI18n, type MessageKey } from '@/i18n'
import type { ReliabilityScenario } from '@/reliability/reliability-api'
import { criteriaOf, missingCount, verdictOf, type Verdict } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { FinanceModal } from './finance-modal'
import { VerdictChip } from './reliability-chip'
import { ScenarioCriteria } from './scenario-criteria'
import { ScenarioImpact } from './scenario-impact'
import { ScenarioRunDetails } from './scenario-run-details'

function nextStep(verdict: Verdict, scenario: ReliabilityScenario): MessageKey {
  if (verdict === 'NOT_RUN' && scenario.requiresKubernetes) return 'reliability.next.kubernetes'
  return `reliability.next.${verdict}`
}

function RunControl({
  scenario,
  blocked,
  onRun,
  titleRef,
}: {
  scenario: ReliabilityScenario
  blocked: MessageKey | null
  onRun: (scenarioId: string) => void
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const { t } = useI18n()
  const name = useReliabilityText().scenarioText(scenario.id, 'name')
  const [isConfirming, setIsConfirming] = useState(false)
  const hasJustStarted = useRef(false)

  useEffect(() => {
    if (!hasJustStarted.current || blocked === null) return
    hasJustStarted.current = false
    titleRef.current?.focus({ preventScroll: true })
  }, [blocked, titleRef])

  const confirm = () => {
    hasJustStarted.current = true
    setIsConfirming(false)
    onRun(scenario.id)
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn btn-primary"
        disabled={blocked !== null}
        aria-describedby={blocked ? 'run-blocked' : undefined}
        onClick={() => setIsConfirming(true)}
      >
        {t('reliability.run')}
        <span className="sr-only"> {name}</span>
      </button>
      {blocked && (
        <span id="run-blocked" className="text-sm text-muted">
          {t(blocked)}
        </span>
      )}
      {isConfirming && (
        <FinanceModal
          title={t('reliability.confirm.title', { name })}
          onClose={() => setIsConfirming(false)}
        >
          <div className="pt-4">
            <ScenarioImpact scenarioId={scenario.id} />
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary" onClick={confirm}>
                {t('reliability.confirm.start')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsConfirming(false)}
              >
                {t('reliability.confirm.cancel')}
              </button>
            </div>
          </div>
        </FinanceModal>
      )}
    </div>
  )
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-1 font-semibold text-ink">{title}</h4>
      {children}
    </div>
  )
}

function ScenarioGuide({ scenario }: { scenario: ReliabilityScenario }) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const steps = text.scenarioSteps(scenario.id)
  return (
    <div className="@container">
      <div className="grid gap-x-8 gap-y-5 @xl:grid-cols-2">
        <Fact title={t('reliability.guide.what')}>
          <p>{text.scenarioText(scenario.id, 'description')}</p>
        </Fact>
        <Fact title={t('reliability.guide.why')}>
          <p>{text.scenarioText(scenario.id, 'why')}</p>
        </Fact>
        <Fact title={t('reliability.guide.how')}>
          {steps.length > 0 ? (
            <ol className="list-decimal space-y-1 pl-5">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : (
            <p>{t('reliability.guide.unwritten')}</p>
          )}
        </Fact>
        <Fact title={t('reliability.guide.impact')}>
          <ScenarioImpact scenarioId={scenario.id} />
        </Fact>
      </div>
    </div>
  )
}

interface ScenarioDetailProps {
  scenario: ReliabilityScenario
  blocked: MessageKey | null
  onRun: (scenarioId: string) => void
  onBack: () => void
  titleRef: RefObject<HTMLHeadingElement | null>
}

export function ScenarioDetail({
  scenario,
  blocked,
  onRun,
  onBack,
  titleRef,
}: ScenarioDetailProps) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const verdict = verdictOf(scenario)
  const criteria = criteriaOf(scenario)
  const latest = scenario.runs[0]
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col items-start gap-3">
        <button type="button" className="btn btn-secondary @4xl:hidden" onClick={onBack}>
          {t('reliability.list.back')}
        </button>
        <h2 id="scenario-title" ref={titleRef} tabIndex={-1} className="scroll-mt-20 text-2xl">
          {text.scenarioText(scenario.id, 'name')}
        </h2>
        <p className="flex flex-wrap items-center gap-3">
          <VerdictChip verdict={verdict} />
          {scenario.critical && (
            <span className="text-sm text-muted">{t('reliability.critical')}</span>
          )}
        </p>
        <p className="font-semibold text-ink">{t(nextStep(verdict, scenario))}</p>
        {verdict === 'RUNNING' && (
          <progress
            className="w-full max-w-80 accent-accent"
            max={100}
            value={latest.progress}
            aria-label={t('reliability.progress')}
          />
        )}
        <RunControl
          key={scenario.id}
          scenario={scenario}
          blocked={blocked}
          onRun={onRun}
          titleRef={titleRef}
        />
      </header>
      {latest?.note && (
        <p className="break-words rounded-control bg-error-soft px-4 py-3 text-ink">
          {latest.note}
        </p>
      )}
      {verdict === 'PARTIAL' && (
        <p className="rounded-control bg-warning-soft px-4 py-3 text-ink">
          {t('reliability.partialNote', {
            missing: missingCount(criteria),
            total: criteria.length,
          })}
        </p>
      )}
      <ScenarioGuide scenario={scenario} />
      <section aria-labelledby="scenario-results">
        <h3 id="scenario-results" className="mb-2 text-lg">
          {t('reliability.results')}
        </h3>
        <ScenarioCriteria criteria={criteria} />
      </section>
      <ScenarioRunDetails key={`${scenario.id}-details`} runs={scenario.runs} />
    </div>
  )
}
