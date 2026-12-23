import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { storefrontApi } from '@/services/api/clients'
import { FinanceLedgerAdmin } from '../finance-ledger-admin'
import { TransfersAdmin } from '../transfers-admin'

jest.mock('next-auth/react', () => ({
  useSession: () => ({
    status: 'authenticated',
    data: { user: { id: 'u-1', roles: ['ADMIN', 'WAREHOUSE_MGR'], warehouseScopes: ['ALL'] } },
  }),
}))

const transfer = (transferId: string) => ({
  transferId,
  fromWarehouseId: 'WH-HCM-01',
  toWarehouseId: 'WH-HN-01',
  status: 'DRAFT',
  createdBy: 'maker',
  items: [],
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
})

const entry = (entryId: string) => ({
  entryId,
  eventType: 'COLLECTION',
  referenceId: 'O-1',
  description: 'collected',
  postedAt: '2026-12-01T00:00:00Z',
  postings: [],
})

const batch = (batchId: string) => ({
  batchId,
  filename: `${batchId}.csv`,
  source: 'GATEWAY',
  totalRows: 1,
  totalGrossVnd: 1,
  totalFeeVnd: 0,
  totalNetVnd: 1,
  status: 'IMPORTED',
  importedBy: 'fin',
  importedAt: '2026-12-01T00:00:00Z',
})

function pageOf(url: string, page: number) {
  const metadata = { total: 120, page, pageCount: 3, limit: 50 }
  if (url === '/admin/inventory/transfers') return { data: [transfer(`TRF-${page}`)], metadata }
  if (url === '/admin/ledger/entries') return { data: { entries: [entry(`JE-${page}`)] }, metadata }
  if (url === '/admin/ledger/settlements/batches') return { data: { batches: [batch(`BATCH-${page}`)] }, metadata }
  return { data: url.endsWith('summary') ? undefined : [] }
}

function show(screenElement: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}>{screenElement}</QueryClientProvider>)
}

const pages = () => within(screen.getByRole('navigation', { name: 'Pages' }))

const mockModeBefore = process.env.NEXT_PUBLIC_MOCK_MODE

afterAll(() => {
  process.env.NEXT_PUBLIC_MOCK_MODE = mockModeBefore
})

beforeEach(() => {
  process.env.NEXT_PUBLIC_MOCK_MODE = 'false'
  jest.spyOn(storefrontApi, 'get').mockImplementation((async (url: string, config?: { params?: { page?: number } }) =>
    pageOf(url, config?.params?.page ?? 1)) as never)
})

afterEach(() => jest.restoreAllMocks())

it('moves through the pages of transfers', async () => {
  show(<TransfersAdmin />)
  expect(await screen.findByText('TRF-1')).toBeInTheDocument()
  expect(pages().getByText('Page 1 of 3')).toBeInTheDocument()
  expect(pages().getByRole('button', { name: 'Previous' })).toBeDisabled()

  await userEvent.click(pages().getByRole('button', { name: 'Next' }))

  expect(await screen.findByText('TRF-2')).toBeInTheDocument()
})

it('moves through the pages of journal entries and settlement batches', async () => {
  show(<FinanceLedgerAdmin />)
  await userEvent.click(await screen.findByRole('button', { name: 'General Ledger (120)' }))
  expect(await screen.findByText('JE-1')).toBeInTheDocument()
  await userEvent.click(pages().getByRole('button', { name: 'Next' }))
  expect(await screen.findByText('JE-2')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Settlement Batches (120)' }))
  expect(await screen.findByText('BATCH-1')).toBeInTheDocument()
  await userEvent.click(pages().getByRole('button', { name: 'Next' }))
  expect(await screen.findByText('BATCH-2')).toBeInTheDocument()
})
