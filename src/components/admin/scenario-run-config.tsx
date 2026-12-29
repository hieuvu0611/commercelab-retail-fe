'use client'

import { useId, useState, type FormEvent } from 'react'
import { useI18n } from '@/i18n'
import type { BlockedReason } from '@/reliability/blocked-reason'
import type {
  NumberParameter,
  ReliabilityScenario,
  RunParameters,
} from '@/reliability/reliability-api'
import {
  defaultDraft,
  lacksServices,
  numberError,
  toRunParameters,
} from '@/reliability/run-parameters'
import { useReliabilityText } from '@/reliability/use-reliability-text'
import { FinanceModal } from './finance-modal'
import { ScenarioImpact } from './scenario-impact'

const ENTRY_SERVICES = ['api-gateway', 'iam-auth-service']

function ServicePicker({
  options,
  selected,
  onChange,
}: {
  options: string[]
  selected: string[]
  onChange: (services: string[]) => void
}) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const errorId = useId()
  const isMissing = selected.length === 0
  const toggle = (service: string) =>
    onChange(options.filter((option) => (option === service) !== selected.includes(option)))
  return (
    <fieldset aria-describedby={isMissing ? errorId : undefined}>
      <legend className="font-semibold text-ink">{t('reliability.config.services')}</legend>
      <div className="mt-2 flex flex-col">
        {options.map((service) => (
          <label key={service} className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
            <input
              type="checkbox"
              className="shrink-0"
              checked={selected.includes(service)}
              aria-invalid={isMissing || undefined}
              onChange={() => toggle(service)}
            />
            <span className="min-w-0">
              <span className="block text-ink">{text.partName(service)}</span>
              <span className="block text-sm text-muted">{text.partRole(service)}</span>
            </span>
          </label>
        ))}
      </div>
      {isMissing && (
        <p id={errorId} className="text-sm text-error">
          {t('reliability.config.servicesRequired')}
        </p>
      )}
      {selected.some((service) => ENTRY_SERVICES.includes(service)) && (
        <p className="mt-2 rounded-control bg-warning-soft px-3 py-2 text-sm text-ink">
          {t('reliability.config.entryWarning')}
        </p>
      )}
    </fieldset>
  )
}

function NumberField({
  parameter,
  value,
  onChange,
}: {
  parameter: NumberParameter
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useI18n()
  const id = useId()
  const { name, min, max } = parameter
  const error = numberError(parameter, value)
  const range = { min, max, default: parameter.default }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold text-ink">
        {t(`reliability.param.${name}.label`)}
      </label>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          className="w-32"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-invalid={error !== null || undefined}
          aria-describedby={`${id}-hint`}
          onChange={(event) => onChange(event.target.value)}
        />
        <span className="text-sm text-muted">{t(`reliability.param.${name}.unit`)}</span>
      </span>
      <span id={`${id}-hint`} className={`text-sm ${error ? 'text-error' : 'text-muted'}`}>
        {error
          ? t(`reliability.config.error.${error}`, range)
          : t('reliability.config.range', range)}
      </span>
    </div>
  )
}

interface ScenarioRunConfigProps {
  scenario: ReliabilityScenario
  blocked: BlockedReason | null
  onStart: (params: RunParameters) => void
  onClose: () => void
}

export function ScenarioRunConfig({ scenario, blocked, onStart, onClose }: ScenarioRunConfigProps) {
  const { t } = useI18n()
  const text = useReliabilityText()
  const [draft, setDraft] = useState(() => defaultDraft(scenario.parameters))
  const { services, numbers = [] } = scenario.parameters ?? {}
  const params = toRunParameters(scenario.parameters, draft)
  const summary =
    params && Object.keys(params).length > 0 ? text.runSummary(scenario.id, params) : null

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (params) {
      onStart(params)
      return
    }
    const selector = lacksServices(scenario.parameters, draft)
      ? 'input[type="checkbox"]'
      : 'input[aria-invalid="true"]'
    event.currentTarget.querySelector<HTMLInputElement>(selector)?.focus()
  }

  return (
    <FinanceModal
      title={t('reliability.confirm.title', { name: text.scenarioText(scenario.id, 'name') })}
      onClose={onClose}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-5 pt-4">
        {services && (
          <ServicePicker
            options={services.options}
            selected={draft.services}
            onChange={(selected) => setDraft((current) => ({ ...current, services: selected }))}
          />
        )}
        {numbers.map((parameter) => (
          <NumberField
            key={parameter.name}
            parameter={parameter}
            value={draft.numbers[parameter.name]}
            onChange={(value) =>
              setDraft((current) => ({
                ...current,
                numbers: { ...current.numbers, [parameter.name]: value },
              }))
            }
          />
        ))}
        <div className="flex flex-col gap-2 rounded-control bg-paper-2 px-4 py-3">
          <h3 className="text-base">{t('reliability.config.summaryTitle')}</h3>
          <p aria-live="polite" className="text-ink empty:hidden">
            {params ? summary : t('reliability.config.fix')}
          </p>
          <ScenarioImpact scenarioId={scenario.id} />
        </div>
        {blocked && (
          <p role="alert" className="text-sm text-error">
            {t(`reliability.blockedHelp.${blocked}`)}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={blocked !== null}>
            {t('reliability.confirm.start')}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t('reliability.confirm.cancel')}
          </button>
        </div>
      </form>
    </FinanceModal>
  )
}
