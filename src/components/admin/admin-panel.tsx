'use client'

import { useEffect, type ReactNode } from 'react'
import { useI18n } from '@/i18n'

/** A titled inline panel for backoffice forms and confirmations; Escape cancels it. */
export function AdminPanel({
  title,
  children,
  onCancel,
  wide = false,
}: {
  title: string
  children: ReactNode
  onCancel: () => void
  /** Wider panel for tables. */
  wide?: boolean
}) {
  const { t } = useI18n()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onCancel()
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  return (
    <section
      aria-label={title}
      className={`mt-8 border-t border-rule bg-paper-2 px-6 py-6 ${wide ? 'max-w-[52rem]' : 'max-w-[34rem]'}`}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl">{title}</h2>
        <button
          type="button"
          onClick={onCancel}
          className="font-label min-h-11 text-sm text-ink-2 hover:text-ink"
        >
          {t('admin.panel.cancel')}
        </button>
      </div>
      {children}
    </section>
  )
}
