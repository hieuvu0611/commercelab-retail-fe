import { handleMockApi } from '../mock-api'

describe('mock backoffice routes use the paths the application sends', () => {
  it.each([
    '/admin/procurement/suppliers',
    '/admin/procurement/orders',
    '/admin/procurement/low-stock',
    '/admin/procurement/replenishment-requests',
    '/admin/ledger/accounts',
    '/admin/ledger/discrepancies',
  ])('answers %s instead of not found', (path) => {
    const response = handleMockApi({ method: 'GET', path, authorization: null, query: { warehouseId: 'WH-HCM-01' } })

    expect(response.status).not.toBe(404)
  })
})
