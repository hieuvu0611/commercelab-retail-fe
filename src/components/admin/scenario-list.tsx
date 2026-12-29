'use client'

import { useState, type KeyboardEvent } from 'react'
import { useI18n } from '@/i18n'
import { blockedReason, capabilityReason } from '@/reliability/blocked-reason'
import type {
  ReliabilityScenario,
  RunnerState,
  ScenarioCategory,
} from '@/reliability/reliability-api'
import { VERDICT_ORDER, verdictOf, type Verdict } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { VERDICT_TONES, type Tone } from './reliability-chip'

const CATEGORIES: ScenarioCategory[] = [
  'LOAD',
  'CONSISTENCY',
  'RESOURCE',
  'DEPLOYMENT',
  'RESILIENCE',
  'DATA',
  'SECURITY',
]
const TEXT_TONES: Record<Tone, string> = {
  good: 'text-success',
  bad: 'text-error',
  warn: 'text-warning',
  idle: 'text-muted',
}
const FIELD = 'flex flex-col gap-1 text-sm font-semibold text-ink'
const CONTROL = 'min-h-11 w-full text-base font-normal'
const ITEM_SELECTOR = 'button[data-scenario]'

const searchable = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>(ITEM_SELECTOR)]
  const index = items.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  event.preventDefault()
  items[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus()
}

interface ScenarioListProps {
  scenarios: ReliabilityScenario[]
  runner: RunnerState | undefined
  isBusy: boolean
  selectedId: string
  onSelect: (scenarioId: string) => void
}

export function ScenarioList({
  scenarios,
  runner,
  isBusy,
  selectedId,
  onSelect,
}: ScenarioListProps) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const [query, setQuery] = useState('')
  const [verdict, setVerdict] = useState<Verdict | ''>('')
  const [isCriticalOnly, setIsCriticalOnly] = useState(false)

  const [isRunnableOnly, setIsRunnableOnly] = useState(false)

  const canRun = (scenario: ReliabilityScenario) => blockedReason(scenario, runner, isBusy) === null
  const hasRunnable = scenarios.some(canRun)
  const missingFor = (scenario: ReliabilityScenario) =>
    runner?.enabled && runner.online ? capabilityReason(scenario, runner) : null

  const countOf = (option: Verdict) =>
    scenarios.filter((scenario) => verdictOf(scenario) === option).length
  const options = VERDICT_ORDER.filter((option) => option === verdict || countOf(option) > 0)
  const wanted = searchable(query.trim())
  const shown = scenarios.filter(
    (scenario) =>
      (!verdict || verdictOf(scenario) === verdict) &&
      (!isCriticalOnly || scenario.critical) &&
      (!isRunnableOnly || !hasRunnable || canRun(scenario)) &&
      searchable(
        `${text.scenarioText(scenario.id, 'name')} ${text.scenarioText(scenario.id, 'description')} ${scenario.id}`
      ).includes(wanted)
  )

  return (
    <>
      <div className="flex flex-col gap-3">
        <label className={FIELD}>
          {t('reliability.list.search')}
          <input
            type="search"
            name="scenario-search"
            autoComplete="off"
            className={CONTROL}
            placeholder={t('reliability.list.placeholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={FIELD}>
            {t('reliability.list.outcome')}
            <select
              name="scenario-outcome"
              className={CONTROL}
              value={verdict}
              onChange={(event) => setVerdict(event.target.value as Verdict | '')}
            >
              <option value="">{t('reliability.list.all', { count: scenarios.length })}</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {t('reliability.list.option', {
                    label: t(`reliability.status.${option}`),
                    count: countOf(option),
                  })}
                </option>
              ))}
            </select>
          </label>
          <label className={FIELD}>
            {t('reliability.list.importance')}
            <select
              name="scenario-importance"
              className={CONTROL}
              value={isCriticalOnly ? 'critical' : ''}
              onChange={(event) => setIsCriticalOnly(event.target.value === 'critical')}
            >
              <option value="">{t('reliability.list.everyImportance')}</option>
              <option value="critical">{t('reliability.critical')}</option>
            </select>
          </label>
        </div>
        {hasRunnable && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
            <input
              type="checkbox"
              className="shrink-0"
              checked={isRunnableOnly}
              onChange={(event) => setIsRunnableOnly(event.target.checked)}
            />
            {t('reliability.list.runnableOnly')}
          </label>
        )}
      </div>
      <div className="mt-2 min-h-0 @4xl:overflow-y-auto" onKeyDown={moveFocus}>
        {shown.length === 0 && (
          <p role="status" className="mt-2 rounded-control bg-paper-2 px-4 py-3 text-ink">
            {t('reliability.list.empty')}
          </p>
        )}
        {CATEGORIES.map((category) => {
          const members = shown.filter((scenario) => scenario.category === category)
          if (members.length === 0) return null
          return (
            <section key={category} aria-labelledby={`category-${category}`}>
              <h3
                id={`category-${category}`}
                className="pb-1 pt-4 text-sm font-semibold text-muted"
              >
                {t(`reliability.category.${category}`)}
              </h3>
              <ul>
                {members.map((scenario) => {
                  const state = verdictOf(scenario)
                  const isSelected = scenario.id === selectedId
                  const missing = missingFor(scenario)
                  return (
                    <li key={scenario.id}>
                      <button
                        type="button"
                        data-scenario={scenario.id}
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => onSelect(scenario.id)}
                        className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-ink focus-visible:-outline-offset-2 ${isSelected ? 'bg-paper-3 font-semibold' : 'hover:bg-paper-2'}`}
                      >
                        <span className="min-w-0">
                          {text.scenarioText(scenario.id, 'name')}
                          {missing && (
                            <span className="block text-sm font-normal text-muted">
                              {t(`reliability.blocked.${missing}`)}
                            </span>
                          )}
                        </span>
                        <span
                          className={`shrink-0 text-sm font-medium ${TEXT_TONES[VERDICT_TONES[state]]}`}
                        >
                          {t(`reliability.status.${state}`)}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}
