import { formatVnd } from '@/catalog/money'
import { translate, type I18nContextValue } from '@/i18n'
import { en, type MessageKey } from '@/i18n/dictionaries/en'
import { ApiError } from '@/services/api/api-error'
import type { Order, OrderStatus } from '@/types/order'

export type PaymentTone = 'waiting' | 'verifying' | 'success' | 'failed' | 'closed' | 'late'

export interface PaymentView {
  tone: PaymentTone
  title: string
  body: string
  /** The simulator can still report an outcome for this order. */
  canSimulate: boolean
  /** The page keeps asking the server until the order settles. */
  isPending: boolean
}

type Translator = I18nContextValue['t']

const english: Translator = (key, params) => translate('en', key, params)

/** Payment was received: the order is confirmed, in fulfilment or delivered. */
export const isPaidStatus = (status: OrderStatus): boolean =>
  status === 'CONFIRMED' ||
  status === 'IN_FULFILLMENT' ||
  status === 'PARTIALLY_DELIVERED' ||
  status === 'DELIVERED'

/** The customer can ask to cancel until the parcel leaves; the service decides by timing and refuses the rest. */
export const canCancelOrder = (status: OrderStatus): boolean =>
  status === 'RESERVED' || status === 'CONFIRMED' || status === 'IN_FULFILLMENT'

/** What the payment page tells the customer for an order's state. Never invites a second payment while unknown. */
export function describePayment(order: Order, t: Translator = english): PaymentView {
  const { status, paymentStatus } = order
  if (
    order.paymentMethod === 'COD' ||
    paymentStatus === 'COD_PENDING' ||
    paymentStatus === 'COLLECTED' ||
    paymentStatus === 'COD_CANCELLED'
  ) {
    if (paymentStatus === 'COLLECTED') {
      return {
        tone: 'success',
        title: t('my.view.cashPaid.title'),
        body: t('my.view.cashPaid.body', { id: order.orderId }),
        canSimulate: false,
        isPending: false,
      }
    }
    if (paymentStatus === 'COD_CANCELLED') {
      return {
        tone: 'closed',
        title: t('my.view.codCancelled.title'),
        body: t('my.view.codCancelled.body', { id: order.orderId }),
        canSimulate: false,
        isPending: false,
      }
    }
    return {
      tone: 'success',
      title: t('my.view.codPlaced.title'),
      body: t('my.view.codPlaced.body', { id: order.orderId, amount: formatVnd(order.totalPayableVnd) }),
      canSimulate: false,
      isPending: false,
    }
  }
  if (status === 'CANCEL_REQUESTED')
    return {
      tone: 'waiting',
      title: t('my.view.cancelRequested.title'),
      body: t('my.view.cancelRequested.body'),
      canSimulate: false,
      isPending: true,
    }
  if (status === 'CANCELLED')
    return {
      tone: 'closed',
      title: t('my.view.cancelled.title'),
      body: t('my.view.cancelled.body'),
      canSimulate: false,
      isPending: false,
    }
  if (isPaidStatus(status))
    return {
      tone: 'success',
      title: t('my.view.paid.title'),
      body: t('my.view.paid.body', { id: order.orderId }),
      canSimulate: false,
      isPending: false,
    }
  if (status === 'UNKNOWN_HOLD')
    return {
      tone: 'verifying',
      title: t('my.view.verifying.title'),
      body: t('my.view.verifying.body'),
      canSimulate: true,
      isPending: true,
    }
  if (status === 'PENDING')
    return {
      tone: 'waiting',
      title: t('my.view.placing.title'),
      body: t('my.view.placing.body'),
      canSimulate: false,
      isPending: true,
    }
  if (status === 'RESERVED')
    return {
      tone: 'waiting',
      title: t('my.view.waiting.title'),
      body: t('my.view.waiting.body', { id: order.orderId, amount: formatVnd(order.totalPayableVnd) }),
      canSimulate: true,
      isPending: true,
    }
  if (paymentStatus === 'REFUND_PENDING')
    return {
      tone: 'late',
      title: t('my.view.late.title'),
      body: t('my.view.late.body', { amount: formatVnd(order.refundObligationVnd || order.totalPayableVnd) }),
      canSimulate: false,
      isPending: false,
    }
  if (order.failureCode === 'PAYMENT_UNKNOWN_EXPIRED')
    return {
      tone: 'closed',
      title: t('my.view.unknownExpired.title'),
      body: t('my.view.unknownExpired.body'),
      canSimulate: true,
      isPending: false,
    }
  if (order.failureCode === 'RESERVATION_EXPIRED')
    return {
      tone: 'closed',
      title: t('my.view.reservationExpired.title'),
      body: t('my.view.reservationExpired.body'),
      canSimulate: false,
      isPending: false,
    }
  if (paymentStatus === 'FAILED' || order.failureCode === 'PAYMENT_FAILED')
    return {
      tone: 'failed',
      title: t('my.view.failed.title'),
      body: t('my.view.failed.body'),
      canSimulate: false,
      isPending: false,
    }
  return {
    tone: 'closed',
    title: t('my.view.closed.title'),
    body: t('my.view.closed.body'),
    canSimulate: false,
    isPending: false,
  }
}

export interface PlaceOrderProblem {
  message: string
  messageKey?: MessageKey
  /**
   * retry: send the same request with the same key; new-quote: the quote has to be priced again;
   * cart: the cart has to change.
   */
  kind: 'retry' | 'new-quote' | 'cart'
}

/** How a refused or failed place-order call is explained and what the customer can do next. */
export function placeOrderProblem(error: unknown): PlaceOrderProblem {
  const code = error instanceof ApiError ? error.code : ''
  const problem = (kind: PlaceOrderProblem['kind'], messageKey: MessageKey): PlaceOrderProblem => ({
    kind,
    message: en[messageKey],
    messageKey,
  })
  if (code === 'ORDER_ADMISSION_LIMIT') return problem('retry', 'checkout.busy')
  if (code === 'ORDER_STILL_PROCESSING') return problem('retry', 'checkout.stillProcessing')
  if (code === 'QUOTE_EXPIRED' || code === 'QUOTE_NOT_FOUND')
    return problem('new-quote', 'my.place.quoteExpired')
  if (code === 'QUOTE_CHANGED' || code === 'QUOTE_INVALID')
    return problem('new-quote', 'my.place.quoteChanged')
  if (code === 'ADDRESS_NOT_FOUND') return problem('new-quote', 'my.place.addressGone')
  if (code === 'OUT_OF_STOCK') return problem('cart', 'my.place.outOfStock')
  if (code.startsWith('VOUCHER_')) return problem('new-quote', 'my.place.voucher')
  if (code === 'IDEMPOTENCY_KEY_REUSED') return problem('new-quote', 'my.place.keyReused')
  if (code === 'COD_CEILING_EXCEEDED') return problem('retry', 'my.place.codCeiling')
  if (code === 'COD_VELOCITY_LIMIT_EXCEEDED') return problem('retry', 'my.place.codVelocity')
  return problem('retry', 'my.place.fallback')
}

const CANCEL_PROBLEMS: Record<string, MessageKey> = {
  ORDER_HANDED_OVER: 'my.cancel.handedOver',
  ORDER_BEING_PACKED: 'my.cancel.beingPacked',
  PAYMENT_UNRESOLVED: 'my.cancel.paymentUnresolved',
  ORDER_NOT_CANCELLABLE: 'my.cancel.notCancellable',
}

/** How a refused or failed cancel call is explained. Never shows the service's own message. */
export function cancelProblem(error: unknown, t: Translator = english): string {
  const code = error instanceof ApiError ? error.code : ''
  return t(CANCEL_PROBLEMS[code] ?? 'my.cancel.fallback')
}

export const orderStatusLabel = (status: OrderStatus, t: Translator = english): string =>
  t(`my.orderStatus.${status}`)
