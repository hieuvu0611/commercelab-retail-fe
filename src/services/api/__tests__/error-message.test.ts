import { translate, type I18nContextValue } from '@/i18n'
import { apiErrorMessage } from '../error-message'
import { ApiError } from '../api-error'

const vi: I18nContextValue['t'] = (key, params) => translate('vi', key, params)

const refused = (code: string, message: string) =>
  new ApiError({ kind: 'http', status: 409, code, message })

describe('apiErrorMessage', () => {
  it('words a known code in the language of the page instead of the server text', () => {
    expect(apiErrorMessage(refused('OUT_OF_STOCK', 'Some items are no longer in stock'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'Một số sản phẩm không còn hàng'
    )
  })

  it('keeps the server detail after a translated lead when the detail says what is wrong', () => {
    expect(apiErrorMessage(refused('FORBIDDEN', 'Needs a PROCUREMENT_MGR'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'Không được phép: Needs a PROCUREMENT_MGR'
    )
  })

  it('reads the code of any error that carries one', () => {
    const error = Object.assign(new Error('Cash on the server'), { code: 'INSUFFICIENT_CASH_TENDERED' })
    expect(apiErrorMessage(error, vi, 'apiError.UNKNOWN_ERROR')).toBe('Số tiền khách đưa ít hơn tổng tiền đơn hàng')
  })

  it('words an unnamed HTTP failure by its status', () => {
    expect(apiErrorMessage(refused('HTTP_502', 'Request failed with status 502'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'Yêu cầu thất bại (mã 502)'
    )
  })

  it('falls back to the server message for a code it does not know', () => {
    expect(apiErrorMessage(refused('BRAND_NEW_CODE', 'Something specific'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'Something specific'
    )
  })

  it('keeps the server explanation of an HTTP failure that carries one', () => {
    expect(apiErrorMessage(refused('HTTP_409', 'This refund has already been paid'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'This refund has already been paid'
    )
  })

  it('leads the generic conflict and bad request codes in the page language', () => {
    expect(apiErrorMessage(refused('CONFLICT', 'Already paid'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'Không thực hiện được do trạng thái hiện tại: Already paid'
    )
    expect(apiErrorMessage(refused('INVALID_REQUEST', 'A reason is required'), vi, 'apiError.UNKNOWN_ERROR')).toBe(
      'Yêu cầu không hợp lệ: A reason is required'
    )
  })

  it('shows the message of a failure that has no code, else the fallback wording', () => {
    expect(apiErrorMessage(new Error('Metrics service down'), vi, 'apiError.UNKNOWN_ERROR')).toBe('Metrics service down')
    expect(apiErrorMessage('boom', vi, 'apiError.UNKNOWN_ERROR')).toBe('Đã xảy ra lỗi ngoài dự kiến')
  })
})
