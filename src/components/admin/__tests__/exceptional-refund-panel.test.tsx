import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ExceptionalRefund } from '@/types/returns'
import { ExceptionalRefundPanel } from '../exceptional-refund-panel'

const api = {
  listExceptionalRefunds: jest.fn(),
  requestExceptionalRefund: jest.fn(),
  payExceptionalRefund: jest.fn(),
}
let roles: string[] = []

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 's1', roles } }, status: 'authenticated' }),
}))
jest.mock('@/returns/backoffice-returns-api', () => ({
  STAFF_APPROVALS_KEY: ['staff-approvals'],
  exceptionalRefundsKey: (id: string) => ['exceptional-refunds', id],
  listExceptionalRefunds: (...a: unknown[]) => api.listExceptionalRefunds(...a),
  requestExceptionalRefund: (...a: unknown[]) => api.requestExceptionalRefund(...a),
  payExceptionalRefund: (...a: unknown[]) => api.payExceptionalRefund(...a),
}))

const refund = (overrides: Partial<ExceptionalRefund> = {}): ExceptionalRefund => ({
  refundId: 'EXR-1',
  orderId: 'O-1',
  amountVnd: 100000,
  reason: 'Late delivery',
  status: 'REQUESTED',
  approvalStatus: 'PENDING',
  createdAt: '2026-12-24T00:00:00.000Z',
  ...overrides,
})

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ExceptionalRefundPanel orderId="O-1" />
    </QueryClientProvider>
  )

beforeEach(() => {
  Object.values(api).forEach((m) => m.mockReset())
  api.listExceptionalRefunds.mockResolvedValue([])
  roles = ['SUPPORT_AGENT']
})

it('sends the amount and reason and then shows the request as waiting', async () => {
  api.requestExceptionalRefund.mockResolvedValue(refund())
  show()
  const button = await screen.findByRole('button', { name: 'Request exceptional refund' })
  expect(button).toBeDisabled()

  await userEvent.type(screen.getByLabelText('Refund amount (VND)'), '100000')
  await userEvent.type(screen.getByLabelText('Refund reason'), '  Late delivery ')
  api.listExceptionalRefunds.mockResolvedValue([refund()])
  await userEvent.click(button)

  expect(api.requestExceptionalRefund).toHaveBeenCalledWith('O-1', { amountVnd: 100000, reason: 'Late delivery' })
  expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
})

it('shows why a request was refused', async () => {
  api.requestExceptionalRefund.mockRejectedValue(new Error('A counter sale has no payment record'))
  show()
  await userEvent.type(await screen.findByLabelText('Refund amount (VND)'), '1')
  await userEvent.type(screen.getByLabelText('Refund reason'), 'x')
  await userEvent.click(screen.getByRole('button', { name: 'Request exceptional refund' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('A counter sale has no payment record')
})

it.each([
  ['PENDING', 'REQUESTED', 'Waiting for approval'],
  ['REJECTED', 'REQUESTED', 'Rejected'],
  ['APPROVED', 'REQUESTED', 'Approved, waiting for payment'],
  ['APPROVED', 'PAYING', 'Payment in progress'],
] as const)('labels an %s approval of a %s refund', async (approvalStatus, status, label) => {
  api.listExceptionalRefunds.mockResolvedValue([refund({ approvalStatus, status })])
  show()

  expect(await screen.findByText(label)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Pay refund' })).not.toBeInTheDocument()
})

it('offers payment of an approved refund to finance only, who cannot raise requests', async () => {
  roles = ['FINANCE']
  api.listExceptionalRefunds.mockResolvedValue([refund({ approvalStatus: 'APPROVED' })])
  api.payExceptionalRefund.mockResolvedValue(refund({ status: 'PAID', approvalStatus: 'EXECUTED' }))
  show()
  const pay = await screen.findByRole('button', { name: 'Pay refund' })
  expect(screen.queryByRole('button', { name: 'Request exceptional refund' })).not.toBeInTheDocument()

  api.listExceptionalRefunds.mockResolvedValue([refund({ status: 'PAID', approvalStatus: 'EXECUTED' })])
  await userEvent.click(pay)

  expect(api.payExceptionalRefund).toHaveBeenCalledWith('EXR-1')
  expect(await screen.findByText('Paid')).toBeInTheDocument()
  expect(screen.getByText('Approval: Executed')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Pay refund' })).not.toBeInTheDocument()
})

it('renders nothing for staff who may not see refunds', () => {
  roles = ['WAREHOUSE_MGR']
  const { container } = show()

  expect(container).toBeEmptyDOMElement()
  expect(api.listExceptionalRefunds).not.toHaveBeenCalled()
})
