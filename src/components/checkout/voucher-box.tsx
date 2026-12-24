'use client'

import { useState } from 'react'
import { checkVoucher } from '@/checkout/checkout-api'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey, type TranslationParams } from '@/i18n'

type Feedback = { kind: 'ok' | 'error'; key: MessageKey; params?: TranslationParams }

const VOUCHER_MESSAGE_KEYS: Record<string, MessageKey> = {
  VOUCHER_NOT_FOUND: 'shop.voucher.notFound',
  VOUCHER_NOT_ACTIVE: 'shop.voucher.notActive',
  VOUCHER_NOT_STARTED: 'shop.voucher.notStarted',
  VOUCHER_EXPIRED: 'shop.voucher.expired',
  VOUCHER_EXHAUSTED: 'shop.voucher.exhausted',
  VOUCHER_LIMIT_REACHED: 'shop.voucher.limitReached',
}

export const voucherMessageKey = (reason: string): MessageKey =>
  VOUCHER_MESSAGE_KEYS[reason] ?? 'shop.voucher.unusable'

/** One voucher per order. Checking a code reserves nothing; the quote applies it. */
export function VoucherBox({
  applied,
  onApply,
  onRemove,
  externalMessage,
}: {
  applied: string | null
  onApply: (code: string) => void
  onRemove: () => void
  /** A refusal that came back with the quote (the code stopped being valid meanwhile). */
  externalMessage?: string
}) {
  const { t } = useI18n()
  const [code, setCode] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>()

  async function apply(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = code.trim()
    if (!trimmed) {
      setFeedback({ kind: 'error', key: 'shop.voucher.enter' })
      return
    }
    setIsChecking(true)
    setFeedback(undefined)
    try {
      const result = await checkVoucher(trimmed)
      if (result.eligible) {
        onApply(result.code)
        setCode('')
        setFeedback({
          kind: 'ok',
          key: 'shop.voucher.applies',
          params: { code: result.code, percent: result.discountPct },
        })
      } else {
        setFeedback({ kind: 'error', key: voucherMessageKey(result.reason) })
      }
    } catch {
      setFeedback({ kind: 'error', key: 'shop.voucher.checkFailed' })
    } finally {
      setIsChecking(false)
    }
  }

  const message = feedback
    ? { kind: feedback.kind, text: t(feedback.key, feedback.params) }
    : externalMessage
      ? { kind: 'error' as const, text: externalMessage }
      : undefined

  return (
    <section aria-labelledby="voucher-heading">
      <h2 id="voucher-heading" className="text-xl">
        {t('shop.voucher.heading')}
      </h2>
      {applied ? (
        <p className="mt-3 flex flex-wrap items-center gap-3 text-ink">
          <span className="font-label border border-ink px-2 py-1">{applied}</span>
          <button
            type="button"
            onClick={onRemove}
            className="font-label min-h-11 text-sm underline"
          >
            {t('shop.voucher.remove')}
          </button>
        </p>
      ) : (
        <form onSubmit={apply} noValidate className="mt-3 flex max-w-[28rem] items-end gap-2">
          <div className="flex-1">
            <TextField
              label={t('shop.voucher.code')}
              value={code}
              autoComplete="off"
              onChange={(event) => setCode(event.target.value)}
              error={message?.kind === 'error' ? message.text : undefined}
            />
          </div>
          <button type="submit" disabled={isChecking} className="btn btn-secondary">
            {t(isChecking ? 'shop.voucher.checking' : 'shop.voucher.apply')}
          </button>
        </form>
      )}
      {message?.kind === 'ok' && (
        <p role="status" className="mt-2 text-sm text-ink-2">
          {message.text}
        </p>
      )}
      {applied && message?.kind === 'error' && (
        <p role="alert" className="mt-2 text-sm text-error">
          {message.text}
        </p>
      )}
    </section>
  )
}
