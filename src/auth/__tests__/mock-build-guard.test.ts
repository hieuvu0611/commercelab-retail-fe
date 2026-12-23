import { describe, expect, it } from '@jest/globals'
import { assertNoMockInProduction } from '../mock-build-guard'

const productionMock = { NODE_ENV: 'production', NEXT_PUBLIC_MOCK_MODE: 'true' }

describe('assertNoMockInProduction', () => {
  it('refuses a production build with mock mode on', () => {
    expect(() => assertNoMockInProduction(productionMock)).toThrow('ALLOW_MOCK_IN_PRODUCTION')
  })

  it.each([
    ['the operator allows it', { ...productionMock, ALLOW_MOCK_IN_PRODUCTION: 'true' }],
    ['mock mode is off', { NODE_ENV: 'production', NEXT_PUBLIC_MOCK_MODE: 'false' }],
    ['the build is not production', { NODE_ENV: 'development', NEXT_PUBLIC_MOCK_MODE: 'true' }],
  ])('passes when %s', (_reason, env) => {
    expect(() => assertNoMockInProduction(env)).not.toThrow()
  })
})
