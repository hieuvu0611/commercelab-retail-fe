import { storefrontApi } from '@/services/api/clients'
import {
  approveResolution,
  proposeResolution,
  rejectResolution,
  getReconciliationOverview,
  listAccounts,
  listJournalEntries,
  listSettlementBatches,
} from '@/finance/finance-api'

describe('finance-api paginated response unwrapping', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('unwraps paginated journal entries object from ledger-reconciliation-service', async () => {
    const sample = [{ entryId: 'JE-1', referenceId: 'O-1', postings: [] }]
    jest.spyOn(storefrontApi, 'get').mockResolvedValueOnce({
      data: { entries: sample, total: 1, limit: 50, offset: 0 },
    } as never)

    await expect(listJournalEntries()).resolves.toEqual({ items: sample, total: 1, pageCount: 1 })
  })

  it('supports direct array or nullish payload for journal entries and batches', async () => {
    const batch = { batchId: 'BATCH-1', filename: 's.csv' }
    jest
      .spyOn(storefrontApi, 'get')
      .mockResolvedValueOnce({ data: null } as never)
      .mockResolvedValueOnce({
        data: { batches: [batch], total: 1, limit: 50, offset: 0 },
      } as never)
      .mockResolvedValueOnce({ data: null } as never)

    await expect(listJournalEntries()).resolves.toEqual({ items: [], total: 0, pageCount: 1 })
    await expect(listSettlementBatches()).resolves.toEqual({ items: [batch], total: 1, pageCount: 1 })
    await expect(listAccounts()).resolves.toEqual([])
  })

  it('uses totalDiscrepancyVnd fallback when overview response is empty', async () => {
    jest.spyOn(storefrontApi, 'get').mockResolvedValueOnce({ data: undefined } as never)

    await expect(getReconciliationOverview()).resolves.toEqual({
      totalBatches: 0,
      reconciledBatches: 0,
      pendingBatches: 0,
      totalLinesProcessed: 0,
      matchedLines: 0,
      openDiscrepancies: 0,
      totalDiscrepancyVnd: 0,
    })
  })

  it('calls the propose, approve and reject endpoints of a case', async () => {
    const post = jest.spyOn(storefrontApi, 'post').mockResolvedValue({ data: {} } as never)
    const payload = { causeCategory: 'OTHER', resolutionNotes: 'n', evidenceReference: 'e' } as const

    await proposeResolution('case 1', payload)
    await approveResolution('case 1')
    await rejectResolution('case 1', 'why')

    const base = '/admin/ledger/discrepancies/case%201'
    expect(post.mock.calls.map((call) => [call[0], call[1]])).toEqual([
      [`${base}/propose`, payload],
      [`${base}/approve`, {}],
      [`${base}/reject`, { notes: 'why' }],
    ])
  })
})
