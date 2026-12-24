import type { ReactNode } from 'react'
import { cn } from '@/utils/tw-merge'

const TONES = {
  neutral: 'bg-paper-3 text-ink-2',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-error-soft text-error',
}

export type StatusTone = keyof typeof TONES

export function StatusBadge({ tone = 'neutral', children }: { tone?: StatusTone; children: ReactNode }) {
  return (
    <span className={cn('rounded-control inline-block whitespace-nowrap px-2 py-0.5 text-xs font-semibold', TONES[tone])}>
      {children}
    </span>
  )
}
