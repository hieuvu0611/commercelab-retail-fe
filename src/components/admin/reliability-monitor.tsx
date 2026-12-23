'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import {
  getReliability,
  getRunner,
  reliabilityKey,
  runnerKey,
  startRun,
  type ReliabilityRun,
  type ReliabilityScenario,
  type RunnerState,
  type RunStatus,
  type ScenarioCategory,
} from '@/reliability/reliability-api'
import { StaleNotice } from './live-monitor-stale'

const POLL_MS = 3000
const CATEGORIES: ScenarioCategory[] = [
  'LOAD',
  'CONSISTENCY',
  'RESOURCE',
  'DEPLOYMENT',
  'RESILIENCE',
  'DATA',
  'SECURITY',
]

type Verdict = RunStatus | 'NOT_RUN'

const VERDICT_CLASSES: Record<Verdict, string> = {
  PASSED: 'border-success text-success',
  FAILED: 'border-error text-error',
  ERROR: 'border-error text-error',
  QUEUED: 'border-ink text-ink',
  RUNNING: 'border-ink text-ink',
  NOT_RUN: 'border-rule-2 text-muted',
}

const verdictOf = (scenario: ReliabilityScenario): Verdict => scenario.runs[0]?.status ?? 'NOT_RUN'

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const { t } = useI18n()
  return (
    <span className={`font-label rounded border px-2 py-0.5 text-xs ${VERDICT_CLASSES[verdict]}`}>
      {t(`reliability.status.${verdict}` as MessageKey)}
    </span>
  )
}

function RunDetail({ run }: { run: ReliabilityRun }) {
  const { t, locale } = useI18n()
  const metrics = Object.entries(run.metrics ?? {})
  return (
    <div className="mt-3 flex flex-col gap-3 text-sm">
      <p className="text-muted">
        {new Date(run.startedAt).toLocaleString(locale)} · {run.target}
        {run.commitSha ? ` · ${run.commitSha}` : ''}
      </p>
      {run.status === 'RUNNING' && (
        <progress
          className="w-full"
          max={100}
          value={run.progress}
          aria-label={t('reliability.progress')}
        />
      )}
      {run.note && <p className="break-words text-error">{run.note}</p>}
      {Boolean(run.checks?.length) && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] border-collapse text-left">
            <caption className="sr-only">{t('reliability.checks')}</caption>
            <thead>
              <tr className="border-b border-rule-2">
                <th scope="col">{t('reliability.check')}</th>
                <th scope="col">{t('reliability.expected')}</th>
                <th scope="col">{t('reliability.actual')}</th>
              </tr>
            </thead>
            <tbody>
              {run.checks!.map((item) => (
                <tr key={item.name} className="border-b border-rule">
                  <th scope="row" className="font-normal">
                    <span aria-hidden="true">{item.passed ? '✓ ' : '✗ '}</span>
                    <span className="sr-only">
                      {t(item.passed ? 'reliability.status.PASSED' : 'reliability.status.FAILED')}
                    </span>
                    {item.name}
                  </th>
                  <td>{item.expected}</td>
                  <td>{item.actual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {metrics.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
          {metrics.map(([name, value]) => (
            <div key={name}>
              <dt className="text-muted">{name}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

const ACTIVE: Verdict[] = ['QUEUED', 'RUNNING']

function blockedReason(
  scenario: ReliabilityScenario,
  runner: RunnerState | undefined,
  busy: boolean
): MessageKey | null {
  if (!runner?.enabled) return 'reliability.blocked.disabled'
  if (!runner.online) return 'reliability.blocked.offline'
  if (!runner.capabilities.includes(scenario.id))
    return scenario.requiresKubernetes
      ? 'reliability.blocked.kubernetes'
      : 'reliability.blocked.unsupported'
  return busy ? 'reliability.blocked.busy' : null
}

function ScenarioCard({
  scenario,
  blocked,
  onRun,
}: {
  scenario: ReliabilityScenario
  blocked: MessageKey | null
  onRun: (scenarioId: string) => void
}) {
  const { t, locale } = useI18n()
  const [latest, ...history] = scenario.runs
  return (
    <li className="border-t-4 border-rule-2 bg-paper-2 px-4 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-label text-lg text-ink">
          {t(`reliability.scenario.${scenario.id}.name` as MessageKey)}
        </h3>
        {scenario.critical && (
          <span className="font-label rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
            {t('reliability.critical')}
          </span>
        )}
        <VerdictBadge verdict={verdictOf(scenario)} />
      </div>
      <p className="mt-2 text-sm text-ink-2">
        {t(`reliability.scenario.${scenario.id}.description` as MessageKey)}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="font-label min-h-11 rounded border border-ink px-4 text-sm text-ink disabled:cursor-not-allowed disabled:border-rule-2 disabled:text-muted"
          disabled={blocked !== null}
          onClick={() => onRun(scenario.id)}
        >
          {t('reliability.run')}
          <span className="sr-only">
            {' '}
            {t(`reliability.scenario.${scenario.id}.name` as MessageKey)}
          </span>
        </button>
        {blocked && <span className="text-xs text-muted">{t(blocked)}</span>}
      </div>
      {latest && <RunDetail run={latest} />}
      {history.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer">{t('reliability.history')}</summary>
          <ul className="flex flex-col gap-1">
            {history.map((run) => (
              <li key={run.runId} className="flex flex-wrap items-center gap-2">
                <VerdictBadge verdict={run.status} />
                {new Date(run.startedAt).toLocaleString(locale)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  )
}

export function ReliabilityMonitor() {
  const { t } = useI18n()
  const scenarios = useQuery({
    queryKey: reliabilityKey,
    queryFn: getReliability,
    refetchInterval: POLL_MS,
    retry: false,
    networkMode: 'always',
  })
  const runner = useQuery({ queryKey: runnerKey, queryFn: getRunner, refetchInterval: POLL_MS })
  const client = useQueryClient()
  const start = useMutation({
    mutationFn: startRun,
    onSettled: () => client.invalidateQueries({ queryKey: reliabilityKey }),
  })

  if (!scenarios.data)
    return scenarios.isFetched ? (
      <div className="mt-6">
        <FormAlert message={t('reliability.loadError')} />
      </div>
    ) : (
      <p role="status" className="mt-6 text-ink-2">
        {t('reliability.loading')}
      </p>
    )

  const busy =
    start.isPending || scenarios.data.some((scenario) => ACTIVE.includes(verdictOf(scenario)))
  const critical = scenarios.data.filter((scenario) => scenario.critical)
  const summary: Array<[MessageKey, number]> = [
    ['reliability.summary.passed', critical.filter((s) => verdictOf(s) === 'PASSED').length],
    [
      'reliability.summary.failed',
      critical.filter((s) => ['FAILED', 'ERROR'].includes(verdictOf(s))).length,
    ],
    ['reliability.summary.notRun', critical.filter((s) => verdictOf(s) === 'NOT_RUN').length],
  ]

  return (
    <div className="mt-6 flex flex-col gap-8">
      {scenarios.isError && (
        <StaleNotice message="reliability.stale" updatedAt={scenarios.dataUpdatedAt} />
      )}
      {runner.data && (
        <p role="status" className="text-sm text-ink-2">
          {t(
            !runner.data.enabled
              ? 'reliability.runner.disabled'
              : runner.data.online
                ? 'reliability.runner.online'
                : 'reliability.runner.offline'
          )}
        </p>
      )}
      {start.isError && <FormAlert message={t('reliability.startError')} />}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {summary.map(([label, count]) => (
          <div key={label} className="border-t-4 border-ink bg-paper-2 px-4 py-3">
            <dt className="text-sm text-muted">{t(label)}</dt>
            <dd className="text-2xl text-ink">
              {count}/{critical.length}
            </dd>
          </div>
        ))}
      </dl>
      {CATEGORIES.map((category) => (
        <section key={category} aria-labelledby={`category-${category}`}>
          <h2 id={`category-${category}`} className="text-xl">
            {t(`reliability.category.${category}` as MessageKey)}
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {scenarios.data
              .filter((scenario) => scenario.category === category)
              .map((scenario) => (
                <ScenarioCard
                  key={scenario.id}
                  scenario={scenario}
                  blocked={blockedReason(scenario, runner.data, busy)}
                  onRun={start.mutate}
                />
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
