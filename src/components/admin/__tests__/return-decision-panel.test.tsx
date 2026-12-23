import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BackofficeReturnDetail } from '@/types/returns'

const decide = jest.fn()
jest.mock('@/returns/backoffice-returns-api', () => ({
  decideReturnRefund: (...args: unknown[]) => decide(...args),
}))

import { ReturnDecisionPanel } from '../return-decision-panel'

const rma: BackofficeReturnDetail = {
  returnId: 'RMA-001',
  orderId: 'O-001',
  userId: 'user-1',
  warehouseId: 'WH-HCM-01',
  status: 'QC_PASSED',
  reason: 'DEFECTIVE',
  lines: [
    {
      skuId: 'BP-1',
      skuName: 'Backpack Explorer',
      quantity: 2,
      receivedQuantity: 2,
      passedQuantity: 1,
      failedQuantity: 1,
      allocatedUnitPaidVnd: 270000,
    },
  ],
  createdAt: '2026-11-16T10:00:00.000Z',
  updatedAt: '2026-11-16T10:00:00.000Z',
  refund: null,
  rejectionNote: '',
  history: [],
}

const show = () => {
  const onSaved = jest.fn()
  const onError = jest.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReturnDecisionPanel rma={rma} onSaved={onSaved} onError={onError} />
    </QueryClientProvider>
  )
  return { onSaved, onError }
}

describe('ReturnDecisionPanel', () => {
  beforeEach(() => jest.clearAllMocks())

  it('defaults accepted to the passed units and raises the maximum with seller fault', async () => {
    const user = userEvent.setup()
    decide.mockResolvedValue({ ...rma, decidedAt: rma.updatedAt })
    const { onSaved } = show()

    expect(screen.getByText(/received 2 · passed 1/i)).toBeInTheDocument()
    const accepted = screen.getByRole('spinbutton', { name: /Accepted Backpack Explorer/i })
    expect(accepted).toHaveValue(1)
    expect(accepted).toHaveAttribute('max', '1')

    await user.click(screen.getByRole('checkbox', { name: /Seller fault confirmed/i }))
    expect(accepted).toHaveAttribute('max', '2')
    await user.clear(accepted)
    await user.type(accepted, '2')
    await user.click(screen.getByRole('button', { name: /Save decision/i }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(decide).toHaveBeenCalledWith('RMA-001', {
      lines: [{ skuId: 'BP-1', acceptedQuantity: 2 }],
      sellerFault: true,
      note: '',
    })
  })

  it('reports the server refusal', async () => {
    const user = userEvent.setup()
    decide.mockRejectedValue(new Error('Accepted quantity is above the inspected units'))
    const { onError } = show()

    await user.click(screen.getByRole('button', { name: /Save decision/i }))

    await waitFor(() => expect(onError).toHaveBeenCalledWith('Accepted quantity is above the inspected units'))
  })
})
