import { en } from '@/i18n/dictionaries/en'
import { vi } from '@/i18n/dictionaries/vi'
import { voucherMessageKey } from '../voucher-box'

describe('voucherMessageKey', () => {
  it.each([
    'VOUCHER_NOT_FOUND',
    'VOUCHER_NOT_ACTIVE',
    'VOUCHER_NOT_STARTED',
    'VOUCHER_EXPIRED',
    'VOUCHER_EXHAUSTED',
    'VOUCHER_LIMIT_REACHED',
  ])('explains %s in words in both languages', (reason) => {
    const key = voucherMessageKey(reason)
    expect(en[key]).not.toMatch(/VOUCHER_/)
    expect(vi[key]).not.toMatch(/VOUCHER_/)
    expect(key).not.toBe(voucherMessageKey('SOMETHING_NEW'))
  })
})
