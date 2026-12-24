import { en } from '@/i18n/dictionaries/en'
import { ApiError } from '@/services/api/api-error'
import { placeOrderProblem } from '../order-state'

it('tells the customer to retry while the order is still being processed', () => {
  const error = new ApiError({ kind: 'http', status: 409, code: 'ORDER_STILL_PROCESSING', message: 'server text' })

  expect(placeOrderProblem(error)).toEqual({
    kind: 'retry',
    message: en['checkout.stillProcessing'],
    messageKey: 'checkout.stillProcessing',
  })
})
