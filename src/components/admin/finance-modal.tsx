'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useI18n } from '@/i18n'
import { cn } from '@/utils/tw-merge'

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

interface FinanceModalProps {
  title: string
  subtitle?: string
  className?: string
  onClose: () => void
  children: ReactNode
}

export function FinanceModal({ title, subtitle, className, onClose, children }: FinanceModalProps) {
  const { t } = useI18n()
  const titleId = useId()
  const panelRef = useDialogFocus(onClose)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn('rounded-card max-h-[90vh] w-full max-w-lg overflow-y-auto border border-rule bg-paper p-6', className)}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="font-heading text-lg font-semibold text-ink">
              {title}
            </h2>
            {subtitle && <p className="break-all text-xs text-ink-2">{subtitle}</p>}
          </div>
          <button type="button" aria-label={t('admin.fin.close')} onClick={onClose} className="text-ink-2 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function useDialogFocus(onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const focusable = () => [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    focusable()[0]?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus()
    }
  }, [])

  return panelRef
}
