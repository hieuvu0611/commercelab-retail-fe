import { Check, Minus, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '@/i18n'
import type { Verdict } from '@/reliability/run-evaluation'

export type Tone = 'good' | 'bad' | 'warn' | 'idle'

const TONES: Record<Tone, { classes: string; Icon: typeof Check }> = {
  good: { classes: 'bg-success-soft text-success', Icon: Check },
  bad: { classes: 'bg-error-soft text-error', Icon: X },
  warn: { classes: 'bg-warning-soft text-warning', Icon: Minus },
  idle: { classes: 'bg-paper-3 text-ink-2', Icon: Minus },
}

export const VERDICT_TONES: Record<Verdict, Tone> = {
  PASSED: 'good',
  FAILED: 'bad',
  ERROR: 'bad',
  PARTIAL: 'warn',
  QUEUED: 'idle',
  RUNNING: 'idle',
  NOT_RUN: 'idle',
  UNWRITTEN: 'idle',
}

export function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { classes, Icon } = TONES[tone]
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-control px-2 py-0.5 text-sm font-semibold ${classes}`}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={3} />
      {children}
    </span>
  )
}

export function VerdictChip({ verdict }: { verdict: Verdict }) {
  const { t } = useI18n()
  return <Chip tone={VERDICT_TONES[verdict]}>{t(`reliability.status.${verdict}`)}</Chip>
}
