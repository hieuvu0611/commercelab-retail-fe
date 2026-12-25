import { createMockInventoryState } from '@/inventory/mock-inventory'
import { handleProcurementMock } from '../mock-procurement'
import { resetMockProcurementState } from '../mock-procurement-state'
import { handleReplenishmentMock } from '../mock-replenishment'
import type { LowStockItem, ReplenishmentRequest } from '@/types/procurement'

const BASE = '/api/v1/admin/procurement'
const SKU = 'CITY-BACKPACK-BLACK-25-L'

function setup() {
  const state = resetMockProcurementState()
  const inventory = createMockInventoryState()
  const call = (method: string, path: string, userId: string, body?: unknown, query?: Record<string, string>) =>
    handleReplenishmentMock({ method, path: `${BASE}${path}`, body, query }, userId, state, inventory)!
  const data = <T,>(response: { body: unknown }) => (response.body as { data: T }).data
  return { state, call, data }
}

describe('replenishment mock', () => {
  it('lists stock at or below the reorder level and honours a custom level', () => {
    const { call, data } = setup()
    const list = () =>
      data<LowStockItem[]>(call('GET', '/low-stock', 'staff', undefined, { warehouseId: 'WH-HCM-01' }))
    expect(list().find((row) => row.skuId === SKU)).toMatchObject({ available: 3, reorderLevel: 3, customLevel: false })

    call('PUT', '/reorder-levels', 'staff', { warehouseId: 'WH-HCM-01', skuId: SKU, reorderLevel: 1 })

    expect(list().find((row) => row.skuId === SKU)).toBeUndefined()
  })

  it('lists a well-stocked SKU once its level is raised above the sellable quantity', () => {
    const { call, data } = setup()
    const sku = 'BP-CITY-BLK-20L'
    const find = () =>
      data<LowStockItem[]>(call('GET', '/low-stock', 'staff', undefined, { warehouseId: 'WH-HCM-01' })).find(
        (row) => row.skuId === sku
      )
    expect(find()).toBeUndefined()

    call('PUT', '/reorder-levels', 'staff', { warehouseId: 'WH-HCM-01', skuId: sku, reorderLevel: 80 })

    expect(find()).toMatchObject({ available: 70, reorderLevel: 80, customLevel: true })
  })

  it('needs a second person, then turns an approved request into one purchase order', () => {
    const { call, data, state } = setup()
    const raise = () =>
      call('POST', '/replenishment-requests', 'maker', { warehouseId: 'WH-HCM-01', skuId: SKU, quantity: 8, reason: 'low' })
    const { requestId } = data<ReplenishmentRequest>(raise())
    const path = `/replenishment-requests/${requestId}`
    const convert = () => call('POST', `${path}/purchase-order`, 'buyer', { supplierId: 'SUP-HYDRO-01', unitCostVnd: 1000 })

    expect(raise().status).toBe(409)
    expect(convert().status).toBe(409)
    expect(call('POST', `${path}/approve`, 'maker', {}).status).toBe(403)
    expect(call('POST', `${path}/approve`, 'checker', {}).status).toBe(200)

    const ordered = data<ReplenishmentRequest>(convert())

    expect(ordered.status).toBe('ORDERED')
    expect(state.purchaseOrders.get(ordered.poId!)).toMatchObject({
      status: 'PENDING_APPROVAL',
      createdBy: 'buyer',
      totalAmountVnd: 8000,
      warehouseId: 'WH-HCM-01',
    })
    expect(convert().status).toBe(409)
  })

  it('cancels an approved request and reopens one whose purchase order is rejected', () => {
    const { call, data, state } = setup()
    const body = { warehouseId: 'WH-HCM-01', skuId: SKU, quantity: 8, reason: 'low' }
    const { requestId } = data<ReplenishmentRequest>(call('POST', '/replenishment-requests', 'maker', body))
    const path = `/replenishment-requests/${requestId}`
    call('POST', `${path}/approve`, 'checker', {})
    const ordered = data<ReplenishmentRequest>(
      call('POST', `${path}/purchase-order`, 'buyer', { supplierId: 'SUP-HYDRO-01', unitCostVnd: 1000 })
    )
    expect(state.purchaseOrders.get(ordered.poId!)?.replenishmentRequestId).toBe(requestId)

    handleProcurementMock(
      { method: 'POST', path: `${BASE}/orders/${ordered.poId}/reject`, body: { reason: 'price' } },
      'checker',
      state,
      ['OPS_MGR']
    )
    expect(state.replenishments.get(requestId)).toMatchObject({ status: 'APPROVED', poId: undefined })

    expect(call('POST', `${path}/cancel`, 'maker', { reason: 'not needed' }).status).toBe(200)
    expect(state.replenishments.get(requestId)).toMatchObject({ status: 'CANCELLED', cancellationReason: 'not needed' })
    expect(call('POST', `${path}/cancel`, 'maker', { reason: 'again' }).status).toBe(409)
    expect(call('POST', '/replenishment-requests', 'maker', body).status).toBe(201)
  })
})
