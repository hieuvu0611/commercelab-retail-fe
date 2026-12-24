import { Check, TriangleAlert, X } from 'lucide-react'
import { TranslatedText, type MessageKey } from '@/i18n'
import type { Availability } from '@/types/inventory'
import { cn } from '@/utils/tw-merge'

const STYLES = {
  IN_STOCK: { Icon: Check, tone: 'text-success' },
  LOW: { Icon: TriangleAlert, tone: 'text-ink' },
  OUT: { Icon: X, tone: 'text-error' },
} as const

const LABEL_KEYS: Record<keyof typeof STYLES, MessageKey> = {
  IN_STOCK: 'shop.stock.in',
  LOW: 'shop.stock.low',
  OUT: 'shop.stock.out',
}

/** In stock / Low stock / Out of stock in words and an icon (never colour alone, never a count). Nothing when unknown. */
export function AvailabilityBadge({
  state,
  className,
}: {
  state: Availability
  className?: string
}) {
  if (state === 'unknown') return null
  const { Icon, tone } = STYLES[state]
  return (
    <span className={cn('font-label inline-flex items-center gap-1.5 text-sm', tone, className)}>
      <Icon aria-hidden className="size-4" />
      <TranslatedText id={LABEL_KEYS[state]} />
    </span>
  )
}
