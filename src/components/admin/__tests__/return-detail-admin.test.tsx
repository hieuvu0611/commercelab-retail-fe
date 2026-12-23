import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BackofficeReturnDetail } from '@/types/returns'

let sessionState: { data: unknown; status: string }
const api = {
  getBackofficeReturn: jest.fn(),
  receiveBackofficeReturn: jest.fn(),
  submitQcBackofficeReturn: jest.fn(),
  disburseRefund: jest.fn(),
  listApprovals: jest.fn(),
  requestRefundApproval: jest.fn(),
  decideApproval: jest.fn(),
  rejectBackofficeReturn: jest.fn(),
  approveBackofficeReturn: jest.fn(),
  createExchangeOrder: jest.fn(),
  decideReturnRefund: jest.fn(),
}

jest.mock('next-auth/react', () => ({ useSession: () => sessionState }))
jest.mock('@/returns/backoffice-returns-api', () => ({
  staffReturnKey: (id: string) => ['staff-return', id],
  STAFF_RETURNS_KEY: ['staff-returns'],
  STAFF_APPROVALS_KEY: ['staff-approvals'],
  getBackofficeReturn: (...args: unknown[]) => api.getBackofficeReturn(...args),
  receiveBackofficeReturn: (...args: unknown[]) => api.receiveBackofficeReturn(...args),
  submitQcBackofficeReturn: (...args: unknown[]) => api.submitQcBackofficeReturn(...args),
  disburseRefund: (...args: unknown[]) => api.disburseRefund(...args),
  listApprovals: (...args: unknown[]) => api.listApprovals(...args),
  requestRefundApproval: (...args: unknown[]) => api.requestRefundApproval(...args),
  decideApproval: (...args: unknown[]) => api.decideApproval(...args),
  rejectBackofficeReturn: (...args: unknown[]) => api.rejectBackofficeReturn(...args),
  approveBackofficeReturn: (...args: unknown[]) => api.approveBackofficeReturn(...args),
  createExchangeOrder: (...args: unknown[]) => api.createExchangeOrder(...args),
  decideReturnRefund: (...args: unknown[]) => api.decideReturnRefund(...args),
}))
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

import { ReturnDetailAdmin } from '../return-detail-admin'

const STAFF = {
  user: { id: 's1', name: 'Support Lead', email: 'lead@shop.vn', roles: ['SUPPORT_LEAD'], warehouseScopes: ['ALL'] },
}

const mockDetail: BackofficeReturnDetail = {
  returnId: 'RMA-001',
  orderId: 'O-001',
  userId: 'user-1',
  warehouseId: 'WH-HCM-01',
  status: 'REQUESTED',
  reason: 'DEFECTIVE',
  lines: [
    {
      skuId: 'BP-1',
      skuName: 'Backpack Explorer',
      quantity: 1,
      receivedQuantity: 0,
      passedQuantity: 0,
      failedQuantity: 0,
      allocatedUnitPaidVnd: 270000,
    },
  ],
  createdAt: '2026-11-16T10:00:00.000Z',
  updatedAt: '2026-11-16T10:00:00.000Z',
  refund: null,
  rejectionNote: '',
  history: [{ at: '2026-11-16T10:00:00.000Z', type: 'REQUESTED', actor: 'customer' }],
}

describe('ReturnDetailAdmin', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    sessionState = { data: STAFF, status: 'authenticated' }
    api.listApprovals.mockResolvedValue([])
    jest.clearAllMocks()
  })

  it('renders RMA details and allows receiving parcel', async () => {
    const user = userEvent.setup()
    api.getBackofficeReturn.mockResolvedValue(mockDetail)
    api.receiveBackofficeReturn.mockResolvedValue({
      ...mockDetail,
      status: 'RECEIVED',
      lines: [{ ...mockDetail.lines[0], receivedQuantity: 1 }],
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ReturnDetailAdmin rmaId="RMA-001" />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('RMA RMA-001')).toBeInTheDocument()
      expect(screen.getByText('Backpack Explorer')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Scan & Receive Parcel/i })).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /Scan & Receive Parcel/i }))

    await waitFor(() => {
      expect(api.receiveBackofficeReturn).toHaveBeenCalledWith('RMA-001')
    })
  })

  it('approves a requested return once', async () => {
    const user = userEvent.setup()
    api.getBackofficeReturn.mockResolvedValueOnce(mockDetail).mockResolvedValue({ ...mockDetail, status: 'APPROVED' })
    api.approveBackofficeReturn.mockResolvedValue({ ...mockDetail, status: 'APPROVED' })

    render(
      <QueryClientProvider client={queryClient}>
        <ReturnDetailAdmin rmaId="RMA-001" />
      </QueryClientProvider>
    )
    await user.click(await screen.findByRole('button', { name: 'Approve return' }))

    expect(api.approveBackofficeReturn).toHaveBeenCalledWith('RMA-001')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Approve return' })).not.toBeInTheDocument())
  })

  it('allows submitting QC inspection when status is RECEIVED', async () => {
    const user = userEvent.setup()
    api.getBackofficeReturn.mockResolvedValue({
      ...mockDetail,
      status: 'RECEIVED',
      lines: [{ ...mockDetail.lines[0], receivedQuantity: 1 }],
    })
    api.submitQcBackofficeReturn.mockResolvedValue({
      ...mockDetail,
      status: 'QC_PASSED',
      lines: [{ ...mockDetail.lines[0], receivedQuantity: 1, passedQuantity: 1 }],
      refund: { amountVnd: 300000, goodsVnd: 270000, shippingVnd: 30000, status: 'PENDING' },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ReturnDetailAdmin rmaId="RMA-001" />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/Record QC Inspection Results/i)).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /Submit QC Inspection/i }))

    await waitFor(() => {
      expect(api.submitQcBackofficeReturn).toHaveBeenCalledWith('RMA-001', [
        { skuId: 'BP-1', passedQuantity: 1, failedQuantity: 0 },
      ])
    })
  })

  it('clamps out-of-range QC passed/failed values and enforces strict maker ID comparison', async () => {
    const { fireEvent } = await import('@testing-library/react')
    sessionState = {
      data: { user: { id: 'checker-2', name: 'maker-name', email: 'c@shop.vn', roles: ['SUPPORT_LEAD'], warehouseScopes: ['ALL'] } },
      status: 'authenticated',
    }
    api.getBackofficeReturn.mockResolvedValue({
      ...mockDetail,
      status: 'RECEIVED',
      lines: [{ ...mockDetail.lines[0], quantity: 2, receivedQuantity: 2 }],
      refund: { amountVnd: 600000, goodsVnd: 600000, shippingVnd: 0, status: 'PENDING' },
    })
    api.listApprovals.mockResolvedValue([
      {
        id: 'APP-99',
        rmaId: 'RMA-001',
        makerUserId: 'maker-name', // Matches display name, not session.user.id
        requestType: 'RETURN_REFUND',
        amountVnd: 600000,
        status: 'PENDING',
        reason: 'Over ceiling',
        createdAt: '2026-11-16T10:00:00.000Z',
        updatedAt: '2026-11-16T10:00:00.000Z',
      },
    ])
    api.submitQcBackofficeReturn.mockResolvedValue({
      ...mockDetail,
      status: 'QC_PASSED',
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ReturnDetailAdmin rmaId="RMA-001" />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText(/Record QC Inspection Results/i)).toBeInTheDocument()
    })

    // Checker button must be allowed when display name matches makerUserId but session.user.id differs
    expect(screen.getByRole('button', { name: /Approve Refund Request/i })).toBeInTheDocument()

    const [passedInput, failedInput] = screen.getAllByRole('spinbutton') as HTMLInputElement[]
    fireEvent.change(passedInput, { target: { value: '99' } })
    expect(passedInput.value).toBe('2')
    expect(failedInput.value).toBe('0')

    fireEvent.change(failedInput, { target: { value: '-3' } })
    expect(failedInput.value).toBe('0')
    expect(passedInput.value).toBe('2')

    fireEvent.change(failedInput, { target: { value: '1' } })
    expect(passedInput.value).toBe('1')
    expect(failedInput.value).toBe('1')

    fireEvent.click(screen.getByRole('button', { name: /Submit QC Inspection/i }))
    await waitFor(() => {
      expect(api.submitQcBackofficeReturn).toHaveBeenCalledWith('RMA-001', [
        { skuId: 'BP-1', passedQuantity: 1, failedQuantity: 1 },
      ])
    })
  })

  const renderDetail = async (detail: BackofficeReturnDetail) => {
    api.getBackofficeReturn.mockResolvedValue(detail)
    render(
      <QueryClientProvider client={queryClient}>
        <ReturnDetailAdmin rmaId="RMA-001" />
      </QueryClientProvider>
    )
    await screen.findByText('RMA RMA-001')
  }
  const refund = { amountVnd: 300000, goodsVnd: 270000, shippingVnd: 30000, status: 'PENDING' } as const

  it.each(['QC_PASSED', 'QC_FAILED'] as const)('asks for a decision before any refund in %s', async (status) => {
    await renderDetail({ ...mockDetail, status, refund })
    expect(screen.getByRole('button', { name: /Save decision/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Disburse Refund/i })).not.toBeInTheDocument()
  })

  it.each(['QC_PASSED', 'QC_FAILED'] as const)('offers the refund once decided in %s', async (status) => {
    await renderDetail({ ...mockDetail, status, refund, decidedAt: mockDetail.updatedAt })
    expect(screen.getByRole('button', { name: /Disburse Refund/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Save decision/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Create replacement order/i })).not.toBeInTheDocument()
  })

  it('lets an unfinished exchange be retried without offering a refund decision', async () => {
    await renderDetail({ ...mockDetail, status: 'QC_PASSED', linkedOrderId: 'CLAIM-RMA-001' })
    expect(screen.getByRole('button', { name: /Create replacement order/i })).toBeInTheDocument()
    expect(screen.queryByText('CLAIM-RMA-001')).not.toBeInTheDocument()
  })

  it.each([
    ['RETURN_REFUND', 500001],
    ['EXCEPTION_REFUND', 600000],
  ])('ignores a pending %s approval of %d for a 600,000 return refund', async (requestType, amountVnd) => {
    api.getBackofficeReturn.mockResolvedValue({
      ...mockDetail,
      status: 'QC_PASSED',
      decidedAt: '2026-11-16T10:00:00.000Z',
      refund: { amountVnd: 600000, goodsVnd: 600000, shippingVnd: 0, status: 'PENDING' },
    })
    api.listApprovals.mockResolvedValue([
      { id: 'APP-7', rmaId: 'RMA-001', makerUserId: 'other', requestType, amountVnd, status: 'PENDING' },
    ])

    render(
      <QueryClientProvider client={queryClient}>
        <ReturnDetailAdmin rmaId="RMA-001" />
      </QueryClientProvider>
    )

    expect(await screen.findByRole('button', { name: /Request High-Value Approval/i })).toBeInTheDocument()
    expect(screen.queryByText(/Pending Approval: APP-7/)).not.toBeInTheDocument()
  })

  it.each(['QC_PASSED', 'REFUND_PENDING', 'REQUESTED'] as const)(
    'offers no refund or rejection for an exchange-linked return in %s and says why',
    async (status) => {
      api.getBackofficeReturn.mockResolvedValue({
        ...mockDetail,
        status,
        linkedOrderId: 'O-EXCH-RMA-001',
        refund: { amountVnd: 600000, goodsVnd: 600000, shippingVnd: 0, status: 'PENDING' },
      })

      render(
        <QueryClientProvider client={queryClient}>
          <ReturnDetailAdmin rmaId="RMA-001" />
        </QueryClientProvider>
      )

      expect(await screen.findByText(/cannot be refunded or rejected/i)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Disburse Refund/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Reject Return Request/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Request High-Value Approval/i })).not.toBeInTheDocument()
    }
  )
})
