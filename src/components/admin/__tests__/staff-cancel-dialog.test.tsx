import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrderStatus } from '@/types/order'

const api = { getStaffOrder: jest.fn(), cancelOrderByStaff: jest.fn(), openUndeliveredRefund: jest.fn() }
const listOrderShipments = jest.fn()
let roles: string[]

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 's', roles } }, status: 'authenticated' }),
}))
jest.mock('@/orders/staff-orders-api', () => ({
  STAFF_ORDERS_KEY: ['staff-orders'],
  staffOrderKey: (id: string) => ['staff-order', id],
  STAFF_CANCEL_REASONS: [
    { code: 'CUSTOMER_REQUEST', label: 'Customer asked to cancel' },
    { code: 'CUSTOMER_REFUSED', label: 'Customer refused or absent' },
  ],
  getStaffOrder: (...a: unknown[]) => api.getStaffOrder(...a),
  cancelOrderByStaff: (...a: unknown[]) => api.cancelOrderByStaff(...a),
  openUndeliveredRefund: (...a: unknown[]) => api.openUndeliveredRefund(...a),
  listStaffOrders: jest.fn(),
}))
jest.mock('@/fulfillment/shipments-api', () => ({
  listOrderShipments: (...a: unknown[]) => listOrderShipments(...a),
}))

import { OrderAdminDetail } from '../orders-admin'

const show = async (status: OrderStatus, parcels: string[] = [], role = 'SUPPORT_AGENT') => {
  roles = [role]
  api.getStaffOrder.mockResolvedValue({
    orderId: 'O-001',
    status,
    paymentMethod: 'PREPAID',
    paymentStatus: 'CAPTURED',
    createdAt: '2026-11-15T10:00:00.000Z',
    lines: [],
    refundObligationVnd: 0,
    subtotalVnd: 0,
    discountVnd: 0,
    shippingFeeVnd: 0,
    totalPayableVnd: 0,
    shipTo: null,
  })
  listOrderShipments.mockResolvedValue(
    parcels.map((parcelStatus, index) => ({
      shipmentId: `SHP-O-001-${index + 1}`,
      warehouseId: 'WH-HCM-01',
      status: parcelStatus,
      itemCount: 1,
    }))
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <OrderAdminDetail orderId="O-001" />
    </QueryClientProvider>
  )
  await screen.findByRole('heading', { name: 'Order O-001' })
  if (parcels.length > 0) await screen.findByText(new RegExp(`Fulfillment parcels`))
}

describe('staff order actions', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['CONFIRMED', [], 'SUPPORT_AGENT', true],
    ['IN_FULFILLMENT', ['DELIVERED', 'IN_TRANSIT'], 'SUPPORT_AGENT', false],
    ['DELIVERED', [], 'SUPPORT_AGENT', false],
    ['CANCELLED', [], 'SUPPORT_AGENT', false],
    ['CONFIRMED', [], 'WAREHOUSE_MGR', false],
  ] as const)('cancel on %s with %j for %s: %s', async (status, parcels, role, offered) => {
    await show(status, [...parcels], role)
    expect(screen.queryByRole('button', { name: 'Cancel order' }) !== null).toBe(offered)
  })

  it('cancels with the chosen reason and note, and Escape closes the dialog', async () => {
    const user = userEvent.setup()
    api.cancelOrderByStaff.mockResolvedValue(undefined)
    await show('CONFIRMED')

    await user.click(screen.getByRole('button', { name: 'Cancel order' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel order' }))
    await user.selectOptions(screen.getByLabelText('Reason'), 'CUSTOMER_REFUSED')
    await user.type(screen.getByLabelText('Note'), 'nobody home')
    await user.click(screen.getByRole('button', { name: 'Cancel the order' }))

    await waitFor(() =>
      expect(api.cancelOrderByStaff).toHaveBeenCalledWith('O-001', {
        reasonCode: 'CUSTOMER_REFUSED',
        note: 'nobody home',
      })
    )
  })

  it('refunds a returned parcel while another is delivered and links the case', async () => {
    const user = userEvent.setup()
    api.openUndeliveredRefund.mockResolvedValue({ returnId: 'RET-UND-SHP-O-001-2' })
    await show('IN_FULFILLMENT', ['DELIVERED', 'RETURNED_TO_WAREHOUSE'])

    await user.click(screen.getByRole('checkbox', { name: 'Seller fault' }))
    await user.click(screen.getByRole('button', { name: /Refund undelivered units of SHP-O-001-2/ }))

    expect(await screen.findByRole('link', { name: /RET-UND-SHP-O-001-2/ })).toHaveAttribute(
      'href',
      '/admin/returns/RET-UND-SHP-O-001-2'
    )
    expect(api.openUndeliveredRefund).toHaveBeenCalledWith('O-001', {
      shipmentId: 'SHP-O-001-2',
      sellerFault: true,
    })
  })
})
