'use client'

import type { ReactNode, RefObject } from 'react'
import { useI18n, type MessageKey } from '@/i18n'
import type { BlockedReason } from '@/reliability/blocked-reason'
import type { ReliabilityScenario, RunParameters } from '@/reliability/reliability-api'
import { criteriaOf, missingCount, verdictOf, type Verdict } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { VerdictChip } from './reliability-chip'
import { ScenarioCriteria } from './scenario-criteria'
import { ScenarioImpact } from './scenario-impact'
import { RunControl } from './scenario-run-control'
import { ScenarioRunDetails } from './scenario-run-details'
import { ScenarioRunSettings } from './scenario-run-settings'

function nextStep(verdict: Verdict, scenario: ReliabilityScenario): MessageKey {
  if (verdict === 'NOT_RUN' && scenario.requiresKubernetes) return 'reliability.next.kubernetes'
  return `reliability.next.${verdict}`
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
  blocked: BlockedReason | null
  onOpen: (scenarioId: string) => void
  onRun: (scenarioId: string, params: RunParameters) => void
  onBack: () => void
  titleRef: RefObject<HTMLHeadingElement | null>
}

export function ScenarioDetail({
  scenario,
  blocked,
  onOpen,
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
        <p className="max-w-[70ch]">{text.scenarioText(scenario.id, 'description')}</p>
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
          onOpen={onOpen}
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
      {latest?.params && Object.keys(latest.params).length > 0 && (
        <section aria-labelledby="scenario-settings">
          <h3 id="scenario-settings" className="mb-2 text-lg">
            {t('reliability.lastSettings')}
          </h3>
          <ScenarioRunSettings params={latest.params} />
        </section>
      )}
      <section aria-labelledby="scenario-results">
        <h3 id="scenario-results" className="mb-2 text-lg">
          {t('reliability.results')}
        </h3>
        <ScenarioCriteria criteria={criteria} />
      </section>
      <ScenarioRunDetails key={`${scenario.id}-details`} runs={scenario.runs} />
      <ScenarioGuide scenario={scenario} />
    </div>
  )
}
