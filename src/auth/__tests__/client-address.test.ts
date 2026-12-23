import { afterEach, describe, expect, it } from '@jest/globals'
import { clientAddress, forwardedClientAddress } from '../client-address'

describe('clientAddress', () => {
  it('takes the entry written by the outermost trusted proxy', () => {
    expect(clientAddress('192.0.2.1, 203.0.113.9', 1)).toBe('203.0.113.9')
    expect(clientAddress('192.0.2.1, 203.0.113.9, 10.0.0.1', 2)).toBe('203.0.113.9')
  })

  it('returns nothing without trusted hops, without a header or with too few entries', () => {
    expect(clientAddress('203.0.113.9', 0)).toBeUndefined()
    expect(clientAddress(undefined, 1)).toBeUndefined()
    expect(clientAddress(null, 1)).toBeUndefined()
    expect(clientAddress('203.0.113.9', 2)).toBeUndefined()
  })
})

describe('forwardedClientAddress', () => {
  afterEach(() => {
    delete process.env.TRUSTED_PROXY_HOPS
  })

  it('forwards nothing by default', () => {
    expect(forwardedClientAddress('203.0.113.9')).toBeUndefined()
  })

  it('reads the number of trusted proxies from TRUSTED_PROXY_HOPS', () => {
    process.env.TRUSTED_PROXY_HOPS = '1'
    expect(forwardedClientAddress('192.0.2.1, 203.0.113.9')).toBe('203.0.113.9')
  })
})
