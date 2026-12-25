import { translate, type I18nContextValue } from '@/i18n'
import type { NotificationItem } from '../types'
import { notificationCategory, notificationWording } from '../wording'

const vi: I18nContextValue['t'] = (key, params) => translate('vi', key, params)
const en: I18nContextValue['t'] = (key, params) => translate('en', key, params)

const item = (metadata?: Record<string, unknown>): NotificationItem => ({
  notificationId: 'N-1',
  eventId: 'E-1',
  recipientId: 'user-lan',
  channel: 'IN_APP',
  category: 'ORDER',
  title: 'Server title',
  message: 'Server message',
  isRead: false,
  createdAt: '2026-11-15T10:00:00Z',
  ...(metadata && { metadata }),
})

const CODES = [
  'ORDER_RECEIVED',
  'ORDER_RECEIVED_PREPAID',
  'PAYMENT_CHECKING',
  'ORDER_CONFIRMED',
  'ORDER_CLOSED_UNVERIFIED',
  'ORDER_NOT_COMPLETED',
  'LATE_REFUND_DUE',
  'REFUND_PAID',
  'ORDER_CANCELLED',
  'ORDER_CANCELLED_REFUND_DUE',
  'CANCEL_REJECTED',
  'PARCEL_HANDED_OVER',
  'PARCEL_DELIVERED',
  'DELIVERY_PROBLEM',
]

describe('notificationWording', () => {
  it.each(CODES)('words %s from its code and parameters in both languages', (code) => {
    for (const t of [en, vi]) {
      const wording = notificationWording(item({ code, orderId: 'O-9', amountVnd: 660000 }), t)
      expect(wording.title).not.toBe('Server title')
      expect(wording.message).toContain('O-9')
      expect(wording.message).not.toMatch(/\{\w+\}/)
    }
  })

  it('puts the order number and the amount into the sentence', () => {
    const wording = notificationWording(item({ code: 'REFUND_PAID', orderId: 'O-9', amountVnd: 660000 }), vi)
    expect(wording.title).toBe('Đã hoàn tiền')
    expect(wording.message).toMatch(/^Đã hoàn 660\.000\s₫ cho đơn O-9\.$/)
  })

  it.each([
    ['no metadata', undefined],
    ['an unknown code', { code: 'SOMETHING_NEW', orderId: 'O-9' }],
    ['no order number', { code: 'ORDER_CONFIRMED' }],
    ['a missing amount', { code: 'REFUND_PAID', orderId: 'O-9' }],
  ])('shows the server text for %s', (_, metadata) => {
    expect(notificationWording(item(metadata), vi)).toEqual({ title: 'Server title', message: 'Server message' })
  })

  it('words the category badge and keeps an unknown one readable', () => {
    expect(notificationCategory('SHIPMENT', vi)).toBe('Giao hàng')
    expect(notificationCategory('STOCK_ALERT', vi)).toBe('STOCK ALERT')
  })

  it.each([
    [{ code: 'CASE_NEEDS_OWNER', caseId: 'CASE-1' }, 'CASE-1'],
    [{ code: 'CASE_SLA_OVERDUE', caseId: 'CASE-1' }, 'CASE-1'],
    [{ code: 'APPROVAL_PENDING', requestId: 'APP-1', subject: 'RETURN_REFUND', amountVnd: 660000 }, 'APP-1'],
    [{ code: 'APPROVAL_APPROVED', requestId: 'APP-1', subject: 'EXCEPTION_REFUND', amountVnd: 660000 }, 'APP-1'],
    [{ code: 'APPROVAL_REJECTED', requestId: 'ADJ-1', subject: 'STOCK_ADJUSTMENT' }, 'ADJ-1'],
  ])('words the staff alert %j in both languages', (metadata, subjectId) => {
    for (const t of [en, vi]) {
      const wording = notificationWording(item(metadata), t)
      expect(wording.title).not.toBe('Server title')
      expect(wording.message).toContain(subjectId)
      expect(wording.message).not.toMatch(/\{\w+\}/)
    }
  })

  it('keeps the server text for a staff alert stored without a code', () => {
    expect(notificationWording(item({ caseId: 'CASE-1' }), vi)).toEqual({
      title: 'Server title',
      message: 'Server message',
    })
  })
})
