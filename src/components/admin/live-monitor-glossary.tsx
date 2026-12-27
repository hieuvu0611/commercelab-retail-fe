'use client'

import { useI18n } from '@/i18n'
import type { LiveLimits } from '@/reliability/reliability-api'

export function LiveGlossary({ limits }: { limits: LiveLimits }) {
  const { t } = useI18n()
  const params = { seconds: limits.windowSeconds, requests: limits.minRequests }
  const entries = [
    ['reliability.live.short.errorRate', 'reliability.live.glossary.errorRate'],
    ['reliability.live.short.p95', 'reliability.live.glossary.p95'],
    ['reliability.live.short.outboxOldest', 'reliability.live.glossary.outboxOldest'],
    ['reliability.live.short.outboxPending', 'reliability.live.glossary.outboxPending'],
    ['reliability.live.rps', 'reliability.live.glossary.rps'],
    ['reliability.live.glossary.judgedTitle', 'reliability.live.glossary.judged'],
    ['reliability.live.glossary.stricterTitle', 'reliability.live.glossary.stricter'],
    ['reliability.live.glossary.blindTitle', 'reliability.live.glossary.blind'],
  ] as const
  return (
    <div>
      <h3 className="text-lg">{t('reliability.live.glossary')}</h3>
      <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-x-8 gap-y-4">
        {entries.map(([title, body]) => (
          <div key={title}>
            <dt className="font-semibold text-ink">{t(title)}</dt>
            <dd>{t(body, params)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
