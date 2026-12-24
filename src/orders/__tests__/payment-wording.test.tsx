import { describePayment } from '../order-state'
import type { Order } from '@/types/order'

const vietnamese = /[ăâđêôơưĂÂĐÊÔƠƯáàảãạéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/
const cod = (paymentStatus: string) =>
  ({
    orderId: 'O-1',
    paymentMethod: 'COD',
    paymentStatus,
    status: 'CONFIRMED',
    totalPayableVnd: 570000,
  }) as unknown as Order

describe('cash on delivery wording', () => {
  it.each(['COD_PENDING', 'COLLECTED', 'COD_CANCELLED'])(
    'speaks one language for %s',
    (paymentStatus) => {
      const view = describePayment(cod(paymentStatus))
      expect(`${view.title} ${view.body}`).not.toMatch(vietnamese)
    }
  )
})
