'use client'

import { useEffect, useState } from 'react'
import { useI18n, type MessageKey } from '@/i18n'
import { formatDuration } from './live-monitor-format'

const TICK_MS = 1000

export function StaleNotice({ message, updatedAt }: { message: MessageKey; updatedAt: number }) {
  const { t } = useI18n()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="border-l-4 border-error bg-paper-2 px-4 py-3 text-sm text-ink">
      <p role="alert">
        <span aria-hidden="true">⚠ </span>
        {t(message)}
      </p>
      <p className="text-muted">
        {t('reliability.live.age', { age: formatDuration(now - updatedAt) })}
      </p>
    </div>
  )
}
