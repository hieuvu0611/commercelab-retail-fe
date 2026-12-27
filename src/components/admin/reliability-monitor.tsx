'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import {
  getReliability,
  getRunner,
  reliabilityKey,
  runnerKey,
  startRun,
  type ReliabilityScenario,
  type RunnerState,
} from '@/reliability/reliability-api'
import { defaultScenario, isActive } from '@/reliability/run-evaluation'
import { StaleNotice } from './live-monitor-stale'
import { ScenarioDetail } from './scenario-detail'
import { ScenarioList } from './scenario-list'

const POLL_MS = 3000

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
  if (isActive(scenario)) return 'reliability.blocked.running'
  return busy ? 'reliability.blocked.busy' : null
}

function RunnerNotice({ runner }: { runner: RunnerState | undefined }) {
  const { t } = useI18n()
  if (!runner || (runner.enabled && runner.online)) return null
  return (
    <p role="status" className="break-words rounded-control bg-paper-2 px-4 py-3 text-ink">
      {t(runner.enabled ? 'reliability.runner.offline' : 'reliability.runner.disabled')}
    </p>
  )
}

function ScenarioExplorer({
  scenarios,
  runner,
  isStarting,
  onRun,
}: {
  scenarios: ReliabilityScenario[]
  runner: RunnerState | undefined
  isStarting: boolean
  onRun: (scenarioId: string) => void
}) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLElement>(null)
  const wasDetailOpen = useRef(false)

  useEffect(() => {
    if (wasDetailOpen.current === isDetailOpen) return
    wasDetailOpen.current = isDetailOpen
    if (!isDetailOpen) {
      listRef.current?.querySelector<HTMLElement>('[aria-current]')?.focus()
      return
    }
    const isListHidden = listRef.current ? listRef.current.offsetParent === null : false
    if (isListHidden) titleRef.current?.focus()
  }, [isDetailOpen])

  const selected =
    scenarios.find((scenario) => scenario.id === selectedId) ?? defaultScenario(scenarios)
  if (!selected) return null

  const select = (scenarioId: string) => {
    setSelectedId(scenarioId)
    setIsDetailOpen(true)
  }
  const run = (scenarioId: string) => {
    setSelectedId(scenarioId)
    onRun(scenarioId)
  }

  return (
    <div className="@container">
      <div className="grid gap-8 @4xl:grid-cols-[21rem_minmax(0,1fr)]">
        <section
          ref={listRef}
          aria-label={t('reliability.list.label')}
          className={`min-w-0 flex-col @4xl:sticky @4xl:top-18 @4xl:flex @4xl:max-h-[calc(100dvh-6rem)] @4xl:self-start ${isDetailOpen ? 'hidden' : 'flex'}`}
        >
          <ScenarioList scenarios={scenarios} selectedId={selected.id} onSelect={select} />
        </section>
        <section
          aria-labelledby="scenario-title"
          className={`min-w-0 @4xl:block @4xl:border-l @4xl:border-rule @4xl:pl-8 ${isDetailOpen ? 'block' : 'hidden'}`}
        >
          <ScenarioDetail
            scenario={selected}
            blocked={blockedReason(selected, runner, isStarting || scenarios.some(isActive))}
            onRun={run}
            onBack={() => setIsDetailOpen(false)}
            titleRef={titleRef}
          />
        </section>
      </div>
    </div>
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
      <FormAlert message={t('reliability.loadError')} />
    ) : (
      <p role="status" className="text-ink-2">
        {t('reliability.loading')}
      </p>
    )

  return (
    <div className="flex flex-col gap-6">
      {scenarios.isError && (
        <StaleNotice message="reliability.stale" updatedAt={scenarios.dataUpdatedAt} />
      )}
      <RunnerNotice runner={runner.data} />
      {start.isError && <FormAlert message={t('reliability.startError')} />}
      <ScenarioExplorer
        scenarios={scenarios.data}
        runner={runner.data}
        isStarting={start.isPending}
        onRun={start.mutate}
      />
    </div>
  )
}
