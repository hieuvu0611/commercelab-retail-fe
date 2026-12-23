import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ShipmentDetail, ShipmentStatus } from '@/types/fulfillment'

const api = {
  getShipment: jest.fn(),
  receiveReturnedShipment: jest.fn(),
  redeliverShipment: jest.fn(),
}
let roles: string[]

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 's', roles, warehouseScopes: ['ALL'] } }, status: 'authenticated' }),
}))
jest.mock('@/fulfillment/shipments-api', () => ({
  SHIPMENTS_KEY: ['staff-shipments'],
  shipmentKey: (id: string) => ['staff-shipment', id],
  getShipment: (...a: unknown[]) => api.getShipment(...a),
  receiveReturnedShipment: (...a: unknown[]) => api.receiveReturnedShipment(...a),
  redeliverShipment: (...a: unknown[]) => api.redeliverShipment(...a),
}))
jest.mock('../stop-alert-banner', () => ({ StopAlertBanner: () => null }))

import { ShipmentAdminDetail } from '../shipment-detail'

const parcel = (status: ShipmentStatus, stopAllowed = false): ShipmentDetail => ({
  shipmentId: 'SHP-O-001',
  orderId: 'O-001',
  warehouseId: 'WH-HCM-01',
  status,
  totalParcels: 2,
  stopAllowed,
  paymentMethod: 'PREPAID',
  itemCount: 1,
  version: 5,
  createdAt: '2026-11-15T10:00:00.000Z',
  handedOverAt: null,
  deliveredAt: null,
  returnWindowEndsAt: null,
  failureReason: null,
  lines: [{ skuId: 'BP-1', orderedQuantity: 1, pickedQuantity: 1 }],
})

const show = async (role: string, status: ShipmentStatus, stopAllowed = false) => {
  roles = [role]
  api.getShipment.mockResolvedValue(parcel(status, stopAllowed))
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ShipmentAdminDetail shipmentId="SHP-O-001" />
    </QueryClientProvider>
  )
  await screen.findByRole('heading', { name: 'Shipment SHP-O-001' })
}
const button = (name: string) => screen.queryByRole('button', { name })

describe('delivery follow-up', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['DELIVERY_COORD', 'DELIVERY_FAILED', 'Redeliver', true],
    ['WAREHOUSE_STAFF', 'DELIVERY_FAILED', 'Redeliver', false],
    ['DELIVERY_COORD', 'IN_TRANSIT', 'Delivery failed', true],
    ['WAREHOUSE_STAFF', 'RETURN_TO_SENDER', 'Receive parcel', true],
    ['DELIVERY_COORD', 'RETURN_TO_SENDER', 'Receive parcel', false],
    ['DELIVERY_COORD', 'PACKED', 'Hand over to carrier', false],
    ['DELIVERY_COORD', 'PENDING_PICK', 'Report a shortage', false],
  ] as const)('%s on %s offers %s: %s', async (role, status, name, offered) => {
    await show(role, status)
    expect(button(name) !== null).toBe(offered)
  })

  it.each([true, false])('offers to stop a blocked parcel only when the service allows it: %s', async (allowed) => {
    await show('WAREHOUSE_STAFF', 'PICK_BLOCKED', allowed)
    expect(button('Stop blocked parcel') !== null).toBe(allowed)
  })

  it('refuses counts above the returned units and sends matching ones', async () => {
    const user = userEvent.setup()
    api.receiveReturnedShipment.mockResolvedValue(parcel('RETURNED_TO_WAREHOUSE'))
    await show('WAREHOUSE_STAFF', 'RETURN_TO_SENDER')
    const passed = screen.getByRole('spinbutton', { name: 'Passed BP-1' })

    await user.clear(passed)
    await user.type(passed, '2')
    await user.click(screen.getByRole('button', { name: 'Receive parcel' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Passed plus failed must equal 1')
    expect(api.receiveReturnedShipment).not.toHaveBeenCalled()

    await user.clear(passed)
    await user.type(passed, '1')
    await user.click(screen.getByRole('button', { name: 'Receive parcel' }))
    await waitFor(() =>
      expect(api.receiveReturnedShipment).toHaveBeenCalledWith('SHP-O-001', 5, [
        { skuId: 'BP-1', passedQuantity: 1, failedQuantity: 0 },
      ])
    )
  })
})
