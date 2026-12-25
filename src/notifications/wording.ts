import type { I18nContextValue } from '@/i18n'
import { formatVnd } from '@/catalog/money'
import type { NotificationItem } from './types'

type Translator = I18nContextValue['t']

const ORDER_CODES = [
  'ORDER_RECEIVED',
  'ORDER_RECEIVED_PREPAID',
  'PAYMENT_CHECKING',
  'ORDER_CONFIRMED',
  'ORDER_CLOSED_UNVERIFIED',
  'ORDER_NOT_COMPLETED',
  'ORDER_CANCELLED',
  'CANCEL_REJECTED',
  'PARCEL_HANDED_OVER',
  'PARCEL_DELIVERED',
  'DELIVERY_PROBLEM',
] as const

const AMOUNT_CODES = ['LATE_REFUND_DUE', 'REFUND_PAID', 'ORDER_CANCELLED_REFUND_DUE'] as const

const CASE_ALERT_CODES = ['CASE_NEEDS_OWNER', 'CASE_SLA_OVERDUE'] as const

const APPROVAL_ALERT_CODES = ['APPROVAL_PENDING', 'APPROVAL_APPROVED', 'APPROVAL_REJECTED'] as const

const APPROVAL_SUBJECTS = ['RETURN_REFUND', 'EXCEPTION_REFUND', 'STOCK_ADJUSTMENT'] as const

const CATEGORIES = ['ORDER', 'PAYMENT', 'SHIPMENT', 'CASE', 'APPROVAL'] as const

function staffAlertWording(item: NotificationItem, t: Translator): { title: string; message: string } | null {
  const { code, caseId, requestId, subject, amountVnd } = item.metadata ?? {}

  const caseCode = CASE_ALERT_CODES.find((known) => known === code)
  if (caseCode && typeof caseId === 'string')
    return { title: t(`admin.alerts.title.${caseCode}`), message: t(`admin.alerts.body.${caseCode}`, { caseId }) }

  const approvalCode = APPROVAL_ALERT_CODES.find((known) => known === code)
  const subjectCode = APPROVAL_SUBJECTS.find((known) => known === subject)
  if (!approvalCode || !subjectCode || typeof requestId !== 'string') return null
  const request = t(`admin.alerts.subject.${subjectCode}`, { requestId })
  const amount = typeof amountVnd === 'number' && Number.isFinite(amountVnd) ? ` (${formatVnd(amountVnd)})` : ''
  return {
    title: t(`admin.alerts.title.${approvalCode}`),
    message: t(`admin.alerts.body.${approvalCode}`, { request: `${request}${amount}` }),
  }
}

export function notificationWording(
  item: NotificationItem,
  t: Translator
): { title: string; message: string } {
  const fallback = { title: item.title, message: item.message }
  const { code, orderId, amountVnd } = item.metadata ?? {}
  if (typeof orderId !== 'string' || !orderId) return staffAlertWording(item, t) ?? fallback

  const orderCode = ORDER_CODES.find((known) => known === code)
  if (orderCode)
    return {
      title: t(`shop.notifications.title.${orderCode}`),
      message: t(`shop.notifications.body.${orderCode}`, { orderId }),
    }

  const amountCode = AMOUNT_CODES.find((known) => known === code)
  if (!amountCode || typeof amountVnd !== 'number' || !Number.isFinite(amountVnd)) return fallback
  return {
    title: t(`shop.notifications.title.${amountCode}`),
    message: t(`shop.notifications.body.${amountCode}`, { orderId, amount: formatVnd(amountVnd) }),
  }
}

export function notificationCategory(category: string, t: Translator): string {
  const known = CATEGORIES.find((name) => name === category)
  return known ? t(`shop.notifications.category.${known}`) : category.replace(/_/g, ' ')
}
