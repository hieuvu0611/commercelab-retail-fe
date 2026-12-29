'use client'

import type { RunParameters } from '@/reliability/reliability-api'
import { useReliabilityText } from '@/reliability/use-reliability-text'

export function ScenarioRunSettings({ params }: { params: RunParameters }) {
  const text = useReliabilityText()
  return (
    <dl className="flex flex-col gap-1">
      {text.runSettings(params).map(([label, value]) => (
        <div key={label} className="flex flex-wrap gap-x-2">
          <dt className="text-muted">{label}:</dt>
          <dd className="min-w-0 break-words text-ink tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
