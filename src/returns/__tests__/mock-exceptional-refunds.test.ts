import { createMockFulfillmentState } from '@/fulfillment/mock-fulfillment'
import { createMockOrderState, type MockOrder } from '@/orders/mock-orders'
import { handleBackofficeReturnsMock, type BackofficeReturnsMockDeps } from '../mock-backoffice-returns'
import { createMockReturnsState } from '../mock-returns-state'

const staff = (name: string, role: string) => ({ name, roles: [role], warehouseScopes: ['ALL'] })
const data = <T = Record<string, unknown>>(response: unknown) => (response as { body: { data: T } }).body.data

function deps(): BackofficeReturnsMockDeps {
  const orders = createMockOrderState()
  orders.orders.set('O-1', { orderId: 'O-1', paymentStatus: 'CAPTURED', totalPayableVnd: 700000 } as MockOrder)
  return { orders, fulfillment: createMockFulfillmentState(), returns: createMockReturnsState(), now: () => 0 }
}

it('requests, approves and pays an exceptional refund once, within what was captured', () => {
  const state = deps()
  const call = (method: string, path: string, caller: ReturnType<typeof staff>, body?: unknown) =>
    handleBackofficeReturnsMock({ method, path, body }, caller, state)
  const path = '/backoffice/orders/O-1/exceptional-refunds'
  const agent = staff('cskh', 'SUPPORT_AGENT')

  expect(call('POST', path, agent, { amountVnd: 700001, reason: 'r' })?.status).toBe(409)
  const created = data(call('POST', path, agent, { amountVnd: 100000, reason: 'r' }))
  const payPath = `/backoffice/exceptional-refunds/${created.refundId}/pay`
  const finance = staff('fin', 'FINANCE')
  expect(call('POST', payPath, finance)?.status).toBe(403)

  const approvals = data<Array<Record<string, unknown>>>(call('GET', '/backoffice/approvals', agent))
  const approval = approvals.find((item) => item.referenceId === created.refundId)!
  expect(approval).toMatchObject({ requestType: 'EXCEPTION_REFUND', orderId: 'O-1' })
  call('POST', `/backoffice/approvals/${approval.id}/decide`, staff('lead', 'SUPPORT_LEAD'), { action: 'APPROVE' })

  expect(data(call('POST', payPath, finance))).toMatchObject({ status: 'PAID', approvalStatus: 'EXECUTED' })
  expect(call('POST', payPath, finance)?.status).toBe(409)
  expect(data(call('GET', path, finance))).toMatchObject([{ status: 'PAID' }])
})
