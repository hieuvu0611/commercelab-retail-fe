import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BackofficeReturnDetail } from '@/types/returns'

const exchange = jest.fn()
jest.mock('@/returns/backoffice-returns-api', () => ({
  createExchangeOrder: (...args: unknown[]) => exchange(...args),
}))

import { ReturnExchangePanel } from '../return-exchange-panel'

const line = (skuId: string, passed: number) => ({
  skuId,
  skuName: `Item ${skuId}`,
  quantity: 1,
  receivedQuantity: 1,
  passedQuantity: passed,
  failedQuantity: 1 - passed,
  allocatedUnitPaidVnd: 270000,
})

const rma: BackofficeReturnDetail = {
  returnId: 'RMA-001',
  orderId: 'O-001',
  userId: 'user-1',
  warehouseId: 'WH-HCM-01',
  status: 'QC_PASSED',
  reason: 'DEFECTIVE',
  lines: [line('BP-1', 1), line('BP-2', 0)],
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
      <ReturnExchangePanel rma={rma} onSaved={onSaved} onError={onError} />
    </QueryClientProvider>
  )
  return { onSaved, onError }
}

describe('ReturnExchangePanel', () => {
  beforeEach(() => jest.clearAllMocks())

  it('asks one replacement SKU per eligible line', async () => {
    const user = userEvent.setup()
    exchange.mockResolvedValue({ ...rma, linkedOrderId: 'O-NEW' })
    const { onSaved } = show()
    const button = screen.getByRole('button', { name: /Create replacement order/i })

    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    expect(button).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: /Replacement SKU for Item BP-1/i }), ' SKU-RED ')
    await user.click(button)

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(exchange).toHaveBeenCalledWith('RMA-001', {
      lines: [{ skuId: 'BP-1', replacementSkuId: 'SKU-RED' }],
      sellerFault: false,
    })
  })

  it('includes failed units with seller fault and shows the server message', async () => {
    const user = userEvent.setup()
    exchange.mockRejectedValue(new Error('The replacement must have the same price as the original unit'))
    const { onError } = show()

    await user.click(screen.getByRole('checkbox', { name: /Seller fault confirmed/i }))
    const fields = screen.getAllByRole('textbox')
    expect(fields).toHaveLength(2)
    await user.type(fields[0], 'A')
    await user.type(fields[1], 'B')
    await user.click(screen.getByRole('button', { name: /Create replacement order/i }))

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith('The replacement must have the same price as the original unit')
    )
  })
})
