import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReplenishmentRequest } from '@/types/procurement'

let sessionState: { data: unknown; status: string }
const api = {
  listLowStock: jest.fn(),
  listReplenishmentRequests: jest.fn(),
  listSuppliers: jest.fn(),
  setReorderLevel: jest.fn(),
  raiseReplenishment: jest.fn(),
  decideReplenishment: jest.fn(),
  orderReplenishment: jest.fn(),
  cancelReplenishment: jest.fn(),
}

jest.mock('next-auth/react', () => ({ useSession: () => sessionState }))
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
jest.mock('@/procurement/procurement-api', () => ({
  SUPPLIERS_KEY: ['suppliers'],
  PURCHASE_ORDERS_KEY: ['orders'],
  LOW_STOCK_KEY: ['low-stock'],
  REPLENISHMENTS_KEY: ['replenishments'],
  listSuppliers: () => api.listSuppliers(),
  listLowStock: (warehouseId: string) => api.listLowStock(warehouseId),
  listReplenishmentRequests: (warehouseId: string) => api.listReplenishmentRequests(warehouseId),
  setReorderLevel: (payload: unknown) => api.setReorderLevel(payload),
  raiseReplenishment: (payload: unknown) => api.raiseReplenishment(payload),
  decideReplenishment: (payload: unknown) => api.decideReplenishment(payload),
  orderReplenishment: (payload: unknown) => api.orderReplenishment(payload),
  cancelReplenishment: (payload: unknown) => api.cancelReplenishment(payload),
}))

import { ReplenishmentAdmin } from '../replenishment-admin'

const request = (over: Partial<ReplenishmentRequest> = {}): ReplenishmentRequest => ({
  requestId: 'RR-1',
  warehouseId: 'WH-HCM-01',
  skuId: 'SKU-A',
  quantity: 8,
  reason: 'Peak season',
  status: 'PENDING',
  requestedBy: 'maker',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...over,
})

const signIn = (role: string, id = 'viewer', warehouseScopes = ['ALL']) => {
  sessionState = { data: { user: { id, roles: [role], warehouseScopes } }, status: 'authenticated' }
}

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ReplenishmentAdmin />
    </QueryClientProvider>
  )

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.listLowStock.mockImplementation(async (warehouseId: string) => [
    { skuId: 'SKU-A', warehouseId, available: 2, reorderLevel: 5, customLevel: false },
  ])
  api.listReplenishmentRequests.mockResolvedValue([])
  api.listSuppliers.mockResolvedValue([{ supplierId: 'SUP-1', name: 'Everest', code: 'EV' }])
})

describe('ReplenishmentAdmin', () => {
  it('raises a request prefilled from a low-stock row', async () => {
    signIn('WAREHOUSE_STAFF', 'staff', ['WH-HN-01'])
    api.raiseReplenishment.mockResolvedValue(request())
    open()

    await userEvent.click(await screen.findByRole('button', { name: /request restock for SKU-A/i }))
    expect(screen.getByLabelText(/quantity to order/i)).toHaveValue(8)
    await userEvent.type(screen.getByLabelText(/reason/i), 'Peak season')
    await userEvent.click(screen.getByRole('button', { name: /send request/i }))

    await waitFor(() =>
      expect(api.raiseReplenishment).toHaveBeenCalledWith({
        warehouseId: 'WH-HN-01',
        skuId: 'SKU-A',
        quantity: 8,
        reason: 'Peak season',
      })
    )
    expect(api.listLowStock).toHaveBeenCalledWith('WH-HN-01')
  })

  it('saves an edited reorder level', async () => {
    signIn('PROCUREMENT')
    api.setReorderLevel.mockResolvedValue(undefined)
    open()

    const level = await screen.findByRole('spinbutton', { name: /reorder level for SKU-A/i })
    await userEvent.clear(level)
    await userEvent.type(level, '12')
    await userEvent.click(screen.getByRole('button', { name: /save reorder level for SKU-A/i }))

    await waitFor(() =>
      expect(api.setReorderLevel).toHaveBeenCalledWith({ warehouseId: 'WH-HCM-01', skuId: 'SKU-A', reorderLevel: 12 })
    )
  })

  it('sets a level for a SKU that is not on the low-stock list and shows why it failed', async () => {
    signIn('PROCUREMENT')
    api.listLowStock.mockResolvedValue([])
    api.setReorderLevel.mockRejectedValueOnce(new Error('no stock record for this SKU in this warehouse'))
    api.setReorderLevel.mockResolvedValue(undefined)
    open()

    await userEvent.type(await screen.findByLabelText(/^SKU to watch$/i), ' SKU-Z ')
    await userEvent.type(screen.getByLabelText(/^new reorder level$/i), '60')
    await userEvent.click(screen.getByRole('button', { name: /set level/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/no stock record/i)
    await userEvent.click(screen.getByRole('button', { name: /set level/i }))

    await waitFor(() =>
      expect(api.setReorderLevel).toHaveBeenLastCalledWith({ warehouseId: 'WH-HCM-01', skuId: 'SKU-Z', reorderLevel: 60 })
    )
  })

  it('lets another approver decide but not the requester', async () => {
    api.listReplenishmentRequests.mockResolvedValue([request()])
    signIn('OPS_MGR', 'maker')
    const view = open()
    expect(await screen.findByText(/another person must decide/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /approve request RR-1/i })).not.toBeInTheDocument()
    view.unmount()

    signIn('FINANCE_MGR', 'checker')
    api.decideReplenishment.mockResolvedValue(request({ status: 'APPROVED' }))
    open()
    await userEvent.click(await screen.findByRole('button', { name: /approve request RR-1/i }))
    await userEvent.click(screen.getByRole('button', { name: /confirm approval/i }))

    await waitFor(() =>
      expect(api.decideReplenishment).toHaveBeenCalledWith({ requestId: 'RR-1', action: 'approve', note: '' })
    )
  })

  it('turns an approved request into a purchase order and links it', async () => {
    api.listReplenishmentRequests.mockResolvedValue([
      request({ status: 'APPROVED' }),
      request({ requestId: 'RR-2', skuId: 'SKU-B', status: 'ORDERED', poId: 'PO-9' }),
    ])
    api.orderReplenishment.mockResolvedValue(request({ status: 'ORDERED', poId: 'PO-10' }))
    signIn('PROCUREMENT', 'buyer')
    open()

    expect(await screen.findByRole('link', { name: 'PO-9' })).toHaveAttribute('href', '/admin/purchasing/orders/PO-9')
    await userEvent.click(screen.getByRole('button', { name: /create purchase order for RR-1/i }))
    await userEvent.type(screen.getByLabelText(/unit cost/i), '1500')
    await userEvent.click(screen.getByRole('button', { name: /^create order$/i }))

    await waitFor(() =>
      expect(api.orderReplenishment).toHaveBeenCalledWith({
        requestId: 'RR-1',
        supplierId: 'SUP-1',
        unitCostVnd: 1500,
        notes: 'Peak season',
      })
    )
  })

  it('cancels an approved request with a reason', async () => {
    api.listReplenishmentRequests.mockResolvedValue([request({ status: 'APPROVED' })])
    api.cancelReplenishment.mockResolvedValue(request({ status: 'CANCELLED' }))
    signIn('WAREHOUSE_STAFF', 'maker')
    open()

    await userEvent.click(await screen.findByRole('button', { name: /cancel request RR-1/i }))
    await userEvent.type(screen.getByLabelText(/why is it cancelled/i), 'No longer needed')
    await userEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }))

    await waitFor(() =>
      expect(api.cancelReplenishment).toHaveBeenCalledWith({ requestId: 'RR-1', reason: 'No longer needed' })
    )
  })

  it('offers no cancellation to someone who neither raised nor approves, and words a superseded request', async () => {
    api.listReplenishmentRequests.mockResolvedValue([
      request({ status: 'APPROVED' }),
      request({ requestId: 'RR-2', status: 'CANCELLED', cancellationCode: 'SUPERSEDED_AFTER_PO_REJECTION' }),
    ])
    signIn('PROCUREMENT', 'someone-else')
    open()

    expect(await screen.findByText(/purchase order was rejected and a newer request/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancel request/i })).not.toBeInTheDocument()
  })

  it('opens the warehouse of a linked request and marks its row', async () => {
    api.listReplenishmentRequests.mockResolvedValue([request({ warehouseId: 'WH-HN-01' })])
    signIn('PROCUREMENT')
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ReplenishmentAdmin linkedWarehouseId="WH-HN-01" linkedRequestId="RR-1" />
      </QueryClientProvider>
    )

    expect(await screen.findByRole('row', { current: true })).toHaveTextContent('Peak season')
    expect(api.listReplenishmentRequests).toHaveBeenCalledWith('WH-HN-01')
  })
})
