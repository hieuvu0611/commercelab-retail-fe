'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { ConfirmDialog } from '@/components/commons/confirm-dialog'
import { STAFF_CANCEL_REASONS, cancelOrderByStaff, type StaffCancelReason } from '@/orders/staff-orders-api'

interface StaffCancelDialogProps {
  orderId: string
  onCancelled: () => void
  onClose: () => void
}

export function StaffCancelDialog({ orderId, onCancelled, onClose }: StaffCancelDialogProps) {
  const [reasonCode, setReasonCode] = useState<StaffCancelReason>('CUSTOMER_REQUEST')
  const [note, setNote] = useState('')
  const cancel = useMutation({
    mutationFn: () => cancelOrderByStaff(orderId, { reasonCode, note: note.trim() }),
    onSuccess: onCancelled,
  })

  return (
    <ConfirmDialog
      title={`Cancel order ${orderId}?`}
      confirmLabel="Cancel the order"
      cancelLabel="Keep the order"
      isBusy={cancel.isPending}
      onConfirm={() => cancel.mutate()}
      onCancel={onClose}
    >
      <label className="block text-sm text-ink">
        Reason
        <select
          value={reasonCode}
          onChange={(event) => setReasonCode(event.target.value as StaffCancelReason)}
          className="mt-1 h-11 w-full rounded-control border border-rule-2 bg-paper px-3"
        >
          {STAFF_CANCEL_REASONS.map((reason) => (
            <option key={reason.code} value={reason.code}>
              {reason.label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm text-ink">
        Note
        <textarea
          rows={2}
          maxLength={200}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="mt-1 w-full rounded border border-rule bg-paper p-2"
        />
      </label>
      {cancel.isError && (
        <div className="mt-3">
          <FormAlert message={cancel.error.message} />
        </div>
      )}
    </ConfirmDialog>
  )
}
