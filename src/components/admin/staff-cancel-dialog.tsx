'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { ConfirmDialog } from '@/components/commons/confirm-dialog'
import { useI18n } from '@/i18n'
import { STAFF_CANCEL_REASONS, cancelOrderByStaff, type StaffCancelReason } from '@/orders/staff-orders-api'
import { apiErrorMessage } from '@/services/api/error-message'

interface StaffCancelDialogProps {
  orderId: string
  onCancelled: () => void
  onClose: () => void
}

export function StaffCancelDialog({ orderId, onCancelled, onClose }: StaffCancelDialogProps) {
  const { t } = useI18n()
  const [reasonCode, setReasonCode] = useState<StaffCancelReason>('CUSTOMER_REQUEST')
  const [note, setNote] = useState('')
  const cancel = useMutation({
    mutationFn: () => cancelOrderByStaff(orderId, { reasonCode, note: note.trim() }),
    onSuccess: onCancelled,
  })

  return (
    <ConfirmDialog
      title={t('admin.sales.cancelDialog.title', { id: orderId })}
      confirmLabel={t('admin.sales.cancelDialog.confirm')}
      cancelLabel={t('admin.sales.cancelDialog.keep')}
      isBusy={cancel.isPending}
      onConfirm={() => cancel.mutate()}
      onCancel={onClose}
    >
      <label className="block text-sm text-ink">
        {t('admin.sales.cancelDialog.reason')}
        <select
          value={reasonCode}
          onChange={(event) => setReasonCode(event.target.value as StaffCancelReason)}
          className="mt-1 h-11 w-full rounded-control border border-rule-2 bg-paper px-3"
        >
          {STAFF_CANCEL_REASONS.map((reason) => (
            <option key={reason.code} value={reason.code}>
              {t(`admin.sales.cancelReason.${reason.code}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm text-ink">
        {t('admin.sales.cancelDialog.note')}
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
          <FormAlert message={apiErrorMessage(cancel.error, t, 'apiError.UNKNOWN_ERROR')} />
        </div>
      )}
    </ConfirmDialog>
  )
}
