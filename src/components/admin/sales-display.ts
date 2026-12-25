import { useI18n, type MessageKey } from '@/i18n'
import { en } from '@/i18n/dictionaries/en'
import { ApiError } from '@/services/api/api-error'
import type { ShipmentStatus } from '@/types/fulfillment'
import type { OrderStatus, PaymentStatus } from '@/types/order'
import type { ReturnStatus } from '@/types/returns'
import type { StatusTone } from './status-badge'
import { apiErrorMessage } from '@/services/api/error-message'

export const ORDER_STATUS_TONES: Record<OrderStatus, StatusTone> = {
  PENDING: 'neutral',
  RESERVED: 'warning',
  CONFIRMED: 'neutral',
  IN_FULFILLMENT: 'neutral',
  PARTIALLY_DELIVERED: 'warning',
  CANCEL_REQUESTED: 'warning',
  CANCELLED: 'neutral',
  DELIVERED: 'success',
  UNKNOWN_HOLD: 'warning',
  FAILED_CLOSED: 'danger',
}

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, StatusTone> = {
  UNPAID: 'neutral',
  PROCESSING: 'neutral',
  UNKNOWN_30M: 'warning',
  CAPTURED: 'success',
  FAILED: 'danger',
  REFUND_PENDING: 'warning',
  REFUNDED: 'neutral',
  PARTIALLY_REFUNDED: 'neutral',
  COD_PENDING: 'warning',
  COLLECTED: 'success',
  COD_CANCELLED: 'neutral',
}

export const RETURN_STATUS_TONES: Record<ReturnStatus, StatusTone> = {
  REQUESTED: 'warning',
  APPROVED: 'neutral',
  RECEIVED: 'neutral',
  QC_PASSED: 'success',
  QC_FAILED: 'danger',
  REFUND_PENDING: 'warning',
  REFUNDED: 'success',
  REJECTED: 'danger',
}

export const SHIPMENT_STATUS_TONES: Record<ShipmentStatus, StatusTone> = {
  PENDING_PICK: 'warning',
  PICKING: 'neutral',
  PACKED: 'neutral',
  HANDED_OVER: 'neutral',
  IN_TRANSIT: 'neutral',
  DELIVERED: 'success',
  DELIVERY_FAILED: 'danger',
  RETURN_TO_SENDER: 'warning',
  RETURNED_TO_WAREHOUSE: 'neutral',
  PARTIALLY_DELIVERED: 'warning',
  PICK_BLOCKED: 'danger',
  STOPPED_FOR_CANCEL: 'warning',
}

export const isMessageKey = (key: string): key is MessageKey => key in en

export function useDateTime(): (value: string) => string {
  const { locale } = useI18n()
  return (value) => new Date(value).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
}

export function useReturnProblem(): (error: unknown) => string {
  const { t } = useI18n()
  return (error) => {
    const key = `admin.sales.returnProblem.${error instanceof ApiError ? error.code : ''}`
    if (isMessageKey(key)) return t(key)
    return apiErrorMessage(error, t, 'admin.sales.returnProblem.UNKNOWN')
  }
}

export function useShipmentProblem(): (error: unknown) => string {
  const { t } = useI18n()
  return (error) => {
    const key = `admin.sales.shipmentProblem.${error instanceof ApiError ? error.code : ''}`
    return t(isMessageKey(key) ? key : 'admin.sales.shipmentProblem.UNKNOWN')
  }
}
