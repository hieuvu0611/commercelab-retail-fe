'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { ConfirmDialog } from '@/components/commons/confirm-dialog'
import { trackingKey } from '@/fulfillment/tracking-api'
import { useI18n } from '@/i18n'
import { keyForCancel } from '@/orders/idempotency'
import { ORDERS_KEY, cancelOrder, orderDetailKey } from '@/orders/order-api'
import { cancelProblem } from '@/orders/order-state'
import type { OrderDetail } from '@/types/order'
import { CANCEL_REASONS, type CancelReasonCode } from '@/types/cancellation'

/**
 * "Cancel order" with a confirmation that asks for a reason. The same order always sends the same Idempotency-Key and the
 * confirm button is disabled while the request runs, so a double click or a retry cancels (and refunds) once.
 */
export function CancelOrder({ orderId }: { orderId: string }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [isOpen, setIsOpen] = useState(false)
  const [reason, setReason] = useState<CancelReasonCode | ''>('')
  const [hint, setHint] = useState<string>()
  const [problem, setProblem] = useState<string>()

  const cancel = useMutation({
    mutationFn: (code: CancelReasonCode) => cancelOrder(orderId, code, keyForCancel(orderId)),
    onSuccess: (updated) => {
      setProblem(undefined)
      setIsOpen(false)
      // The cancel answer is short (status and refund only): lay it over the order on screen.
      queryClient.setQueryData<OrderDetail>(
        orderDetailKey(orderId),
        (current) =>
          current && {
            ...current,
            status: updated.status,
            paymentStatus: updated.paymentStatus,
            cancellation: updated.cancellation,
            refund: updated.refund,
          }
      )
      void queryClient.invalidateQueries({ queryKey: ORDERS_KEY })
      void queryClient.invalidateQueries({ queryKey: trackingKey(orderId) })
    },
    onError: (error) => {
      setProblem(cancelProblem(error, t))
      setIsOpen(false)
      void queryClient.invalidateQueries({ queryKey: orderDetailKey(orderId) })
    },
  })

  const confirm = () => {
    if (cancel.isPending) return
    if (!reason) return setHint(t('my.cancel.chooseFirst'))
    cancel.mutate(reason)
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => {
          setProblem(undefined)
          setHint(undefined)
          setIsOpen(true)
        }}
      >
        {t('my.cancel.button')}
      </button>
      <div className="mt-3 max-w-[40rem]">
        <FormAlert message={problem} />
      </div>
      {isOpen && (
        <ConfirmDialog
          title={t('my.cancel.title', { id: orderId })}
          confirmLabel={t('my.cancel.confirm')}
          cancelLabel={t('my.cancel.keep')}
          isBusy={cancel.isPending}
          onConfirm={confirm}
          onCancel={() => setIsOpen(false)}
        >
          <p>
            {t('my.cancel.explain')}
          </p>
          <label htmlFor="cancel-reason" className="font-label mt-4 block text-sm text-ink">
            {t('my.cancel.reason')}
          </label>
          <select
            id="cancel-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value as CancelReasonCode | '')
              setHint(undefined)
            }}
            className="mt-1 h-11 w-full rounded-control border border-rule-2 bg-paper px-3 text-ink"
          >
            <option value="">{t('my.cancel.choose')}</option>
            {CANCEL_REASONS.map((entry) => (
              <option key={entry.code} value={entry.code}>
                {t(`my.cancelReason.${entry.code}`)}
              </option>
            ))}
          </select>
          <div className="mt-3">
            <FormAlert message={hint} />
          </div>
        </ConfirmDialog>
      )}
    </div>
  )
}
