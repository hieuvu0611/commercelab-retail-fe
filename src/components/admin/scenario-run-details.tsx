'use client'

import { useI18n } from '@/i18n'
import type { ReliabilityRun } from '@/reliability/reliability-api'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { VerdictChip } from './reliability-chip'
import { ScenarioRunSettings } from './scenario-run-settings'

export function ScenarioRunDetails({ runs }: { runs: ReliabilityRun[] }) {
  const { t, locale } = useI18n()
  const text = useReliabilityText()
  const [latest, ...history] = runs
  if (!latest) return null
  const time = (run: ReliabilityRun) => new Date(run.startedAt).toLocaleString(locale)
  const facts: [string, string][] = [
    ...Object.entries(latest.metrics ?? {}).map(([name, value]): [string, string] => [
      text.metricLabel(name),
      text.metricValue(name, value),
    ]),
    [t('reliability.target'), latest.target],
    ...(latest.commitSha
      ? [[t('reliability.commit'), latest.commitSha] satisfies [string, string]]
      : []),
  ]
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-ink">
        {t('reliability.runDetails', { time: time(latest) })}
      </summary>
      <dl className="mt-2">
        {facts.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-x-4 border-b border-rule py-2"
          >
            <dt>{label}</dt>
            <dd className="min-w-0 break-words text-ink tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {history.length > 0 && (
        <>
          <h4 className="mt-6 font-semibold text-ink">{t('reliability.history')}</h4>
          <ul className="mt-2 flex flex-col gap-2">
            {history.map((run) => (
              <li key={run.runId} className="flex flex-wrap items-center gap-2">
                <VerdictChip verdict={run.status} />
                {time(run)}
                {run.params && Object.keys(run.params).length > 0 && (
                  <div className="w-full text-sm">
                    <ScenarioRunSettings params={run.params} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  )
}
