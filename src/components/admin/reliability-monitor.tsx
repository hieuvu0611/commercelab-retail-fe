'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { blockedReason } from '@/reliability/blocked-reason'
import {
  getReliability,
  getRunner,
  reliabilityKey,
  runnerKey,
  startRun,
  type ReliabilityScenario,
  type RunnerState,
  type RunParameters,
} from '@/reliability/reliability-api'
import { defaultScenario, isActive } from '@/reliability/run-evaluation'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { StaleNotice } from './live-monitor-stale'
import { ScenarioDetail } from './scenario-detail'
import { ScenarioList } from './scenario-list'

const POLL_MS = 3000

function RunnerNotice({
  runner,
  isUnreachable,
  scenarios,
}: {
  runner: RunnerState | undefined
  isUnreachable: boolean
  scenarios: ReliabilityScenario[]
}) {
  const { t } = useI18n()
  const text = useReliabilityText()
  if (!runner)
    return isUnreachable ? <FormAlert message={t('reliability.blockedHelp.unreachable')} /> : null
  const active = scenarios.find(isActive)
  const message = () => {
    if (!runner.enabled) return t('reliability.runner.disabled')
    if (!runner.online) return t('reliability.runner.offline')
    if (active) return t('reliability.runner.busy', { name: text.scenarioText(active.id, 'name') })
    return t('reliability.runner.ready', {
      ready: scenarios.filter((scenario) => blockedReason(scenario, runner, false) === null).length,
      total: scenarios.length,
    })
  }
  return (
    <p role="status" className="break-words rounded-control bg-paper-2 px-4 py-3 text-ink">
      {message()}
    </p>
  )
}

function ScenarioExplorer({
  scenarios,
  runner,
  isUnreachable,
  isStarting,
  onRun,
}: {
  scenarios: ReliabilityScenario[]
  runner: RunnerState | undefined
  isUnreachable: boolean
  isStarting: boolean
  onRun: (scenarioId: string, params: RunParameters) => void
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
  const isBusy = isStarting || scenarios.some(isActive)

  return (
    <div className="@container">
      <div className="grid gap-8 @4xl:grid-cols-[21rem_minmax(0,1fr)]">
        <section
          ref={listRef}
          aria-label={t('reliability.list.label')}
          className={`min-w-0 flex-col @4xl:sticky @4xl:top-18 @4xl:flex @4xl:max-h-[calc(100dvh-6rem)] @4xl:self-start ${isDetailOpen ? 'hidden' : 'flex'}`}
        >
          <ScenarioList
            scenarios={scenarios}
            runner={runner}
            isBusy={isBusy}
            selectedId={selected.id}
            onSelect={select}
          />
        </section>
        <section
          aria-labelledby="scenario-title"
          className={`min-w-0 @4xl:block @4xl:border-l @4xl:border-rule @4xl:pl-8 ${isDetailOpen ? 'block' : 'hidden'}`}
        >
          <ScenarioDetail
            scenario={selected}
            blocked={blockedReason(selected, runner, isBusy, isUnreachable)}
            onOpen={setSelectedId}
            onRun={onRun}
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
    mutationFn: ({ scenarioId, params }: { scenarioId: string; params: RunParameters }) =>
      startRun(scenarioId, params),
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
      <RunnerNotice
        runner={runner.data}
        isUnreachable={runner.isError}
        scenarios={scenarios.data}
      />
      {start.isError && <FormAlert message={t('reliability.startError')} />}
      <ScenarioExplorer
        scenarios={scenarios.data}
        runner={runner.data}
        isUnreachable={runner.isError}
        isStarting={start.isPending}
        onRun={(scenarioId, params) => start.mutate({ scenarioId, params })}
      />
    </div>
  )
}
