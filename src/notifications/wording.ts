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

const CATEGORIES = ['ORDER', 'PAYMENT', 'SHIPMENT', 'CASE', 'APPROVAL'] as const

export function notificationWording(
  item: NotificationItem,
  t: Translator
): { title: string; message: string } {
  const fallback = { title: item.title, message: item.message }
  const { code, orderId, amountVnd } = item.metadata ?? {}
  if (typeof orderId !== 'string' || !orderId) return fallback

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
